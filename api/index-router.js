// Main router for all API endpoints
const fs = require("fs");
const path = require("path");
const healthHandler = require("./health");
const scrapeHandler = require("./scrape");
const apisHandler = require("./apis");
const searchHandler = require("./search");
const submitHandler = require("./submit");
const adminHandler = require("./admin-handler");
const deleteAccountHandler = require("./delete-account");
const privacyHandler = require("./privacy");
const indexHandler = require("./index");
const metadataHandler = require("./metadata");
const categoriesHandler = require("./categories");

module.exports = async (req, res) => {
  const pathname = req.url.split("?")[0];
  const acceptHeader = (req.headers.accept || "").toLowerCase();

  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Root path - serve landing page or API index
  if (pathname === "/") {
    if (acceptHeader.includes("application/json")) {
      return indexHandler(req, res);
    } else {
      // Serve landing page
      const landingPath = path.join(__dirname, "..", "public", "landing.html");
      if (fs.existsSync(landingPath)) {
        res.setHeader("Content-Type", "text/html");
        return res.end(fs.readFileSync(landingPath));
      }
    }
  }

  // Serve other static files from public directory
  const staticPaths = [
    "/dashboard",
    "/dashboard.html",
    "/landing.css",
    "/landing.js",
    "/dashboard.css",
    "/dashboard.js",
  ];
  if (staticPaths.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    let fileName = pathname;
    if (pathname === "/dashboard") {
      fileName = "/dashboard.html";
    }
    const filePath = path.join(__dirname, "..", "public", fileName);
    try {
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath);
        const mimeTypes = {
          ".html": "text/html",
          ".css": "text/css",
          ".js": "application/javascript",
          ".json": "application/json",
        };
        res.setHeader(
          "Content-Type",
          mimeTypes[ext] || "application/octet-stream"
        );
        return res.end(fs.readFileSync(filePath));
      }
    } catch (err) {
      // Fall through to 404
    }
  }

  // Route to appropriate handler
  if (pathname === "/health") return healthHandler(req, res);
  if (pathname === "/metadata") return metadataHandler(req, res);
  if (pathname === "/categories") return categoriesHandler(req, res);
  if (pathname === "/scrape") return scrapeHandler(req, res);
  if (pathname === "/APIs.json") return apisHandler(req, res);
  if (pathname === "/search") return searchHandler(req, res);
  if (pathname === "/submit" || pathname === "/submit/stats")
    return submitHandler(req, res);
  if (pathname === "/delete-account") return deleteAccountHandler(req, res);
  if (pathname === "/privacy") return privacyHandler(req, res);
  if (pathname.startsWith("/admin")) return adminHandler(req, res);

  // 404
  return res.status(404).json({
    error: "Not found",
    message: `Endpoint ${req.method} ${pathname} does not exist`,
  });
};
