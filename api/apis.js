const fs = require("fs");
const path = require("path");
const { authenticate } = require("../lib/auth");

const manualDir = path.join(__dirname, "..", "data");
const manualPath = path.join(manualDir, "manual-apis.json");

const ensureManualFile = () => {
  if (!fs.existsSync(manualDir)) {
    fs.mkdirSync(manualDir, { recursive: true });
  }
  if (!fs.existsSync(manualPath)) {
    fs.writeFileSync(manualPath, JSON.stringify([], null, 2));
  }
};

const readManualApis = () => {
  ensureManualFile();
  try {
    const raw = fs.readFileSync(manualPath, "utf8");
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
};

// Get the latest exported folder
const getLatestExportFolder = () => {
  const exportDir = path.join(__dirname, "..", "export");

  if (!fs.existsSync(exportDir)) {
    return null;
  }

  const folders = fs
    .readdirSync(exportDir)
    .filter((item) => {
      const itemPath = path.join(exportDir, item);
      return fs.statSync(itemPath).isDirectory();
    })
    .sort()
    .reverse();

  return folders.length > 0 ? path.join(exportDir, folders[0]) : null;
};

// Get a specific file from a specific folder by folder name and filename
const getExportFile = (folderName, fileName) => {
  const exportDir = path.join(__dirname, "..", "export");
  const filePath = path.join(exportDir, folderName, `${fileName}.json`);

  // Security check: ensure the path is within export directory
  if (
    fs.existsSync(filePath) &&
    filePath.startsWith(exportDir) &&
    path.resolve(filePath).startsWith(path.resolve(exportDir))
  ) {
    return filePath;
  }

  return null;
};

// Get a file from the latest export folder
const getLatestExportFile = (fileName) => {
  const latestFolder = getLatestExportFolder();
  if (!latestFolder) return null;

  const filePath = path.join(latestFolder, `${fileName}.json`);
  return fs.existsSync(filePath) ? filePath : null;
};

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Check authentication using API keys
  const authError = authenticate(req, "apis");
  if (authError) {
    return res.status(authError.status).json({
      error: authError.error,
      message:
        authError.error === "Authentication required"
          ? "Please provide an API key in Authorization header or query parameter"
          : authError.message || "The provided API key is not valid",
    });
  }

  try {
    // Check query parameters for specific requests
    const requestedFolder = req.query.folder; // specific folder name
    const requestedFile = req.query.file || "categorized"; // default to categorized

    let targetFile;

    if (requestedFolder) {
      // Get specific file from specific folder
      targetFile = getExportFile(requestedFolder, requestedFile);

      if (!targetFile) {
        return res.status(404).json({
          error: "File not found",
          message: `The file "${requestedFile}.json" in folder "${requestedFolder}" does not exist`,
        });
      }
    } else {
      // Get file from the latest folder
      targetFile = getLatestExportFile(requestedFile);

      if (!targetFile) {
        return res.status(404).json({
          error: "No API data found",
          message: "Please run the scraper first to generate API data",
        });
      }
    }

    const data = JSON.parse(fs.readFileSync(targetFile, "utf8"));
    const folderName = path.basename(path.dirname(targetFile));
    const fileName = path.basename(targetFile);

    const manualApis = readManualApis();
    let combined = data;

    if (Array.isArray(data)) {
      // categorized.json shape
      const manualAsCategory = {
        title: "Manual",
        apis: manualApis.map((api) => ({
          name: api.name,
          description: api.description,
          auth: api.auth,
          https: String(api.https),
          cors: api.cors,
          link: api.link,
          category: api.category || "Manual",
          apiType: api.apiType || "REST",
          pricing: api.pricing || "Unknown",
          rateLimit: api.rateLimit || "Unknown",
          documentation: api.documentation || api.link,
          source: "manual",
          createdAt: api.createdAt,
          updatedAt: api.updatedAt,
        })),
      };
      combined = [...data, manualAsCategory];
    } else if (typeof data === "object") {
      // object map fallback
      combined = { ...data, manual: manualApis };
    }

    const count = Array.isArray(combined)
      ? combined.reduce(
          (acc, cat) => acc + (Array.isArray(cat.apis) ? cat.apis.length : 0),
          0
        )
      : Object.keys(combined).length;

    res.json({
      success: true,
      count,
      data: combined,
      fileName,
      folder: folderName,
      exportedAt: folderName,
    });
  } catch (error) {
    console.error("Error reading API data:", error);
    res.status(500).json({
      error: "Internal server error",
      message: "Failed to read API data",
    });
  }
};
