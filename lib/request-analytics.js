const fs = require("fs");
const path = require("path");

const LOG_FILE = path.join(__dirname, "request-log.json");
const MAX_LOGS = 10000; // Keep last 10k requests

/**
 * Logs HTTP request details for analytics
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
function logRequest(req, res) {
  try {
    // Don't log health checks and landing page requests
    if (
      req.path === "/health" ||
      req.path === "/" ||
      req.path === "/landing-page" ||
      req.path === "/dashboard" ||
      req.path.startsWith("/public/") ||
      req.path.endsWith(".html") ||
      req.path.endsWith(".css") ||
      req.path.endsWith(".js")
    ) {
      return;
    }

    // Intercept response.json to capture status code
    const originalJson = res.json.bind(res);
    res.json = function (data) {
      logRequestData(req, res);
      return originalJson(data);
    };

    // Intercept response.send for non-JSON responses
    const originalSend = res.send.bind(res);
    res.send = function (data) {
      logRequestData(req, res);
      return originalSend(data);
    };

    // Intercept response.end
    const originalEnd = res.end.bind(res);
    res.end = function () {
      logRequestData(req, res);
      return originalEnd();
    };
  } catch (err) {
    console.error("Error setting up request logging:", err);
  }
}

function logRequestData(req, res) {
  try {
    const logEntry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      endpoint: req.path,
      status: res.statusCode || 200,
      duration: 0, // Could track this with a timer
      userAgent: req.get("user-agent") || "unknown",
      ip: req.ip || req.connection.remoteAddress || "unknown",
    };

    // Append to log file
    let logs = [];
    if (fs.existsSync(LOG_FILE)) {
      try {
        logs = JSON.parse(fs.readFileSync(LOG_FILE, "utf8"));
        if (!Array.isArray(logs)) logs = [];
      } catch (e) {
        logs = [];
      }
    }

    logs.push(logEntry);

    // Keep only last MAX_LOGS entries
    if (logs.length > MAX_LOGS) {
      logs = logs.slice(-MAX_LOGS);
    }

    fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2), "utf8");
  } catch (err) {
    // Silently fail - don't break the request due to logging failure
    // console.error("Error logging request:", err);
  }
}

/**
 * Express middleware factory for request logging
 */
function requestAnalyticsMiddleware() {
  return (req, res, next) => {
    logRequest(req, res);
    next();
  };
}

module.exports = {
  requestAnalyticsMiddleware,
  logRequest,
};
