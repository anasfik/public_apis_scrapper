const fs = require("fs");
const path = require("path");
const { validateApiKey, checkScope } = require("../lib/api-keys");

/**
 * GET /admin/files/read
 * Admin-only endpoint to read file contents from data/, export/, or submissions/ folders
 * Query params: path (relative path to file)
 *
 * Response:
 * {
 *   success: boolean,
 *   content: string,
 *   filename: string,
 *   size: number,
 *   mtime: string
 * }
 */
module.exports = (req, res) => {
  // Check if user has admin API key
  const authResult = validateApiKey(req);
  if (authResult.error) {
    return res.status(401).json({
      success: false,
      error: authResult.error || "Unauthorized",
    });
  }

  // Check for admin scope
  if (!checkScope(authResult.apiKey, "admin")) {
    return res.status(403).json({
      success: false,
      error: "Insufficient permissions - admin scope required",
    });
  }

  if (req.method !== "GET") {
    return res
      .status(405)
      .json({ error: "Method not allowed", success: false });
  }

  try {
    const filePath = req.query.path || "";
    if (!filePath) {
      return res.status(400).json({
        success: false,
        error: "No file path provided",
      });
    }

    // Security: prevent path traversal
    const normalizedPath = path.normalize(filePath);
    if (normalizedPath.startsWith("..")) {
      return res.status(403).json({
        success: false,
        error: "Access denied: invalid path",
      });
    }

    // Only allow reading from specific folders
    const allowedDirs = [
      path.join(__dirname, "..", "data"),
      path.join(__dirname, "..", "export"),
      path.join(__dirname, "..", "submissions"),
    ];

    let fullPath = null;
    for (const dir of allowedDirs) {
      const testPath = path.join(dir, normalizedPath);
      if (testPath.startsWith(dir) && fs.existsSync(testPath)) {
        fullPath = testPath;
        break;
      }
    }

    if (!fullPath) {
      return res.status(404).json({
        success: false,
        error: "File not found",
      });
    }

    const stat = fs.statSync(fullPath);
    if (!stat.isFile()) {
      return res.status(400).json({
        success: false,
        error: "Path is not a file",
      });
    }

    // Check file size (limit to 5MB)
    if (stat.size > 5 * 1024 * 1024) {
      return res.status(413).json({
        success: false,
        error: "File too large (max 5MB)",
      });
    }

    const content = fs.readFileSync(fullPath, "utf8");

    res.status(200).json({
      success: true,
      content,
      filename: path.basename(fullPath),
      size: stat.size,
      mtime: stat.mtime.toISOString(),
    });
  } catch (err) {
    console.error("Error reading file:", err);
    res.status(500).json({
      success: false,
      error: "Failed to read file",
    });
  }
};
