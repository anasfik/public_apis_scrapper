const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const dataDir = path.join(process.cwd(), "data");
const apiKeysPath = path.join(dataDir, "api-keys.json");

const ensureDataDir = () => {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
};

const readApiKeys = () => {
  ensureDataDir();
  try {
    if (!fs.existsSync(apiKeysPath)) {
      // Initialize with default admin key
      const adminKey = generateKey();
      const defaultKeys = [
        {
          id: crypto.randomUUID(),
          name: "Default Admin Key",
          key: adminKey,
          scope: ["admin", "submit", "search", "recommend", "apis"],
          createdAt: new Date().toISOString(),
          lastUsed: null,
          active: true,
        },
      ];
      fs.writeFileSync(apiKeysPath, JSON.stringify(defaultKeys, null, 2));
      return defaultKeys;
    }
    const raw = fs.readFileSync(apiKeysPath, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    console.error("Error reading API keys:", e);
    return [];
  }
};

const writeApiKeys = (keys) => {
  ensureDataDir();
  fs.writeFileSync(apiKeysPath, JSON.stringify(keys, null, 2));
};

const generateKey = () => {
  return `sk_${crypto.randomBytes(24).toString("hex")}`;
};

const validateApiKey = (req) => {
  // Check query parameters first (explicit API key), then Authorization header
  let keyString =
    req.query.key || req.query.token || req.headers["authorization"] || "";

  if (keyString.startsWith("Bearer ")) {
    keyString = keyString.slice(7).trim();
  }

  if (!keyString) {
    return {
      error: "Authentication required",
      status: 401,
    };
  }

  const keys = readApiKeys();

  const apiKey = keys.find(
    (k) =>
      k.key === keyString &&
      k.active &&
      (!k.expiresAt || new Date(k.expiresAt) > new Date())
  );

  if (!apiKey) {                                        
    return {
      error: "Invalid API key",
      status: 403,
    };
  }

  // Update last used timestamp
  apiKey.lastUsed = new Date().toISOString();
  writeApiKeys(keys);

  return { apiKey }; // Return the key object for scope checking
};

const checkScope = (apiKey, requiredScope) => {
  if (!apiKey) return false;
  if (apiKey.scope.includes("*")) return true; // Wildcard scope
  return apiKey.scope.includes(requiredScope);
};

const requireApiKey = (requiredScope = null) => {
  return (req, res, next) => {
    const result = validateApiKey(req);

    if (result.error) {
      return res.status(result.status).json({
        error: result.error,
        message:
          result.error === "Authentication required"
            ? "Please provide an API key in Authorization header or ?key= query parameter"
            : "The provided API key is not valid or has expired",
      });
    }

    // Check scope if required
    if (requiredScope && !checkScope(result.apiKey, requiredScope)) {
      return res.status(403).json({
        error: "Insufficient permissions",
        message: `This API key does not have ${requiredScope} scope`,
      });
    }

    req.apiKey = result.apiKey;
    next();
  };
};

module.exports = {
  readApiKeys,
  writeApiKeys,
  generateKey,
  validateApiKey,
  checkScope,
  requireApiKey,
};
