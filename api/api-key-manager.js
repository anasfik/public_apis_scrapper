const {
  readApiKeys,
  writeApiKeys,
  generateKey,
  validateApiKey,
} = require("./api-keys");

module.exports = (req, res) => {
  // First, validate that this request is from an admin key
  const result = validateApiKey(req);
  if (result.error || !result.apiKey.scope.includes("admin")) {
    return res.status(result.error ? result.status : 403).json({
      error: "Unauthorized",
      message: "Only admin API keys can manage keys",
    });
  }

  const method = req.method;

  if (method === "GET") {
    // List all API keys (without showing full keys)
    const keys = readApiKeys();
    const safeKeys = keys.map((k) => ({
      id: k.id,
      name: k.name,
      scope: k.scope,
      createdAt: k.createdAt,
      lastUsed: k.lastUsed,
      active: k.active,
      expiresAt: k.expiresAt,
      keyPreview: k.key.slice(0, 10) + "...",
    }));
    return res.json(safeKeys);
  }

  if (method === "POST") {
    // Create a new API key
    const { name, scope } = req.body;

    if (!name || !scope || !Array.isArray(scope)) {
      return res.status(400).json({
        error: "Invalid request",
        message: "Provide name (string) and scope (array)",
      });
    }

    const newKey = {
      id: require("crypto").randomUUID(),
      name,
      key: generateKey(),
      scope,
      createdAt: new Date().toISOString(),
      lastUsed: null,
      active: true,
    };

    const keys = readApiKeys();
    keys.push(newKey);
    writeApiKeys(keys);

    return res.status(201).json({
      message:
        "API key created successfully. Save this key, it won't be shown again!",
      key: newKey,
    });
  }

  if (method === "PUT") {
    // Update API key (name, scope, active status)
    const { id, name, scope, active } = req.body;

    if (!id) {
      return res.status(400).json({ error: "API key ID required" });
    }

    const keys = readApiKeys();
    const keyIndex = keys.findIndex((k) => k.id === id);

    if (keyIndex === -1) {
      return res.status(404).json({ error: "API key not found" });
    }

    if (name) keys[keyIndex].name = name;
    if (scope && Array.isArray(scope)) keys[keyIndex].scope = scope;
    if (typeof active === "boolean") keys[keyIndex].active = active;

    writeApiKeys(keys);
    return res.json({ message: "API key updated", key: keys[keyIndex] });
  }

  if (method === "DELETE") {
    // Delete API key
    const { id } = req.body || req.query;

    if (!id) {
      return res.status(400).json({ error: "API key ID required" });
    }

    const keys = readApiKeys();
    const filtered = keys.filter((k) => k.id !== id);

    if (filtered.length === keys.length) {
      return res.status(404).json({ error: "API key not found" });
    }

    writeApiKeys(filtered);
    return res.json({ message: "API key deleted" });
  }

  return res.status(405).json({ error: "Method not allowed" });
};
