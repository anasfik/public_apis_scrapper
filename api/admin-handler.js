const fs = require("fs");
const path = require("path");
const {
  validateApiKey,
  checkScope,
  readApiKeys,
  writeApiKeys,
  generateKey,
} = require("../lib/api-keys");
const crypto = require("crypto");

/**
 * =====================================================
 * ADMIN HANDLER - API MANAGEMENT
 * =====================================================
 *
 * This handler manages the complete API catalog for administrators.
 *
 * ENDPOINTS:
 *
 * GET /admin/apis
 *   - Returns all APIs (scraped + manual combined)
 *   - Response includes total count and API array
 *   - Each API has a "source" field: "scraped" or "manual"
 *
 * POST /admin/apis
 *   - Creates a new MANUAL API entry
 *   - Saves to /data/manual-apis.json
 *   - Generates unique ID, records timestamp
 *
 * PUT /admin/apis
 *   - Updates an existing MANUAL API entry
 *   - Only manual APIs can be edited (scraped are read-only)
 *   - Updates in /data/manual-apis.json
 *
 * DELETE /admin/apis
 *   - Deletes a MANUAL API entry
 *   - Only manual APIs can be deleted
 *   - Removes from /data/manual-apis.json
 *
 * SCRAPED APIs (READ-ONLY):
 *   - Loaded from latest /export/[timestamp]/categorized.json
 *   - Merged with manual APIs before returning
 *   - Cannot be edited/deleted via API (modify via scraper)
 *
 * =====================================================
 */

// Authenticate admin using API keys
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

// Manual APIs management
const manualDir = path.join(__dirname, "..", "data");
const manualPath = path.join(manualDir, "manual-apis.json");
const exportDir = path.join(__dirname, "..", "export");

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

// Submissions management
const getSubmissionsFromFolder = (folderPath) => {
  if (!fs.existsSync(folderPath)) {
    return [];
  }

  return fs
    .readdirSync(folderPath)
    .filter((file) => file.endsWith(".json"))
    .map((file) => {
      try {
        const content = fs.readFileSync(path.join(folderPath, file), "utf8");
        return JSON.parse(content);
      } catch (e) {
        return null;
      }
    })
    .filter((item) => item !== null);
};

const moveSubmission = (
  submissionId,
  fromFolder,
  toFolder,
  additionalData = {}
) => {
  const fromPath = path.join(fromFolder, `${submissionId}.json`);
  const toPath = path.join(toFolder, `${submissionId}.json`);

  if (!fs.existsSync(fromPath)) {
    return false;
  }

  const submission = JSON.parse(fs.readFileSync(fromPath, "utf8"));
  Object.assign(submission, additionalData, {
    reviewedAt: new Date().toISOString(),
  });

  fs.writeFileSync(toPath, JSON.stringify(submission, null, 2));
  fs.unlinkSync(fromPath);

  return true;
};

const ensureFolders = () => {
  const folders = [
    path.join(__dirname, "..", "submissions"),
    path.join(__dirname, "..", "submissions", "pending"),
    path.join(__dirname, "..", "submissions", "approved"),
    path.join(__dirname, "..", "submissions", "rejected"),
  ];

  folders.forEach((folder) => {
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
  });
};

