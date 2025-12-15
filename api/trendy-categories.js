const fs = require("fs");
const path = require("path");
const { authenticate } = require("../lib/auth");

const DATA_PATH = path.join(__dirname, "..", "data", "trendy-categories.json");

function readTrendyCategories() {
  try {
    if (!fs.existsSync(DATA_PATH)) return [];
    const data = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("Failed to read trendy categories:", err);
    return [];
  }
}

function writeTrendyCategories(categories) {
  const dir = path.dirname(DATA_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DATA_PATH, JSON.stringify(categories, null, 2));
}

module.exports = (req, res) => {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Use the same scope as /APIs.json ("apis") so API consumers can manage trendy categories
  const authError = authenticate(req, "apis");
  if (authError) {
    return res.status(authError.status).json({
      success: false,
      error: authError.error,
      message:
        authError.error === "Authentication required"
          ? "Please provide an API key in Authorization header or query parameter"
          : authError.message || "The provided API key is not valid",
    });
  }

  if (req.method === "GET") {
    const categories = readTrendyCategories();
    return res.json({ success: true, categories });
  }

  if (req.method === "POST") {
    const body = req.body || {};
    const categories = Array.isArray(body.categories) ? body.categories : null;
    if (!categories) {
      return res
        .status(400)
        .json({ success: false, error: "categories array required" });
    }

    const cleaned = Array.from(
      new Set(categories.map((c) => String(c || "").trim()).filter(Boolean))
    );

    writeTrendyCategories(cleaned);
    return res.json({ success: true, categories: cleaned });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
};
