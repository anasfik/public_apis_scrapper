const fs = require("fs");
const path = require("path");
const { authenticate } = require("../lib/auth");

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

// Calculate similarity score between two APIs
const calculateSimilarity = (api1, api2) => {
  let score = 0;

  // Same category = strong similarity
  if (api1.category === api2.category) score += 40;

  // Same API type = good similarity
  if (api1.apiType === api2.apiType) score += 20;

  // Same pricing = moderate similarity
  if (api1.pricing === api2.pricing) score += 15;

  // Same CORS support = good for web use
  if (api1.cors === api2.cors) score += 10;

  // Both are alive = bonus
  if (api1.isAlive && api2.isAlive) score += 10;

  // Similar response time (within 500ms) = bonus
  if (
    Math.abs(api1.responseTime - api2.responseTime) < 500 &&
    api1.responseTime !== -1 &&
    api2.responseTime !== -1
  ) {
    score += 5;
  }

  return score;
};

// Get similar APIs
const getSimilarApis = (apis, targetApi, limit = 5) => {
  return apis
    .filter((api) => api.name !== targetApi.name) // Exclude the API itself
    .map((api) => ({
      ...api,
      similarityScore: calculateSimilarity(targetApi, api),
    }))
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, limit)
    .map(({ similarityScore, ...api }) => api);
};

// Get best APIs by different criteria
const getBestApis = (apis, criteria = "fastest", limit = 10) => {
  let sorted = [];

  switch (criteria) {
    case "fastest":
      sorted = apis
        .filter((api) => api.responseTime !== -1) // Only alive APIs
        .sort((a, b) => a.responseTime - b.responseTime)
        .slice(0, limit);
      break;

    case "most-reliable":
      sorted = apis
        .sort((a, b) => {
          // APIs with status code 200 are most reliable
          const aScore = a.isAlive ? (a.statusCode === 200 ? 2 : 1) : 0;
          const bScore = b.isAlive ? (b.statusCode === 200 ? 2 : 1) : 0;
          return bScore - aScore;
        })
        .slice(0, limit);
      break;

    case "free":
      sorted = apis
        .filter((api) => (api.pricing || "").toLowerCase().includes("free"))
        .sort((a, b) => a.responseTime - b.responseTime)
        .slice(0, limit);
      break;

    case "no-auth":
      sorted = apis
        .filter((api) => (api.auth || "").toLowerCase() === "none")
        .sort((a, b) => a.responseTime - b.responseTime)
        .slice(0, limit);
      break;

    case "cors-enabled":
      sorted = apis
        .filter((api) => (api.cors || "").toLowerCase() === "yes")
        .sort((a, b) => a.responseTime - b.responseTime)
        .slice(0, limit);
      break;

    case "https-only":
      sorted = apis
        .filter((api) => api.https === true || api.https === "true")
        .sort((a, b) => a.responseTime - b.responseTime)
        .slice(0, limit);
      break;

    default:
      sorted = apis.slice(0, limit);
  }

  return sorted;
};

