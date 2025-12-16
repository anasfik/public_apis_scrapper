const fs = require("fs");
const path = require("path");
const { authenticate } = require("../lib/auth");

/**
 * =====================================================
 * API DATA ARCHITECTURE EXPLANATION
 * =====================================================
 *
 * This application manages two types of APIs in the catalog:
 *
 * 1. SCRAPED APIs (from public sources)
 *    - Source: PublicAPIs.io and GitHub repositories
 *    - Storage: /export/[timestamp]/ folder
 *    - Files: categorized.json, uncategorized.json, categories.json
 *    - Flow: Scraper retrieves APIs → Categorizes them → Exports to JSON files
 *    - Usage: Read-only, bulk imported, always available
 *    - Example source field: "scraped"
 *
 * 2. MANUAL APIs (user-added)
 *    - Source: Admin dashboard (Add Manual API form)
 *    - Storage: /data/manual-apis.json
 *    - Flow: Admin adds via dashboard → Saved to manual-apis.json
 *    - Usage: CRUD operations (Create, Read, Update, Delete)
 *    - Example source field: "manual"
 *
 * WHEN CLIENT CALLS /search or /APIs.json:
 * - Both scraped AND manual APIs are merged into one response
 * - Scraped APIs are loaded from latest /export/[timestamp]/categorized.json
 * - Manual APIs are loaded from /data/manual-apis.json
 * - Results are combined and returned as a single array
 * - Each API includes a "source" field indicating type
 *
 * DATA FLOW:
 *
 * Dashboard Admin View:
 *   /admin/apis (GET) → loads all scraped + manual APIs
 *   /admin/apis (POST) → adds new manual API
 *   /admin/apis (PUT) → updates manual API
 *   /admin/apis (DELETE) → deletes manual API
 *
 * Client API Calls:
 *   /search?q=weather → searches both scraped and manual APIs
 *   /APIs.json → returns complete catalog (scraped + manual)
 *   Both responses include source field for each API
 *
 * =====================================================
 */

// Get the latest export folder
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

// Load categorized APIs
const loadCategorizedApis = () => {
  const latestFolder = getLatestExportFolder();
  if (!latestFolder) return [];

  const filePath = path.join(latestFolder, "categorized.json");
  if (!fs.existsSync(filePath)) return [];

  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

  // Flatten the categorized structure into a single array
  const flattened = [];
  for (const category of data) {
    flattened.push(...category.apis);
  }

  return flattened;
};

// Load manual APIs
const loadManualApis = () => {
  const manualDir = path.join(__dirname, "..", "data");
  const manualPath = path.join(manualDir, "manual-apis.json");

  if (!fs.existsSync(manualPath)) return [];

  try {
    const data = JSON.parse(fs.readFileSync(manualPath, "utf8"));
    return Array.isArray(data)
      ? data.map((api) => ({
          ...api,
          source: "manual",
        }))
      : [];
  } catch (e) {
    return [];
  }
};

// Merge scraped and manual APIs
const mergeAllApis = () => {
  const scraped = loadCategorizedApis().map((api) => ({
    ...api,
    source: api.source || "scraped",
  }));
  const manual = loadManualApis();
  return [...scraped, ...manual];
};

// Search APIs by query string
const searchApis = (apis, query) => {
  const lowerQuery = query.toLowerCase();

  return apis.filter((api) => {
    const name = (api.name || "").toLowerCase();
    const description = (api.description || "").toLowerCase();
    const category = (api.category || "").toLowerCase();

    return (
      name.includes(lowerQuery) ||
      description.includes(lowerQuery) ||
      category.includes(lowerQuery)
    );
  });
};

