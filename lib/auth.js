// Load environment variables
if (!process.env.AUTH_TOKEN) {
  require("dotenv").config();
}

// Import API key validation
const { validateApiKey, checkScope } = require("./api-keys");

/**
 * Authenticate request using API keys
 * Accepts token in:
 * 1. Authorization header (Bearer token)
 * 2. Authorization header (Basic with password)
 * 3. Query parameter (?token= or ?key=)
 */
const authenticate = (req, requiredScope = null) => {
  // Use API key system
  const result = validateApiKey(req);

  if (result.error) {
    return result;
  }

  // Check scope if required
  if (requiredScope && !checkScope(result.apiKey, requiredScope)) {
    return {
      error: "Insufficient permissions",
      message: `This API key does not have ${requiredScope} scope`,
      status: 403,
    };
  }

  // Attach the API key to the request for later use
  req.apiKey = result.apiKey;

  return null; // Authentication successful
};

module.exports = {
  authenticate,
};
