const fs = require("fs");
const path = require("path");

/**
 * GET /categories
 * Returns array of categories from the latest exported categories.json file
 * Each category is counted from the categorized.json file
 *
 * Response:
 * {
 *   success: boolean,
 *   data: [
 *     { name: "AI", count: 42 },
 *     { name: "Animals", count: 15 },
 *     ...
 *   ]
 * }
 */
module.exports = (req, res) => {
  if (req.method !== "GET") {
    return res
      .status(405)
      .json({ error: "Method not allowed", success: false });
  }

  try {
    const exportDir = path.join(__dirname, "..", "export");

    // Find the latest timestamped directory
    let latestDir = null;
    let latestTime = 0;

    if (fs.existsSync(exportDir)) {
      const entries = fs.readdirSync(exportDir);
      for (const entry of entries) {
        // Match timestamp format: 2025-12-15T08-42-40.339Z
        const match = entry.match(
          /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.\d{3}Z$/
        );
        if (match) {
          // Parse timestamp: 2025-12-15T08-42-40.339Z -> 2025-12-15T08:42:40.339Z
          const dateStr = entry.replace(/T(\d{2})-(\d{2})-(\d{2})/, "T$1:$2:$3");
          const time = new Date(dateStr).getTime();
          if (time > latestTime) {
            latestTime = time;
            latestDir = entry;
          }
        }
      }
    }

    if (!latestDir) {
      return res.status(404).json({
        success: false,
        error: "No exported categories found",
        data: [],
      });
    }

    // Read categories.json from latest directory
    const categoriesPath = path.join(exportDir, latestDir, "categories.json");
    const categorizedPath = path.join(exportDir, latestDir, "categorized.json");

    if (!fs.existsSync(categoriesPath) || !fs.existsSync(categorizedPath)) {
      return res.status(404).json({
        success: false,
        error: "Categories or categorized data not found",
        data: [],
      });
    }

    // Read categories list
    const categoriesData = JSON.parse(fs.readFileSync(categoriesPath, "utf8"));
    const categorizedData = JSON.parse(
      fs.readFileSync(categorizedPath, "utf8")
    );

    // Count APIs in each category
    const categoryCount = {};

    if (Array.isArray(categorizedData)) {
      categorizedData.forEach((categoryGroup) => {
        if (categoryGroup.title && Array.isArray(categoryGroup.apis)) {
          categoryCount[categoryGroup.title] = categoryGroup.apis.length;
        }
      });
    }

    // Build response with categories from the list and their counts
    const result = categoriesData
      .map((name) => ({
        name,
        count: categoryCount[name] || 0,
      }))
      .sort((a, b) => b.count - a.count);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    console.error("Error loading categories:", err);
    res.status(500).json({
      success: false,
      error: "Failed to load categories",
      data: [],
    });
  }
};