// Get APIs by use case
const getByUseCase = (apis, useCase) => {
  const useCaseLower = useCase.toLowerCase();

  let recommendations = [];

  // Match by keywords in description and category
  if (useCaseLower.includes("weather") || useCaseLower.includes("climate")) {
    recommendations = apis.filter((api) =>
      (api.category + " " + api.description)
        .toLowerCase()
        .match(/weather|climate|forecast/)
    );
  } else if (
    useCaseLower.includes("social") ||
    useCaseLower.includes("twitter")
  ) {
    recommendations = apis.filter((api) =>
      (api.category + " " + api.name + " " + api.description)
        .toLowerCase()
        .match(/social|twitter|facebook|instagram|linkedin/)
    );
  } else if (
    useCaseLower.includes("payment") ||
    useCaseLower.includes("stripe")
  ) {
    recommendations = apis.filter((api) =>
      (api.category + " " + api.name + " " + api.description)
        .toLowerCase()
        .match(/payment|stripe|paypal|square/)
    );
  } else if (
    useCaseLower.includes("map") ||
    useCaseLower.includes("location")
  ) {
    recommendations = apis.filter((api) =>
      (api.category + " " + api.name + " " + api.description)
        .toLowerCase()
        .match(/map|location|geo|coordinate/)
    );
  } else if (useCaseLower.includes("mail") || useCaseLower.includes("email")) {
    recommendations = apis.filter((api) =>
      (api.category + " " + api.name + " " + api.description)
        .toLowerCase()
        .match(/mail|email|smtp|send/)
    );
  } else if (useCaseLower.includes("sms") || useCaseLower.includes("text")) {
    recommendations = apis.filter((api) =>
      (api.category + " " + api.name + " " + api.description)
        .toLowerCase()
        .match(/sms|text|messaging/)
    );
  } else if (
    useCaseLower.includes("storage") ||
    useCaseLower.includes("cloud")
  ) {
    recommendations = apis.filter((api) =>
      (api.category + " " + api.name + " " + api.description)
        .toLowerCase()
        .match(/storage|cloud|s3|bucket/)
    );
  } else if (
    useCaseLower.includes("search") ||
    useCaseLower.includes("database")
  ) {
    recommendations = apis.filter((api) =>
      (api.category + " " + api.name + " " + api.description)
        .toLowerCase()
        .match(/search|elasticsearch|database|query/)
    );
  } else {
    // Fallback: search by keywords
    recommendations = apis.filter(
      (api) =>
        (api.name || "").toLowerCase().includes(useCaseLower) ||
        (api.description || "").toLowerCase().includes(useCaseLower) ||
        (api.category || "").toLowerCase().includes(useCaseLower)
    );
  }

  // Sort by response time to show fastest first
  return recommendations
    .sort((a, b) => {
      // Prioritize alive APIs
      if (a.isAlive !== b.isAlive) return a.isAlive ? -1 : 1;
      // Then by response time
      return a.responseTime - b.responseTime;
    })
    .slice(0, 10);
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
  const authError = authenticate(req, "recommend");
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

    if (!allApis.length) {
      return res.status(404).json({
        error: "No API data found",
        message: "Please run the scraper first to generate API data",
      });
    }

    const type = req.query.type || "best"; // best, similar, usecase
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);

    let recommendations = [];
    let description = "";

    if (type === "best") {
      // Get best APIs by criteria
      const criteria = req.query.criteria || "fastest";
      recommendations = getBestApis(allApis, criteria, limit);

      const criteriaNames = {
        fastest: "Fastest responding APIs",
        "most-reliable": "Most reliable APIs",
        free: "Free APIs",
        "no-auth": "APIs requiring no authentication",
        "cors-enabled": "CORS-enabled APIs",
        "https-only": "HTTPS-only APIs",
      };

      description = criteriaNames[criteria] || "Best APIs";
    } else if (type === "similar") {
      // Get APIs similar to a given API
      const apiName = req.query.apiName;

      if (!apiName) {
        return res.status(400).json({
          error: "Missing parameter",
          message: "Please provide 'apiName' query parameter for similar APIs",
        });
      }

      const targetApi = allApis.find(
        (api) => api.name.toLowerCase() === apiName.toLowerCase()
      );

      if (!targetApi) {
        return res.status(404).json({
          error: "API not found",
          message: `Could not find API named "${apiName}"`,
        });
      }

      recommendations = getSimilarApis(allApis, targetApi, limit);
      description = `APIs similar to ${targetApi.name}`;
    } else if (type === "usecase") {
      // Get APIs for a specific use case
      const useCase = req.query.useCase;

      if (!useCase) {
        return res.status(400).json({
          error: "Missing parameter",
          message: "Please provide 'useCase' query parameter",
        });
      }

      recommendations = getByUseCase(allApis, useCase);
      description = `APIs for: ${useCase}`;
    } else {
      return res.status(400).json({
        error: "Invalid type",
        message: "Type must be 'best', 'similar', or 'usecase'",
      });
    }

    res.json({
      success: true,
      type,
      description,
      count: recommendations.length,
      data: recommendations,
    });
  } catch (error) {
    console.error("Recommendations error:", error);
    res.status(500).json({
      error: "Recommendations failed",
      message: error.message,
    });
  }
};
