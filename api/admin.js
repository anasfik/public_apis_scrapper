const fs = require("fs");
const path = require("path");
const { validateApiKey, checkScope } = require("./api-keys");

// Authenticate admin using API keys
const authenticateAdmin = (req) => {
  const result = validateApiKey(req);

  if (result.error) {
    return result;
  }

  // Check for admin scope
  if (!checkScope(result.apiKey, "admin")) {
    return {
      error: "Insufficient permissions",
      message: "This API key does not have admin scope",
      status: 403,
    };
  }

  req.apiKey = result.apiKey;
  return null;
};

// Get submissions from folder
const getSubmissionsFromFolder = (folderPath) => {
  if (!fs.existsSync(folderPath)) {
    return [];
  }

  return fs
    .readdirSync(folderPath)
    .filter((file) => file.endsWith(".json"))
    .map((file) => {
      try {
        const content = fs.readFileSync(path.join(folderPath, file), "utf8");
        return JSON.parse(content);
      } catch (e) {
        return null;
      }
    })
    .filter((item) => item !== null);
};

// Move submission to folder
const moveSubmission = (
  submissionId,
  fromFolder,
  toFolder,
  additionalData = {}
) => {
  const fromPath = path.join(fromFolder, `${submissionId}.json`);
  const toPath = path.join(toFolder, `${submissionId}.json`);

  if (!fs.existsSync(fromPath)) {
    return false;
  }

  // Read submission
  const submission = JSON.parse(fs.readFileSync(fromPath, "utf8"));

  // Update submission with additional data
  Object.assign(submission, additionalData, {
    reviewedAt: new Date().toISOString(),
  });

  // Write to new location
  fs.writeFileSync(toPath, JSON.stringify(submission, null, 2));

  // Delete from old location
  fs.unlinkSync(fromPath);

  return true;
};

// Ensure folders exist
const ensureFolders = () => {
  const folders = [
    path.join(process.cwd(), "submissions"),
    path.join(process.cwd(), "submissions", "pending"),
    path.join(process.cwd(), "submissions", "approved"),
    path.join(process.cwd(), "submissions", "rejected"),
  ];

  folders.forEach((folder) => {
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
  });
};

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Check admin authentication
  const authError = authenticateAdmin(req);
  if (authError) {
    return res.status(authError.status).json({
      error: authError.error,
      message: "Admin authentication required",
    });
  }

  try {
    ensureFolders();

    const pendingDir = path.join(process.cwd(), "submissions", "pending");
    const approvedDir = path.join(process.cwd(), "submissions", "approved");
    const rejectedDir = path.join(process.cwd(), "submissions", "rejected");

    // GET: List submissions
    if (req.method === "GET") {
      const status = req.query.status || "pending"; // pending, approved, rejected, all

      let submissions = [];

      if (status === "pending" || status === "all") {
        submissions = submissions.concat(getSubmissionsFromFolder(pendingDir));
      }
      if (status === "approved" || status === "all") {
        submissions = submissions.concat(getSubmissionsFromFolder(approvedDir));
      }
      if (status === "rejected" || status === "all") {
        submissions = submissions.concat(getSubmissionsFromFolder(rejectedDir));
      }

      // Sort by date (newest first)
      submissions.sort(
        (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)
      );

      return res.json({
        success: true,
        status,
        count: submissions.length,
        data: submissions,
      });
    }

    // POST: Approve submission
    if (req.method === "POST") {
      const { submissionId, reviewedBy } = req.body;

      if (!submissionId) {
        return res.status(400).json({
          error: "Missing parameter",
          message: "submissionId is required",
        });
      }

      const success = moveSubmission(submissionId, pendingDir, approvedDir, {
        status: "approved",
        reviewedBy: reviewedBy || "admin",
      });

      if (!success) {
        return res.status(404).json({
          error: "Submission not found",
          message: `No pending submission found with ID: ${submissionId}`,
        });
      }

      return res.json({
        success: true,
        message: "Submission approved",
        submissionId,
      });
    }

    // PUT: Reject submission
    if (req.method === "PUT") {
      const { submissionId, rejectionReason, reviewedBy } = req.body;

      if (!submissionId) {
        return res.status(400).json({
          error: "Missing parameter",
          message: "submissionId is required",
        });
      }

      if (!rejectionReason) {
        return res.status(400).json({
          error: "Missing parameter",
          message: "rejectionReason is required",
        });
      }

      const success = moveSubmission(submissionId, pendingDir, rejectedDir, {
        status: "rejected",
        rejectionReason,
        reviewedBy: reviewedBy || "admin",
      });

      if (!success) {
        return res.status(404).json({
          error: "Submission not found",
          message: `No pending submission found with ID: ${submissionId}`,
        });
      }

      return res.json({
        success: true,
        message: "Submission rejected",
        submissionId,
        rejectionReason,
      });
    }

    // DELETE: Delete submission permanently
    if (req.method === "DELETE") {
      const { submissionId } = req.body;

      if (!submissionId) {
        return res.status(400).json({
          error: "Missing parameter",
          message: "submissionId is required",
        });
      }

      let deleted = false;

      // Try to delete from all folders
      [pendingDir, approvedDir, rejectedDir].forEach((folder) => {
        const filePath = path.join(folder, `${submissionId}.json`);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          deleted = true;
        }
      });

      if (!deleted) {
        return res.status(404).json({
          error: "Submission not found",
          message: `No submission found with ID: ${submissionId}`,
        });
      }

      return res.json({
        success: true,
        message: "Submission deleted",
        submissionId,
      });
    }

    res.status(405).json({
      error: "Method not allowed",
      message: `${req.method} is not allowed on this endpoint`,
    });
  } catch (error) {
    console.error("Admin error:", error);
    res.status(500).json({
      success: false,
      error: "Admin operation failed",
      message: error.message,
    });
  }
};
