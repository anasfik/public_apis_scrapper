const fs = require("fs");
const path = require("path");
const https = require("https");
const http = require("http");
const { authenticate } = require("../lib/auth");

// Check if API endpoint is alive with timeout
const checkApiStatus = (url) => {
  return new Promise((resolve) => {
    if (!url) {
      resolve({
        alive: false,
        responseTime: 0,
        statusCode: null,
        error: "No URL",
      });
      return;
    }

    const startTime = Date.now();
    const timeout = setTimeout(() => {
      resolve({
        alive: false,
        responseTime: -1,
        statusCode: null,
        error: "Timeout",
      });
    }, 5000); // 5 second timeout

    try {
      const urlObj = new URL(url);
      const lib = urlObj.protocol === "https:" ? https : http;

      const req = lib.request(
        {
          hostname: urlObj.hostname,
          port: urlObj.port,
          path: urlObj.pathname + urlObj.search,
          method: "HEAD",
          timeout: 5000,
        },
        (res) => {
          clearTimeout(timeout);
          const responseTime = Date.now() - startTime;
          const alive = res.statusCode >= 200 && res.statusCode < 500;
          resolve({
            alive,
            responseTime,
            statusCode: res.statusCode,
            error: null,
          });
        }
      );

      req.on("error", () => {
        clearTimeout(timeout);
        const responseTime = Date.now() - startTime;
        resolve({
          alive: false,
          responseTime,
          statusCode: null,
          error: "Connection failed",
        });
      });

      req.end();
    } catch (e) {
      clearTimeout(timeout);
      resolve({
        alive: false,
        responseTime: 0,
        statusCode: null,
        error: e.message,
      });
    }
  });
};

// Fetch JSON helper
const fetchJson = (url) => {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith("https") ? https : http;
    lib
      .get(url, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on("error", reject);
  });
};

// Fetch from PublicAPIs.io (25 pages)
const fetchPublicApis = async () => {
  const apis = [];
  const links = new Set();

  for (let page = 1; page <= 25; page++) {
    try {
      const url = `https://publicapis.io/_next/data/build/page/${page}.json`;
      const response = await fetchJson(url);

      if (response?.pageProps?.apisList) {
        for (const api of response.pageProps.apisList) {
          const link = api.Link;
          if (link && !links.has(link)) {
            links.add(link);
            apis.push(api);
          }
        }
      }
    } catch (e) {
      console.error(`Error fetching page ${page}:`, e.message);
    }
  }

  return apis;
};

// Fetch from Public APIs Dev
const fetchPublicApisDev = async () => {
  try {
    const url =
      "https://raw.githubusercontent.com/public-apis-dev/public-apis/main/db/resources.json";
    const response = await fetchJson(url);
    return response.entries || [];
  } catch (e) {
    console.error("Error fetching Public APIs Dev:", e.message);
    return [];
  }
};

// URL normalization helpers
const normalizeUrl = (raw) => {
  try {
    let s = raw.trim();
    if (!s.startsWith("http://") && !s.startsWith("https://")) {
      s = "https://" + s;
    }

    const url = new URL(s);
    const host = url.hostname.toLowerCase();
    const port =
      url.port && url.port !== "80" && url.port !== "443" ? `:${url.port}` : "";

    let pathname = url.pathname;
    if (pathname.length > 1 && pathname.endsWith("/")) {
      pathname = pathname.slice(0, -1);
    }

    // Remove tracking params
    const params = new URLSearchParams(url.search);
    const filtered = new URLSearchParams();
    for (const [key, value] of params) {
      const lk = key.toLowerCase();
      if (!lk.startsWith("utm_") && lk !== "ref" && lk !== "source") {
        filtered.append(key, value);
      }
    }

    const queryString = filtered.toString() ? `?${filtered.toString()}` : "";
    return `${host}${port}${pathname}${queryString}`;
  } catch {
    return null;
  }
};