// Filter APIs by multiple criteria
const filterApis = (apis, filters) => {
  let results = [...apis];

  // Filter by pricing
  if (filters.pricing) {
    const pricingList = Array.isArray(filters.pricing)
      ? filters.pricing
      : [filters.pricing];
    results = results.filter((api) =>
      pricingList.some((p) =>
        (api.pricing || "").toLowerCase().includes(p.toLowerCase())
      )
    );
  }

  // Filter by auth type
  if (filters.auth) {
    const authList = Array.isArray(filters.auth)
      ? filters.auth
      : [filters.auth];
    results = results.filter((api) =>
      authList.some((a) =>
        (api.auth || "").toLowerCase().includes(a.toLowerCase())
      )
    );
  }

  // Filter by CORS support
  if (filters.cors !== undefined) {
    const corsValue = String(filters.cors).toLowerCase();
    results = results.filter(
      (api) => (api.cors || "").toLowerCase() === corsValue
    );
  }

  // Filter by HTTPS support
  if (filters.https !== undefined) {
    const httpsValue = String(filters.https).toLowerCase() === "true";
    results = results.filter(
      (api) => String(api.https).toLowerCase() === String(httpsValue)
    );
  }

  // Filter by API type
  if (filters.apiType) {
    const typeList = Array.isArray(filters.apiType)
      ? filters.apiType
      : [filters.apiType];
    results = results.filter((api) =>
      typeList.some(
        (t) => (api.apiType || "").toLowerCase() === t.toLowerCase()
      )
    );
  }

  // Filter by category
  if (filters.category) {
    const categoryList = Array.isArray(filters.category)
      ? filters.category
      : [filters.category];
    results = results.filter((api) =>
      categoryList.some(
        (c) => (api.category || "").toLowerCase() === c.toLowerCase()
      )
    );
  }

  // Filter by alive status
  if (filters.alive !== undefined) {
    const aliveValue = String(filters.alive).toLowerCase() === "true";
    results = results.filter((api) => api.isAlive === aliveValue);
  }

  // Filter by max response time (in ms)
  if (filters.maxResponseTime !== undefined) {
    const maxTime = parseInt(filters.maxResponseTime);
    results = results.filter(
      (api) => api.responseTime !== -1 && api.responseTime <= maxTime
    );
  }

  return results;
};

// Sort APIs
const sortApis = (apis, sortBy = "name", sortOrder = "asc") => {
  const sorted = [...apis].sort((a, b) => {
    let aVal, bVal;

    switch (sortBy) {
      case "name":
        aVal = (a.name || "").toLowerCase();
        bVal = (b.name || "").toLowerCase();
        break;
      case "responseTime":
        aVal = a.responseTime || 0;
        bVal = b.responseTime || 0;
        break;
      case "category":
        aVal = (a.category || "").toLowerCase();
        bVal = (b.category || "").toLowerCase();
        break;
      default:
        aVal = (a.name || "").toLowerCase();
        bVal = (b.name || "").toLowerCase();
    }

    if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
    if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  return sorted;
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
  const authError = authenticate(req, "search");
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
    const allApis = mergeAllApis();

    // Deduplicate by link (manual preferred over scraped)
    const deduped = [];
    const seen = new Map();
    for (const item of allApis) {
      const key = (item.link || "").toLowerCase();
      if (!key) continue;
      if (!seen.has(key)) {
        seen.set(key, item);
      } else {
        // Prefer manual over scraped
        if (item.source === "manual") {
          seen.set(key, item);
        }
      }
    }
    // If link is missing, fallback to name+category
    for (const item of allApis) {
      if (item.link) continue;
      const key = (item.name + "::" + item.category).toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, item);
      } else {
        if (item.source === "manual") {
          seen.set(key, item);
        }
      }
    }
    const dedupedApis = Array.from(seen.values());

    if (!dedupedApis.length) {
      return res.status(404).json({
        error: "No API data found",
        message: "Please run the scraper first to generate API data",
      });
    }

    // Get search query
    const query = (req.query.q || "").trim();

    // Get filters
    const filters = {
      pricing: req.query.pricing,
      auth: req.query.auth,
      cors: req.query.cors,
      https: req.query.https,
      apiType: req.query.apiType,
      category: req.query.category,
      alive: req.query.alive,
      maxResponseTime: req.query.maxResponseTime,
    };

    // Remove undefined filters
    Object.keys(filters).forEach(
      (key) => filters[key] === undefined && delete filters[key]
    );

    // Apply search
    let results = query ? searchApis(dedupedApis, query) : [...dedupedApis];

    // Apply filters
    if (Object.keys(filters).length > 0) {
      results = filterApis(results, filters);
    }

    // Apply sorting
    const allowedSortBy = ["name", "responseTime", "category"];
    const sortBy = allowedSortBy.includes(req.query.sortBy)
      ? req.query.sortBy
      : "name";
    const sortOrder = req.query.sortOrder === "desc" ? "desc" : "asc";
    results = sortApis(results, sortBy, sortOrder);

    // Apply pagination
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100
    );
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const paginatedResults = results.slice(startIndex, endIndex);
    const totalPages = Math.ceil(results.length / limit);

    res.json({
      success: true,
      query,
      filters: Object.keys(filters).length > 0 ? filters : null,
      pagination: {
        page,
        limit,
        total: results.length,
        totalPages,
        hasMore: page < totalPages,
      },
      data: paginatedResults,
    });
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({
      error: "Search failed",
      message: error.message,
    });
  }
};
