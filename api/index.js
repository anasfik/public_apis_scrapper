module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const endpointDescriptions = {
    "GET /": "Server info and available endpoints",
    "GET /health": "Health check endpoint",
    "GET /APIs.json": "Get the list of public APIs (requires authentication)",
    "GET /search": "Search and filter APIs (requires authentication)",
    "GET /recommend": "Get API recommendations (requires authentication)",
    "POST /submit": "Submit a new API (requires authentication)",
    "GET /submit/stats": "Get submission statistics (no auth required)",
    "POST /scrape": "Trigger API scraping (requires authentication)",
    "GET /scrape": "Trigger API scraping (requires authentication)",
    "GET /admin/submissions": "List all submissions (requires admin token)",
    "POST /admin/submissions/approve":
      "Approve a submission (requires admin token)",
    "PUT /admin/submissions/reject":
      "Reject a submission (requires admin token)",
    "DELETE /admin/submissions/delete":
      "Delete a submission (requires admin token)",
  };

  const endpoints = {};
  if (req.routes) {
    req.routes.forEach((route) => {
      const key = `${route.methods.join(", ").toUpperCase()} ${route.path}`;
      endpoints[key] = endpointDescriptions[key] || "";
    });
  }

  res.json({
    message: "Public APIs Server",
    version: "1.0.0",
    endpoints: endpoints,
    authentication: {
      userToken: {
        method: "Bearer token or query parameter",
        bearer: "Authorization: Bearer <token>",
        queryParam: "?token=<token>",
        envVar: "AUTH_TOKEN",
      },
      adminToken: {
        method: "Bearer token or query parameter",
        bearer: "Authorization: Bearer <admin-token>",
        queryParam: "?token=<admin-token>",
        envVar: "ADMIN_TOKEN",
      },
    },
    examples: {
      search: {
        "Search by keyword": "/search?q=weather&token=<token>",
        "Filter by pricing": "/search?pricing=free&token=<token>",
        "Filter by CORS": "/search?cors=yes&token=<token>",
        "Multiple filters":
          "/search?pricing=free&cors=yes&alive=true&token=<token>",
        "With pagination": "/search?q=api&page=1&limit=20&token=<token>",
        "Sort results":
          "/search?sortBy=responseTime&sortOrder=asc&token=<token>",
      },
      recommend: {
        "Fastest APIs": "/recommend?type=best&criteria=fastest&token=<token>",
        "Most reliable":
          "/recommend?type=best&criteria=most-reliable&token=<token>",
        "Free APIs": "/recommend?type=best&criteria=free&token=<token>",
        "Similar to API":
          "/recommend?type=similar&apiName=GitHub&token=<token>",
        "By use case": "/recommend?type=usecase&useCase=weather&token=<token>",
      },
      submit: {
        "Get submission stats": "/submit/stats",
        "Submit new API": "POST /submit with JSON body and token",
      },
      admin: {
        "List pending submissions":
          "/admin/submissions?status=pending&token=<admin-token>",
        "List all submissions":
          "/admin/submissions?status=all&token=<admin-token>",
        "Approve submission":
          "POST /admin/submissions/approve with submissionId",
        "Reject submission":
          "PUT /admin/submissions/reject with submissionId and rejectionReason",
      },
    },
  });
};
