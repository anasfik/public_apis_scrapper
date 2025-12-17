const fs = require("fs");
const path = require("path");

const LOG_FILE = path.join(__dirname, "request-log.json");
const MAX_LOGS = 5000; // Keep last 5k requests (more data per request)

/**
 * Express middleware for request logging
 * Uses finish event to avoid interfering with response handling
 */
function requestAnalyticsMiddleware() {
  return (req, res, next) => {
    // Don't log static assets and non-API requests
    if (
      req.path === "/health" ||
      req.path === "/" ||
      req.path === "/landing-page" ||
      req.path === "/dashboard" ||
      req.path.startsWith("/public/") ||
      req.path.endsWith(".html") ||
      req.path.endsWith(".css") ||
      req.path.endsWith(".js") ||
      req.path.endsWith(".ico") ||
      req.path.endsWith(".png") ||
      req.path.endsWith(".jpg") ||
      req.path.endsWith(".svg")
    ) {
      return next();
    }

    // Capture request data
    const startTime = Date.now();
    const requestHeaders = { ...req.headers };
    delete requestHeaders["authorization"]; // Don't log auth header
    delete requestHeaders["cookie"]; // Don't log cookies

    let requestBody = "";
    if (req.method !== "GET" && req.method !== "HEAD") {
      // For POST/PUT/DELETE, try to capture body
      if (req.body) {
        try {
          requestBody = JSON.stringify(req.body).substring(0, 500); // Limit to 500 chars
        } catch (e) {
          requestBody = String(req.body).substring(0, 500);
        }
      }
    }

    // Capture response data
    let responseBody = "";
    let responseSize = 0;
    const originalWrite = res.write;
    const originalEnd = res.end;
    const chunks = [];

    res.write = function (chunk, ...args) {
      if (chunk) {
        chunks.push(Buffer.from(chunk));
      }
      return originalWrite.apply(res, [chunk, ...args]);
    };

    res.end = function (chunk, ...args) {
      if (chunk) {
        chunks.push(Buffer.from(chunk));
      }
      return originalEnd.apply(res, [chunk, ...args]);
    };

    // Log request after response is finished
    res.on("finish", () => {
      try {
        const duration = Date.now() - startTime;

        // Process response body
        if (chunks.length > 0) {
          const buffer = Buffer.concat(chunks);
          responseSize = buffer.length;

          // Only capture response body for JSON responses (limit to 1000 chars)
          const contentType = res.getHeader("content-type") || "";
          if (
            contentType.includes("application/json") &&
            responseSize < 100000
          ) {
            try {
              responseBody = buffer.toString("utf8").substring(0, 1000);
            } catch (e) {
              responseBody = "[Binary or unreadable]";
            }
          } else if (contentType.includes("text") && responseSize < 50000) {
            responseBody = buffer.toString("utf8").substring(0, 500);
          } else {
            responseBody = `[${contentType || "unknown type"}]`;
          }
        }

        const logEntry = {
          timestamp: new Date().toISOString(),
          method: req.method,
          endpoint: req.path,
          status: res.statusCode || 200,
          duration,
          userAgent: req.get("user-agent") || "unknown",
          ip: req.ip || req.connection.remoteAddress || "unknown",
          headers: {
            request: requestHeaders,
            response: {
              "content-type": res.getHeader("content-type"),
              "content-length": res.getHeader("content-length"),
            },
          },
          requestBody: requestBody || null,
          responseBody: responseBody || null,
          responseSize,
          contentType: res.getHeader("content-type") || "unknown",
          query: Object.keys(req.query || {}).length > 0 ? req.query : null,
        };

        // Read existing logs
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
        // Silently fail - don't break requests
      }
    });

    next();
  };
}

module.exports = {
  requestAnalyticsMiddleware,
};
