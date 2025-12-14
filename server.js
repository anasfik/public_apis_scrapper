// Load environment variables from .env file
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const { getRoutes } = require("./api/routes.js");
const { requireApiKey } = require("./api/api-keys");

// Import route handlers
const indexHandler = require("./api/index");
const healthHandler = require("./api/health");
const scrapeHandler = require("./api/scrape");
const apisHandler = require("./api/apis");
const searchHandler = require("./api/search");
const recommendHandler = require("./api/recommend");
const submitHandler = require("./api/submit");
const adminHandler = require("./api/admin");
const adminApisHandler = require("./api/admin-apis");
const deleteAccountHandler = require("./api/delete-account");
const privacyHandler = require("./api/privacy");
const apiKeyManagerHandler = require("./api/api-key-manager");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Dashboard is public - will be protected by API key management in the frontend
// Users must have an admin API key to access it

// Serve static files from the 'public' directory
app.use(express.static("public"));

// Routes
app.get(
  "/",
  (req, res, next) => {
    // Check if client requests JSON
    const acceptHeader = req.get("Accept") || "";
    if (acceptHeader.includes("application/json")) {
      // Return JSON index for API requests
      req.routes = getRoutes(app);
      next();
    } else {
      // Serve landing page for browser requests
      res.sendFile(path.join(__dirname, "public", "landing.html"));
    }
  },
  indexHandler
);
app.get("/health", healthHandler);
app.post("/scrape", scrapeHandler);
app.get("/scrape", scrapeHandler);
app.get("/APIs.json", apisHandler);
app.get("/admin/apis", adminApisHandler);
app.post("/admin/apis", adminApisHandler);
app.put("/admin/apis", adminApisHandler);
app.delete("/admin/apis", adminApisHandler);
app.get("/search", searchHandler);
app.get("/recommend", recommendHandler);
app.post("/submit", submitHandler);
app.get("/submit/stats", submitHandler);
app.get("/admin/submissions", adminHandler);
app.post("/admin/submissions/approve", adminHandler);
app.put("/admin/submissions/reject", adminHandler);
app.delete("/admin/submissions/delete", adminHandler);
app.get("/delete-account", deleteAccountHandler);
app.get("/privacy", privacyHandler);

// API Key Management (protected by API key with admin scope)
app.get("/admin/api-keys", requireApiKey("admin"), apiKeyManagerHandler);
app.post("/admin/api-keys", requireApiKey("admin"), apiKeyManagerHandler);
app.put("/admin/api-keys", requireApiKey("admin"), apiKeyManagerHandler);
app.delete("/admin/api-keys", requireApiKey("admin"), apiKeyManagerHandler);

app.get("/landing-page", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "landing.html"));
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

// Handle preflight requests
app.options("*", cors());

// 404 handler
app.use((req, res) => {
  const routes = getRoutes(app);
  res.status(404).json({
    error: "Not found",
    message: `Endpoint ${req.method} ${req.path} does not exist`,
    availableEndpoints: routes.map(
      (route) => `${route.methods.join(", ").toUpperCase()} ${route.path}`
    ),
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    error: "Internal server error",
    message: err.message,
  });
});

// Start server
app.listen(PORT, () => {
  const routes = getRoutes(app);
  console.log(`Server running on http://localhost:${PORT}`);
  console.log("Available endpoints:");
  routes.forEach((route) => {
    console.log(`  ${route.methods.join(", ").toUpperCase()} ${route.path}`);
  });
});

module.exports = app;
