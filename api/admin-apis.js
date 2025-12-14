const fs = require("fs");
const path = require("path");
const { validateApiKey, checkScope } = require("./api-keys");

const manualDir = path.join(process.cwd(), "data");
const manualPath = path.join(manualDir, "manual-apis.json");
const exportDir = path.join(process.cwd(), "export");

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

const writeManualApis = (list) => {
  ensureManualFile();
  fs.writeFileSync(manualPath, JSON.stringify(list, null, 2));
};

const authenticateAdmin = (req) => {
  const result = validateApiKey(req);

  if (result.error) {
    return result;
  }

  // Check for admin scope
  if (!checkScope(result.apiKey, "admin")) {
    return {
      error: "Insufficient permissions",
      message: "This API key does not have admin scope",
      status: 403,
    };
  }

  req.apiKey = result.apiKey;
  return null;
};

const getLatestExportFolder = () => {
  if (!fs.existsSync(exportDir)) return null;
  const folders = fs
    .readdirSync(exportDir)
    .filter((item) => fs.statSync(path.join(exportDir, item)).isDirectory())
    .sort()
    .reverse();
  return folders[0] ? path.join(exportDir, folders[0]) : null;
};

const loadScrapedFlat = () => {
  const latest = getLatestExportFolder();
  if (!latest) return [];
  const categorizedPath = path.join(latest, "categorized.json");
  if (!fs.existsSync(categorizedPath)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(categorizedPath, "utf8"));
    if (!Array.isArray(data)) return [];
    const flat = [];
    data.forEach((cat) => {
      if (Array.isArray(cat.apis)) {
        cat.apis.forEach((api) => {
          flat.push({
            ...api,
            category: api.category || cat.title,
            source: "scraped",
          });
        });
      }
    });
    return flat;
  } catch {
    return [];
  }
};

const validateManual = (body) => {
  const errors = [];
  if (!body.name || !body.name.trim()) errors.push("name is required");
  if (!body.link || !body.link.trim()) errors.push("link is required");
  if (!body.description || body.description.trim().length < 5)
    errors.push("description must be at least 5 characters");
  if (!body.category || !body.category.trim())
    errors.push("category is required");
  return errors;
};

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const authError = authenticateAdmin(req);
  if (authError) {
    return res.status(authError.status).json({ error: authError.message });
  }

  try {
    if (req.method === "GET") {
      const source = req.query.source || "all"; // manual | scraped | all
      const manual = readManualApis().map((api) => ({
        ...api,
        source: "manual",
      }));
      const scraped = source === "manual" ? [] : loadScrapedFlat();
      const data =
        source === "scraped"
          ? scraped
          : source === "manual"
          ? manual
          : [...scraped, ...manual];
      return res.json({ success: true, count: data.length, data });
    }

    if (req.method === "POST") {
      const errors = validateManual(req.body || {});
      if (errors.length) {
        return res.status(400).json({ error: "Validation failed", errors });
      }
      const list = readManualApis();
      const now = new Date().toISOString();
      const entry = {
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: req.body.name.trim(),
        description: req.body.description.trim(),
        category: req.body.category.trim(),
        link: req.body.link.trim(),
        auth: req.body.auth ? req.body.auth.trim() : "Unknown",
        https: req.body.https === true || req.body.https === "true",
        cors: req.body.cors ? req.body.cors.trim() : "Unknown",
        apiType: req.body.apiType ? req.body.apiType.trim() : "REST",
        pricing: req.body.pricing ? req.body.pricing.trim() : "Unknown",
        rateLimit: req.body.rateLimit ? req.body.rateLimit.trim() : "Unknown",
        documentation: req.body.documentation
          ? req.body.documentation.trim()
          : req.body.link.trim(),
        source: "manual",
        createdAt: now,
        updatedAt: now,
      };
      list.push(entry);
      writeManualApis(list);
      return res.status(201).json({ success: true, entry });
    }

    if (req.method === "PUT") {
      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: "id is required" });
      const list = readManualApis();
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1)
        return res.status(404).json({ error: "Manual API not found" });
      const updated = {
        ...list[idx],
        ...req.body,
        updatedAt: new Date().toISOString(),
      };
      list[idx] = updated;
      writeManualApis(list);
      return res.json({ success: true, entry: updated });
    }

    if (req.method === "DELETE") {
      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: "id is required" });
      const list = readManualApis();
      const filtered = list.filter((item) => item.id !== id);
      if (filtered.length === list.length) {
        return res.status(404).json({ error: "Manual API not found" });
      }
      writeManualApis(filtered);
      return res.json({ success: true, deleted: id });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    console.error("Admin APIs error:", error);
    res
      .status(500)
      .json({ error: "Internal server error", message: error.message });
  }
};
