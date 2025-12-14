// Main router for all API endpoints
const healthHandler = require("./health");
const scrapeHandler = require("./scrape");
const apisHandler = require("./apis");
const searchHandler = require("./search");
const recommendHandler = require("./recommend");
const submitHandler = require("./submit");
const adminHandler = require("./admin-handler");
const deleteAccountHandler = require("./delete-account");
const privacyHandler = require("./privacy");
const indexHandler = require("./index");

module.exports = async (req, res) => {
  const pathname = req.url.split("?")[0];

  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Route to appropriate handler
  if (pathname === "/health") return healthHandler(req, res);
  if (pathname === "/scrape") return scrapeHandler(req, res);
  if (pathname === "/APIs.json") return apisHandler(req, res);
  if (pathname === "/search") return searchHandler(req, res);
  if (pathname === "/recommend") return recommendHandler(req, res);
  if (pathname === "/submit" || pathname === "/submit/stats") return submitHandler(req, res);
  if (pathname === "/delete-account") return deleteAccountHandler(req, res);
  if (pathname === "/privacy") return privacyHandler(req, res);
  if (pathname.startsWith("/admin")) return adminHandler(req, res);
  if (pathname === "/") return indexHandler(req, res);

  // 404
  return res.status(404).json({
    error: "Not found",
    message: `Endpoint ${req.method} ${pathname} does not exist`,
  });
};