// Main handler
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const authError = authenticateAdmin(req);
  if (authError) {
    return res.status(authError.status).json({
      error: authError.error,
      message: "Admin authentication required",
    });
  }

  try {
    const pathname = req.url.split("?")[0];

    // ============ SUBMISSIONS ============
    if (pathname.startsWith("/admin/submissions")) {
      ensureFolders();
      const pendingDir = path.join(process.cwd(), "submissions", "pending");
      const approvedDir = path.join(process.cwd(), "submissions", "approved");
      const rejectedDir = path.join(process.cwd(), "submissions", "rejected");

      // GET submissions
      if (req.method === "GET") {
        const status = req.query.status || "pending";
        let submissions = [];

        if (status === "pending" || status === "all") {
          submissions = submissions.concat(
            getSubmissionsFromFolder(pendingDir)
          );
        }
        if (status === "approved" || status === "all") {
          submissions = submissions.concat(
            getSubmissionsFromFolder(approvedDir)
          );
        }
        if (status === "rejected" || status === "all") {
          submissions = submissions.concat(
            getSubmissionsFromFolder(rejectedDir)
          );
        }

        submissions.sort(
          (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)
        );

        return res.json({
          success: true,
          status,
          count: submissions.length,
          data: submissions,
        });
      }

      // POST approve
      if (req.method === "POST" && pathname.includes("approve")) {
        const { submissionId, reviewedBy } = req.body;

        if (!submissionId) {
          return res.status(400).json({
            error: "Missing parameter",
            message: "submissionId is required",
          });
        }

        const success = moveSubmission(submissionId, pendingDir, approvedDir, {
          status: "approved",
          reviewedBy: reviewedBy || "admin",
        });

        if (!success) {
          return res.status(404).json({
            error: "Submission not found",
            message: `No pending submission found with ID: ${submissionId}`,
          });
        }

        return res.json({
          success: true,
          message: "Submission approved",
          submissionId,
        });
      }

      // PUT reject
      if (req.method === "PUT" && pathname.includes("reject")) {
        const { submissionId, rejectionReason, reviewedBy } = req.body;

        if (!submissionId) {
          return res.status(400).json({
            error: "Missing parameter",
            message: "submissionId is required",
          });
        }

        if (!rejectionReason) {
          return res.status(400).json({
            error: "Missing parameter",
            message: "rejectionReason is required",
          });
        }

        const success = moveSubmission(submissionId, pendingDir, rejectedDir, {
          status: "rejected",
          rejectionReason,
          reviewedBy: reviewedBy || "admin",
        });

        if (!success) {
          return res.status(404).json({
            error: "Submission not found",
            message: `No pending submission found with ID: ${submissionId}`,
          });
        }

        return res.json({
          success: true,
          message: "Submission rejected",
          submissionId,
          rejectionReason,
        });
      }

      // DELETE submission
      if (req.method === "DELETE") {
        const { submissionId } = req.body;

        if (!submissionId) {
          return res.status(400).json({
            error: "Missing parameter",
            message: "submissionId is required",
          });
        }

        let deleted = false;

        [pendingDir, approvedDir, rejectedDir].forEach((folder) => {
          const filePath = path.join(folder, `${submissionId}.json`);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            deleted = true;
          }
        });

        if (!deleted) {
          return res.status(404).json({
            error: "Submission not found",
            message: `No submission found with ID: ${submissionId}`,
          });
        }

        return res.json({
          success: true,
          message: "Submission deleted",
          submissionId,
        });
      }
    }

    // ============ APIs MANAGEMENT ============
    if (pathname.startsWith("/admin/apis")) {
      // GET APIs
      if (req.method === "GET") {
        const source = req.query.source || "all";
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

      // POST create manual API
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

      // PUT update manual API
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

      // DELETE manual API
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
    }

    // ============ API KEYS MANAGEMENT ============
    if (pathname.startsWith("/admin/api-keys")) {
      // GET API keys
      if (req.method === "GET") {
        const keys = readApiKeys();
        const sanitized = keys.map((k) => ({
          id: k.id,
          name: k.name,
          keyPreview: `${k.key.substring(0, 7)}...${k.key.substring(
            k.key.length - 4
          )}`,
          scope: k.scope,
          createdAt: k.createdAt,
          lastUsed: k.lastUsed,
          active: k.active,
        }));
        return res.json({
          success: true,
          count: sanitized.length,
          data: sanitized,
        });
      }

      // POST create key
      if (req.method === "POST") {
        const { name, scope } = req.body || {};
        if (!name) return res.status(400).json({ error: "name is required" });

        const keys = readApiKeys();
        const newKey = {
          id: crypto.randomUUID(),
          name,
          key: generateKey(),
          scope: Array.isArray(scope)
            ? scope
            : ["search", "recommend", "submit"],
          createdAt: new Date().toISOString(),
          lastUsed: null,
          active: true,
        };
        keys.push(newKey);
        writeApiKeys(keys);

        return res.status(201).json({
          success: true,
          message:
            "API key created. Store the key safely - it won't be shown again.",
          key: newKey.key,
          keyData: {
            id: newKey.id,
            name: newKey.name,
            scope: newKey.scope,
            createdAt: newKey.createdAt,
          },
        });
      }

      // PUT update key
      if (req.method === "PUT") {
        const { id, name, scope, active } = req.body || {};
        if (!id) return res.status(400).json({ error: "id is required" });

        const keys = readApiKeys();
        const idx = keys.findIndex((k) => k.id === id);
        if (idx === -1) return res.status(404).json({ error: "Key not found" });

        if (name) keys[idx].name = name;
        if (scope && Array.isArray(scope)) keys[idx].scope = scope;
        if (active !== undefined) keys[idx].active = active;

        writeApiKeys(keys);

        return res.json({
          success: true,
          data: {
            id: keys[idx].id,
            name: keys[idx].name,
            scope: keys[idx].scope,
            active: keys[idx].active,
          },
        });
      }

      // DELETE key
      if (req.method === "DELETE") {
        const { id } = req.body || {};
        if (!id) return res.status(400).json({ error: "id is required" });

        const keys = readApiKeys();
        const filtered = keys.filter((k) => k.id !== id);
        if (filtered.length === keys.length) {
          return res.status(404).json({ error: "Key not found" });
        }

        writeApiKeys(filtered);
        return res.json({ success: true, message: "API key deleted", id });
      }
    }

    return res.status(404).json({ error: "Admin endpoint not found" });
  } catch (error) {
    console.error("Admin handler error:", error);
    res
      .status(500)
      .json({ error: "Internal server error", message: error.message });
  }
};
