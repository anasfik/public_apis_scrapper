const fs = require("fs");
const path = require("path");

/**
 * GET /stats/comprehensive
 * Returns comprehensive statistics about the system
 *
 * Response:
 * {
 *   success: boolean,
 *   data: {
 *     submissions: { pending, approved, rejected, total },
 *     apis: { total, categorized, uncategorized, categories },
 *     scrape: { lastScrapeTime, scrapeCount },
 *     apiKeys: { total, active },
 *     exports: { latestExport, exportDirs },
 *     files: { fileTree },
 *     requests: { totalRequests, byEndpoint, byMethod, byStatus }
 *   }
 * }
 */
module.exports = (req, res) => {
  if (req.method !== "GET") {
    return res
      .status(405)
      .json({ error: "Method not allowed", success: false });
  }

  try {
    const data = {
      submissions: getSubmissionStats(),
      apis: getApisStats(),
      scrape: getScrapeStats(),
      apiKeys: getApiKeysStats(),
      exports: getExportsStats(),
      files: getFilesStats(),
      system: getSystemStats(),
      requests: getRequestStats(),
    };

    res.status(200).json({
      success: true,
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Error loading stats:", err);
    res.status(500).json({
      success: false,
      error: "Failed to load stats",
    });
  }
};

function getSubmissionStats() {
  const submissionsDir = path.join(__dirname, "..", "submissions");
  const stats = {
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  };

  if (fs.existsSync(submissionsDir)) {
    ["pending", "approved", "rejected"].forEach((status) => {
      const dir = path.join(submissionsDir, status);
      if (fs.existsSync(dir)) {
        const count = fs.readdirSync(dir).length;
        stats[status] = count;
        stats.total += count;
      }
    });
  }

  return stats;
}

function getApisStats() {
  const exportDir = path.join(__dirname, "..", "export");
  const latestDir = getLatestExportDir();

  const stats = {
    total: 0,
    scraped: 0,
    uncategorized: 0,
    categories: 0,
    manual: 0,
    withManual: 0,
    unique: 0,
  };

  if (latestDir) {
    const categorizedPath = path.join(exportDir, latestDir, "categorized.json");
    const uncategorizedPath = path.join(
      exportDir,
      latestDir,
      "uncategorized.json"
    );
    const categoriesPath = path.join(exportDir, latestDir, "categories.json");

    // Count ALL scraped APIs (same logic as /api/apis endpoint)
    // This counts duplicates if an API appears in multiple categories
    if (fs.existsSync(categorizedPath)) {
      const categorized = JSON.parse(fs.readFileSync(categorizedPath, "utf8"));
      stats.scraped = categorized.reduce(
        (acc, cat) => acc + (Array.isArray(cat.apis) ? cat.apis.length : 0),
        0
      );
    }

    if (fs.existsSync(uncategorizedPath)) {
      const uncategorized = JSON.parse(
        fs.readFileSync(uncategorizedPath, "utf8")
      );
      stats.uncategorized = Array.isArray(uncategorized)
        ? uncategorized.length
        : 0;
    }

    if (fs.existsSync(categoriesPath)) {
      const categories = JSON.parse(fs.readFileSync(categoriesPath, "utf8"));
      stats.categories = Array.isArray(categories) ? categories.length : 0;
    }

    // Total is ONLY scraped APIs (don't include uncategorized as it's a duplicate of APIs in categorized)
    stats.total = stats.scraped;

    // Add manual APIs count
    const manualPath = path.join(__dirname, "..", "data", "manual-apis.json");
    if (fs.existsSync(manualPath)) {
      const manual = JSON.parse(fs.readFileSync(manualPath, "utf8"));
      stats.manual = Array.isArray(manual) ? manual.length : 0;
      stats.withManual = stats.total + stats.manual;
    } else {
      stats.withManual = stats.total;
    }

    // For backward compatibility
    stats.unique = stats.withManual;
  }

  return stats;
}

function getScrapeStats() {
  const exportDir = path.join(__dirname, "..", "export");
  const stats = {
    lastScrapeTime: null,
    lastScrapeTimestamp: null,
    scrapeCount: 0,
  };

  if (fs.existsSync(exportDir)) {
    const entries = fs
      .readdirSync(exportDir)
      .filter((e) => /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.\d{3}Z$/.test(e));
    stats.scrapeCount = entries.length;

    if (entries.length > 0) {
      entries.sort().reverse();
      const latest = entries[0];
      const dateStr = latest.replace(/T(\d{2})-(\d{2})-(\d{2})/, "T$1:$2:$3");
      const date = new Date(dateStr);
      stats.lastScrapeTimestamp = dateStr;
      stats.lastScrapeTime = formatTimeAgo(date);
    }
  }

  return stats;
}

function getApiKeysStats() {
  const apiKeysPath = path.join(__dirname, "..", "data", "api-keys.json");
  const stats = {
    total: 0,
    active: 0,
    inactive: 0,
    recentlyUsed: 0,
  };

  if (fs.existsSync(apiKeysPath)) {
    try {
      const keys = JSON.parse(fs.readFileSync(apiKeysPath, "utf8"));
      if (Array.isArray(keys)) {
        stats.total = keys.length;
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;

        keys.forEach((key) => {
          if (key.active) stats.active++;
          else stats.inactive++;

          if (key.lastUsed) {
            const lastUsedTime = new Date(key.lastUsed).getTime();
            if (now - lastUsedTime < oneDayMs) {
              stats.recentlyUsed++;
            }
          }
        });
      }
    } catch (err) {
      console.error("Error reading API keys:", err);
    }
  }

  return stats;
}

function getExportsStats() {
  const exportDir = path.join(__dirname, "..", "export");
  const stats = {
    totalExports: 0,
    latestExport: null,
    oldestExport: null,
    exportDirs: [],
  };

  if (fs.existsSync(exportDir)) {
    const entries = fs
      .readdirSync(exportDir)
      .filter((e) => /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.\d{3}Z$/.test(e))
      .sort()
      .reverse();

    stats.totalExports = entries.length;
    if (entries.length > 0) {
      stats.latestExport = entries[0];
      stats.oldestExport = entries[entries.length - 1];
      stats.exportDirs = entries.slice(0, 5).map((dir) => ({
        name: dir,
        time: formatTimeAgo(
          new Date(dir.replace(/T(\d{2})-(\d{2})-(\d{2})/, "T$1:$2:$3"))
        ),
      }));
    }
  }

  return stats;
}

function getFilesStats() {
  const result = {
    exportFolder: buildFileTree(path.join(__dirname, "..", "export"), 2),
    dataFolder: buildFileTree(path.join(__dirname, "..", "data"), 1),
    submissionsFolder: buildFileTree(
      path.join(__dirname, "..", "submissions"),
      2
    ),
  };

  return result;
}

function buildFileTree(dirPath, maxDepth, currentDepth = 0, fileLimit = 50) {
  if (!fs.existsSync(dirPath) || currentDepth >= maxDepth) return null;

  const tree = {
    type: "directory",
    name: path.basename(dirPath),
    path: dirPath,
    children: [],
  };

  try {
    const entries = fs.readdirSync(dirPath);
    let fileCount = 0;

    for (const entry of entries) {
      if (fileCount >= fileLimit) break;

      const fullPath = path.join(dirPath, entry);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        tree.children.push({
          type: "directory",
          name: entry,
          path: fullPath,
          size: null,
          children: currentDepth < maxDepth - 1 ? [] : undefined,
        });
      } else {
        tree.children.push({
          type: "file",
          name: entry,
          path: fullPath,
          size: stat.size,
          sizeFormatted: formatFileSize(stat.size),
          mtime: stat.mtime.toISOString(),
        });
        fileCount++;
      }
    }

    // Recursively populate subdirectories
    for (let i = 0; i < tree.children.length; i++) {
      if (
        tree.children[i].type === "directory" &&
        currentDepth < maxDepth - 1
      ) {
        const subTree = buildFileTree(
          tree.children[i].path,
          maxDepth,
          currentDepth + 1,
          fileLimit
        );
        if (subTree && subTree.children) {
          tree.children[i].children = subTree.children;
        }
      }
    }
  } catch (err) {
    console.error(`Error reading directory ${dirPath}:`, err);
  }

  return tree;
}

function getSystemStats() {
  return {
    nodeVersion: process.version,
    platform: process.platform,
    uptime: Math.floor(process.uptime()),
    memoryUsage: {
      heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
    },
  };
}

function getLatestExportDir() {
  const exportDir = path.join(__dirname, "..", "export");
  if (!fs.existsSync(exportDir)) return null;

  const entries = fs
    .readdirSync(exportDir)
    .filter((e) => /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.\d{3}Z$/.test(e))
    .sort()
    .reverse();

  return entries.length > 0 ? entries[0] : null;
}

function formatTimeAgo(date) {
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return date.toLocaleDateString();
}

function formatFileSize(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

function getRequestStats() {
  const logPath = path.join(__dirname, "..", "lib", "request-log.json");
  const stats = {
    totalRequests: 0,
    byEndpoint: {},
    byMethod: {},
    byStatus: {},
    topEndpoints: [],
    last24hRequests: 0,
    errorRate: 0,
    recentRequests: [],
    // New creative stats
    avgResponseTime: 0,
    slowestEndpoints: [],
    fastestEndpoints: [],
    totalDataTransferred: 0,
    byContentType: {},
    successRate: 0,
    peakHours: [],
    uniqueIPs: 0,
    topUserAgents: [],
    requestsByHour: [],
    statusCodeDistribution: [],
  };

  if (!fs.existsSync(logPath)) {
    return stats;
  }

  try {
    const logs = JSON.parse(fs.readFileSync(logPath, "utf8"));
    if (!Array.isArray(logs)) return stats;

    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const endpointStats = {}; // For tracking endpoint performance
    const uniqueIPSet = new Set();
    const userAgentCount = {};
    const hourlyRequests = new Array(24).fill(0);
    let totalDuration = 0;

    logs.forEach((log) => {
      stats.totalRequests++;

      // By endpoint
      const endpoint = log.endpoint || "unknown";
      if (!stats.byEndpoint[endpoint]) {
        stats.byEndpoint[endpoint] = 0;
        endpointStats[endpoint] = { count: 0, totalDuration: 0, durations: [] };
      }
      stats.byEndpoint[endpoint]++;

      // Track endpoint performance
      const duration = log.duration || 0;
      totalDuration += duration;
      endpointStats[endpoint].count++;
      endpointStats[endpoint].totalDuration += duration;
      endpointStats[endpoint].durations.push(duration);

      // By method
      const method = log.method || "GET";
      if (!stats.byMethod[method]) {
        stats.byMethod[method] = 0;
      }
      stats.byMethod[method]++;

      // By status
      const status = log.status || 200;
      if (!stats.byStatus[status]) {
        stats.byStatus[status] = 0;
      }
      stats.byStatus[status]++;

      // Content type tracking
      const contentType = log.contentType || "unknown";
      if (!stats.byContentType[contentType]) {
        stats.byContentType[contentType] = 0;
      }
      stats.byContentType[contentType]++;

      // Data transferred
      if (log.responseSize) {
        stats.totalDataTransferred += log.responseSize;
      }

      // Unique IPs
      if (log.ip) {
        uniqueIPSet.add(log.ip);
      }

      // User agents
      const ua = log.userAgent || "unknown";
      userAgentCount[ua] = (userAgentCount[ua] || 0) + 1;

      // Last 24h and hourly breakdown
      const timestamp = new Date(log.timestamp).getTime();
      if (now - timestamp < oneDayMs) {
        stats.last24hRequests++;
        const hour = new Date(log.timestamp).getHours();
        hourlyRequests[hour]++;
      }
    });

    // Calculate error rate and success rate
    const errorCodes = Object.keys(stats.byStatus)
      .filter((code) => parseInt(code) >= 400)
      .reduce((sum, code) => sum + stats.byStatus[code], 0);
    const successCodes = Object.keys(stats.byStatus)
      .filter((code) => parseInt(code) < 400)
      .reduce((sum, code) => sum + stats.byStatus[code], 0);

    stats.errorRate =
      stats.totalRequests > 0
        ? ((errorCodes / stats.totalRequests) * 100).toFixed(2)
        : 0;
    stats.successRate =
      stats.totalRequests > 0
        ? ((successCodes / stats.totalRequests) * 100).toFixed(2)
        : 0;

    // Average response time
    stats.avgResponseTime =
      stats.totalRequests > 0
        ? (totalDuration / stats.totalRequests).toFixed(2)
        : 0;

    // Top endpoints
    stats.topEndpoints = Object.entries(stats.byEndpoint)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([endpoint, count]) => ({ endpoint, count }));

    // Slowest endpoints (by average duration)
    stats.slowestEndpoints = Object.entries(endpointStats)
      .filter(([_, data]) => data.count > 0)
      .map(([endpoint, data]) => ({
        endpoint,
        avgDuration: (data.totalDuration / data.count).toFixed(2),
        count: data.count,
      }))
      .sort((a, b) => parseFloat(b.avgDuration) - parseFloat(a.avgDuration))
      .slice(0, 5);

    // Fastest endpoints (by average duration, min 3 requests)
    stats.fastestEndpoints = Object.entries(endpointStats)
      .filter(([_, data]) => data.count >= 3)
      .map(([endpoint, data]) => ({
        endpoint,
        avgDuration: (data.totalDuration / data.count).toFixed(2),
        count: data.count,
      }))
      .sort((a, b) => parseFloat(a.avgDuration) - parseFloat(b.avgDuration))
      .slice(0, 5);

    // Format data transferred
    stats.totalDataTransferred = formatBytes(stats.totalDataTransferred);

    // Unique IPs
    stats.uniqueIPs = uniqueIPSet.size;

    // Top user agents
    stats.topUserAgents = Object.entries(userAgentCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([ua, count]) => ({
        userAgent: ua.substring(0, 50) + (ua.length > 50 ? "..." : ""),
        count,
      }));

    // Peak hours (find busiest hours)
    stats.requestsByHour = hourlyRequests.map((count, hour) => ({
      hour: `${hour}:00`,
      count,
    }));

    const maxHourlyRequests = Math.max(...hourlyRequests);
    stats.peakHours = hourlyRequests
      .map((count, hour) => ({ hour: `${hour}:00`, count }))
      .filter((h) => h.count === maxHourlyRequests && h.count > 0)
      .map((h) => h.hour);

    // Status code distribution (formatted for display)
    stats.statusCodeDistribution = Object.entries(stats.byStatus)
      .sort((a, b) => b[1] - a[1])
      .map(([code, count]) => ({
        code: parseInt(code),
        count,
        percentage: ((count / stats.totalRequests) * 100).toFixed(1),
        category:
          code < 300
            ? "Success"
            : code < 400
            ? "Redirect"
            : code < 500
            ? "Client Error"
            : "Server Error",
      }));

    // Recent requests (last 20 for expandable display)
    stats.recentRequests = logs
      .slice(-20)
      .reverse()
      .map((log) => ({
        timestamp: log.timestamp,
        method: log.method || "GET",
        endpoint: log.endpoint,
        status: log.status || 200,
        duration: log.duration || 0,
        ip: log.ip || "unknown",
        userAgent: log.userAgent || "unknown",
        headers: log.headers || {},
        requestBody: log.requestBody,
        responseBody: log.responseBody,
        responseSize: log.responseSize ? formatBytes(log.responseSize) : "0 B",
        contentType: log.contentType,
        query: log.query,
      }));
  } catch (err) {
    console.error("Error reading request log:", err);
  }

  return stats;
}

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}
