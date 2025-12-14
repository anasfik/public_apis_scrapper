const fs = require("fs");
const path = require("path");
const { authenticate } = require("../lib/auth");

// Validate API submission data
const validateApiSubmission = (data) => {
  const errors = [];

  // Required fields
  if (!data.name || typeof data.name !== "string" || !data.name.trim()) {
    errors.push("API name is required and must be a non-empty string");
  }

  if (!data.link || typeof data.link !== "string" || !data.link.trim()) {
    errors.push("API link is required and must be a valid URL");
  }

  // Validate URL format
  if (data.link) {
    try {
      new URL(data.link);
    } catch (e) {
      errors.push("API link must be a valid URL");
    }
  }

  if (
    !data.category ||
    typeof data.category !== "string" ||
    !data.category.trim()
  ) {
    errors.push("Category is required");
  }

  if (
    !data.description ||
    typeof data.description !== "string" ||
    data.description.trim().length < 10
  ) {
    errors.push(
      "Description is required and must be at least 10 characters long"
    );
  }

  // Optional but validate if provided
  if (data.auth && typeof data.auth !== "string") {
    errors.push("Auth must be a string");
  }

  if (data.https !== undefined && typeof data.https !== "boolean") {
    errors.push("HTTPS must be a boolean");
  }

  if (data.cors && typeof data.cors !== "string") {
    errors.push("CORS must be a string");
  }

  if (data.pricing && typeof data.pricing !== "string") {
    errors.push("Pricing must be a string");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

// Resolve a writable submissions base directory (Vercel's /var/task is read-only)
const getSubmissionBaseDir = () => {
  const baseDir =
    process.env.SUBMISSIONS_DIR || path.join("/tmp", "submissions");
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }
  return baseDir;
};

// Create submission folder if it doesn't exist
const ensureSubmissionFolder = () => {
  const submissionDir = getSubmissionBaseDir();
  if (!fs.existsSync(submissionDir)) {
    fs.mkdirSync(submissionDir, { recursive: true });
  }
  return submissionDir;
};

// Create pending APIs folder
const ensurePendingFolder = () => {
  const pendingDir = path.join(getSubmissionBaseDir(), "pending");
  if (!fs.existsSync(pendingDir)) {
    fs.mkdirSync(pendingDir, { recursive: true });
  }
  return pendingDir;
};

// Create approved APIs folder
const ensureApprovedFolder = () => {
  const approvedDir = path.join(getSubmissionBaseDir(), "approved");
  if (!fs.existsSync(approvedDir)) {
    fs.mkdirSync(approvedDir, { recursive: true });
  }
  return approvedDir;
};

// Create rejected APIs folder
const ensureRejectedFolder = () => {
  const rejectedDir = path.join(getSubmissionBaseDir(), "rejected");
  if (!fs.existsSync(rejectedDir)) {
    fs.mkdirSync(rejectedDir, { recursive: true });
  }
  return rejectedDir;
};

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Allow GET to retrieve submission stats (no auth required for stats)
  if (req.method === "GET") {
    try {
      const pendingDir = ensurePendingFolder();
      const approvedDir = ensureApprovedFolder();
      const rejectedDir = ensureRejectedFolder();

      let pendingCount = 0;
      let approvedCount = 0;
      let rejectedCount = 0;

      if (fs.existsSync(pendingDir)) {
        pendingCount = fs.readdirSync(pendingDir).length;
      }
      if (fs.existsSync(approvedDir)) {
        approvedCount = fs.readdirSync(approvedDir).length;
      }
      if (fs.existsSync(rejectedDir)) {
        rejectedCount = fs.readdirSync(rejectedDir).length;
      }

      return res.json({
        success: true,
        stats: {
          pending: pendingCount,
          approved: approvedCount,
          rejected: rejectedCount,
          total: pendingCount + approvedCount + rejectedCount,
        },
      });
    } catch (error) {
      return res.status(500).json({
        error: "Failed to get stats",
        message: error.message,
      });
    }
  }

  // POST requires authentication
  if (req.method === "POST") {
    // Check authentication using API keys
    const authError = authenticate(req, "submit");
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
      const {
        name,
        link,
        description,
        category,
        auth,
        https,
        cors,
        pricing,
        documentation,
        rateLimit,
        submitterEmail,
        submitterName,
        notes,
      } = req.body;

      // Validate submission
      const validation = validateApiSubmission({
        name,
        link,
        description,
        category,
        auth,
        https,
        cors,
        pricing,
      });

      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          errors: validation.errors,
        });
      }

      // Create submission object
      const submission = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        submittedAt: new Date().toISOString(),
        submitterEmail: submitterEmail || "anonymous",
        submitterName: submitterName || "Anonymous",
        api: {
          name: name.trim(),
          link: link.trim(),
          description: description.trim(),
          category: category.trim(),
          auth: auth ? auth.trim() : "Unknown",
          https: https || false,
          cors: cors ? cors.trim() : "Unknown",
          pricing: pricing ? pricing.trim() : "Unknown",
          documentation: documentation ? documentation.trim() : "",
          rateLimit: rateLimit ? rateLimit.trim() : "Unknown",
        },
        notes: notes ? notes.trim() : "",
        status: "pending",
        reviewedAt: null,
        reviewedBy: null,
        rejectionReason: null,
      };

      // Ensure pending folder exists
      const pendingDir = ensurePendingFolder();

      // Save submission
      const submissionFileName = `${submission.id}.json`;
      const submissionPath = path.join(pendingDir, submissionFileName);

      fs.writeFileSync(submissionPath, JSON.stringify(submission, null, 2));

      res.status(201).json({
        success: true,
        message: "API submission received successfully",
        submissionId: submission.id,
        submission,
      });
    } catch (error) {
      console.error("Submission error:", error);
      res.status(500).json({
        success: false,
        error: "Submission failed",
        message: error.message,
      });
    }
  }
};