const normalizedUrlId = (entry) => {
  const candidates = [
    "url",
    "website",
    "uri",
    "link",
    "homepage",
    "docs",
    "Link",
  ];
  for (const key of candidates) {
    const value = entry[key];
    if (typeof value === "string" && value.trim()) {
      const norm = normalizeUrl(value);
      if (norm) return norm;
    }
  }
  return null;
};

// Enrich API data with additional details and runtime checks
const enrichApiData = async (api) => {
  // Extract auth type
  let authType = "None";
  const authField = api.Auth || api.auth || "";
  if (authField) {
    if (typeof authField === "string") {
      authType = authField;
    } else if (Array.isArray(authField)) {
      authType = authField.join(", ");
    }
  }

  // Check HTTPS support
  const httpsSupported =
    api.HTTPS === true || api.HTTPS === "Yes" || api.https === true;

  // Check CORS support
  const corsField = api.CORS || api.cors;
  let corsInfo = "Unknown";
  if (corsField === true || corsField === "Yes") {
    corsInfo = "Yes";
  } else if (corsField === false || corsField === "No") {
    corsInfo = "No";
  } else if (corsField === "Unknown") {
    corsInfo = "Unknown";
  }

  // Extract API type/protocol
  let apiType = "REST";
  const typeField = (api.Type || api.type || "").toLowerCase();
  if (typeField.includes("graphql")) apiType = "GraphQL";
  else if (typeField.includes("soap")) apiType = "SOAP";
  else if (typeField.includes("rpc")) apiType = "RPC";
  else if (typeField.includes("webhook")) apiType = "Webhook";

  // Extract pricing info
  const pricing = api.Pricing || api.pricing || "Unknown";

  // Extract rate limit info
  const rateLimit = api["Rate limit"] || api.rateLimit || "Unknown";

  // Get API link
  const apiLink = api.Link || api.link || api.url || api.website || "";

  // Check API status at runtime
  const statusInfo = await checkApiStatus(apiLink);

  return {
    name: api.API || api.name || api.Name || "Unknown",
    description: api.description || api.Description || "",
    category: api.Category || api.category || "Uncategorized",
    auth: authType,
    https: httpsSupported,
    cors: corsInfo,
    apiType,
    pricing,
    rateLimit,
    link: apiLink,
    documentation: api.Documentation || api.documentation || "",
    // Runtime details
    isAlive: statusInfo.alive,
    responseTime: statusInfo.responseTime,
    statusCode: statusInfo.statusCode,
    lastChecked: new Date().toISOString(),
  };
};

// Normalize API data to match Flutter model
const normalizeApiForFlutter = (api) => {
  return {
    name: api.name,
    description: api.description,
    auth: api.auth,
    https: String(api.https),
    cors: api.cors,
    link: api.link,
    category: api.category,
    apiType: api.apiType,
    pricing: api.pricing,
    rateLimit: api.rateLimit,
    documentation: api.documentation,
    // Runtime details
    isAlive: api.isAlive,
    responseTime: api.responseTime,
    statusCode: api.statusCode,
    lastChecked: api.lastChecked,
  };
};

// Categorize APIs with enriched data
const categorizeApis = async (apis) => {
  const categories = {};

  // Process APIs in batches to avoid overwhelming the network
  const batchSize = 10;
  for (let i = 0; i < apis.length; i += batchSize) {
    const batch = apis.slice(i, i + batchSize);
    const enrichedBatch = await Promise.all(batch.map(enrichApiData));

    for (const enriched of enrichedBatch) {
      const category = enriched.category;

      if (!categories[category]) {
        categories[category] = [];
      }

      categories[category].push(normalizeApiForFlutter(enriched));
    }

    // Log progress
    console.log(
      `  Processed ${Math.min(i + batchSize, apis.length)}/${
        apis.length
      } APIs...`
    );
  }

  return categories;
};

// Convert categorized APIs to Flutter model format
const convertToCategoryApisFormat = (categorizedApis) => {
  return Object.entries(categorizedApis).map(([title, apis]) => ({
    title,
    apis,
  }));
};

