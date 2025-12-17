const https = require("https");
const http = require("http");

/**
 * Server-side metadata proxy endpoint
 * Fetches favicon and page title from API URLs server-side to bypass CORS
 *
 * Request: GET /metadata?url=https://example.com
 * Response: { favicon: "...", title: "...", status: 200 }
 */

module.exports = async (req, res) => {
  // Enable CORS for dashboard
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const url = req.query.url || req.body?.url;

  if (!url) {
    return res.status(400).json({
      error: "Missing url parameter",
      example: "/metadata?url=https://example.com",
    });
  }

  try {
    const result = await fetchMetadata(url);
    return res.json(result);
  } catch (error) {
    return res.json({
      favicon: null,
      title: null,
      error: error.message,
    });
  }
};

const fetchMetadata = (urlString) => {
  return new Promise((resolve) => {
    let requestCompleted = false;

    try {
      const urlObj = new URL(urlString);
      const protocol = urlObj.protocol === "https:" ? https : http;

      // Set a strict timeout
      const timeout = setTimeout(() => {
        if (!requestCompleted) {
          requestCompleted = true;
          if (req) req.destroy();
          resolve({
            favicon: null,
            title: null,
            error: "Timeout",
          });
        }
      }, 5000);

      const req = protocol.get(
        {
          hostname: urlObj.hostname,
          port: urlObj.port,
          path: urlObj.pathname + urlObj.search,
          method: "GET",
          timeout: 5000,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            Accept: "text/html",
          },
        },
        (res) => {
          if (requestCompleted) return;

          // Handle redirects
          if (
            res.statusCode >= 300 &&
            res.statusCode < 400 &&
            res.headers.location
          ) {
            clearTimeout(timeout);
            req.destroy();
            requestCompleted = true;
            resolve({
              favicon: null,
              title: null,
              error: "Redirect not followed",
            });
            return;
          }

          let data = "";

          res.on("data", (chunk) => {
            if (requestCompleted) return;
            data += chunk.toString();

            // Stop reading after we have enough data for meta tags
            if (data.length > 50000) {
              if (!requestCompleted) {
                clearTimeout(timeout);
                req.destroy();
                requestCompleted = true;
                const result = extractMetadata(data, urlObj);
                resolve(result);
              }
            }
          });

          res.on("end", () => {
            if (!requestCompleted) {
              clearTimeout(timeout);
              requestCompleted = true;
              const result = extractMetadata(data, urlObj);
              resolve(result);
            }
          });

          res.on("error", () => {
            if (!requestCompleted) {
              clearTimeout(timeout);
              requestCompleted = true;
              resolve({
                favicon: null,
                title: null,
                error: "Response error",
              });
            }
          });
        }
      );

      req.on("error", (err) => {
        if (!requestCompleted) {
          clearTimeout(timeout);
          requestCompleted = true;
          resolve({
            favicon: null,
            title: null,
            error: err.message || "Failed to fetch",
          });
        }
      });

      req.on("timeout", () => {
        if (!requestCompleted) {
          clearTimeout(timeout);
          req.destroy();
          requestCompleted = true;
          resolve({
            favicon: null,
            title: null,
            error: "Timeout",
          });
        }
      });

      req.end();
    } catch (error) {
      if (!requestCompleted) {
        requestCompleted = true;
        resolve({
          favicon: null,
          title: null,
          error: error.message,
        });
      }
    }
  });
};

const extractMetadata = (html, urlObj) => {
  const result = {
    favicon: null,
    title: null,
  };

  // Extract title
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch) {
    result.title = titleMatch[1].trim();
  }

  // If no title, try og:title
  if (!result.title) {
    const ogTitleMatch = html.match(
      /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i
    );
    if (ogTitleMatch) {
      result.title = ogTitleMatch[1];
    }
  }

  // Extract favicon
  // Try link rel="icon"
  const iconMatch = html.match(
    /<link[^>]*rel=["']icon["'][^>]*href=["']([^"']+)["']/i
  );
  if (iconMatch) {
    result.favicon = normalizeUrl(iconMatch[1], urlObj);
  }

  // Try link rel="shortcut icon"
  if (!result.favicon) {
    const shortcutMatch = html.match(
      /<link[^>]*rel=["']shortcut\s+icon["'][^>]*href=["']([^"']+)["']/i
    );
    if (shortcutMatch) {
      result.favicon = normalizeUrl(shortcutMatch[1], urlObj);
    }
  }

  // Try apple touch icon
  if (!result.favicon) {
    const appleMatch = html.match(
      /<link[^>]*rel=["']apple-touch-icon["'][^>]*href=["']([^"']+)["']/i
    );
    if (appleMatch) {
      result.favicon = normalizeUrl(appleMatch[1], urlObj);
    }
  }

  // Try favicon.ico
  if (!result.favicon) {
    result.favicon = `${urlObj.protocol}//${urlObj.host}/favicon.ico`;
  }

  return result;
};

const normalizeUrl = (href, baseUrl) => {
  if (!href) return null;

  // Already absolute URL
  if (href.startsWith("http://") || href.startsWith("https://")) {
    return href;
  }

  // Protocol-relative URL
  if (href.startsWith("//")) {
    return `${baseUrl.protocol}${href}`;
  }

  // Relative URL
  if (href.startsWith("/")) {
    return `${baseUrl.protocol}//${baseUrl.host}${href}`;
  }

  // Relative path
  return `${baseUrl.protocol}//${baseUrl.host}/${href}`;
};