// Main scraping logic
const scrapeApis = async () => {
  console.log("Starting API scraping...");

  const [publicApis, publicApisDev] = await Promise.all([
    fetchPublicApis(),
    fetchPublicApisDev(),
  ]);

  console.log(`Fetched ${publicApis.length} from PublicAPIs.io`);
  console.log(`Fetched ${publicApisDev.length} from Public APIs Dev`);

  const allApis = [...publicApisDev, ...publicApis];

  // Deduplicate
  const seen = new Set();
  const deduped = [];
  let duplicatesDropped = 0;
  let missingUrlLike = 0;

  for (const api of allApis) {
    const id = normalizedUrlId(api);
    if (id) {
      if (!seen.has(id)) {
        seen.add(id);
        deduped.push(api);
      } else {
        duplicatesDropped++;
      }
    } else {
      deduped.push(api);
      missingUrlLike++;
    }
  }

  // Categorize APIs
  const categorizedApis = await categorizeApis(deduped);
  const categoryApisFormat = convertToCategoryApisFormat(categorizedApis);

  // Save files
  const timestamp = new Date().toISOString().replace(/:/g, "-");
  const exportDir = path.join(__dirname, "..", "export");
  const timestampDir = path.join(exportDir, timestamp);

  if (!fs.existsSync(timestampDir)) {
    fs.mkdirSync(timestampDir, { recursive: true });
  }

  // Save raw uncategorized data
  const rawFileName = `uncategorized.json`;
  const rawFilePath = path.join(timestampDir, rawFileName);
  fs.writeFileSync(rawFilePath, JSON.stringify(deduped, null, 2));

  // Save categorized data
  const categorizedFileName = `categorized.json`;
  const categorizedFilePath = path.join(timestampDir, categorizedFileName);
  fs.writeFileSync(
    categorizedFilePath,
    JSON.stringify(categoryApisFormat, null, 2)
  );

  // Save categories list
  const categoriesFileName = `categories.json`;
  const categoriesFilePath = path.join(timestampDir, categoriesFileName);
  let categoriesList = Object.keys(categorizedApis).sort();

  // Add manual API categories if they exist
  const manualDir = path.join(__dirname, "..", "data");
  const manualPath = path.join(manualDir, "manual-apis.json");
  if (fs.existsSync(manualPath)) {
    try {
      const manualApis = JSON.parse(fs.readFileSync(manualPath, "utf8"));
      const manualCategories = [
        ...new Set(
          manualApis
            .map((api) => api.category)
            .filter((cat) => cat && !categoriesList.includes(cat))
        ),
      ];
      categoriesList = [...categoriesList, ...manualCategories].sort();
    } catch (e) {
      // Ignore errors reading manual APIs
    }
  }

  fs.writeFileSync(categoriesFilePath, JSON.stringify(categoriesList, null, 2));

  console.log(`\n✅ Export Summary:`);
  console.log(`   Folder: export/${timestamp}/`);
  console.log(`   Raw File: ${rawFileName}`);
  console.log(`   Categorized File: ${categorizedFileName}`);
  console.log(`   Categories File: ${categoriesFileName}`);
  console.log(`   Total Categories: ${categoriesList.length}`);
  console.log(`   Total APIs: ${deduped.length}`);

  return {
    folder: timestamp,
    rawFileName,
    categorizedFileName,
    categoriesFileName,
    totalFetched: allApis.length,
    unique: deduped.length,
    duplicatesDropped,
    missingUrlLike,
    totalCategories: categoriesList.length,
    categories: categoriesList,
  };
};

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Check authentication using API keys
  const authError = authenticate(req, "scrape");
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
    const result = await scrapeApis();

    res.json({
      success: true,
      message: "Scraping completed successfully",
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Scraping error:", error);
    res.status(500).json({
      success: false,
      error: "Scraping failed",
      message: error.message,
    });
  }
};
