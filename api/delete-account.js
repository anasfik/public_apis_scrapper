const fs = require("fs");
const path = require("path");

// Load and cache the markdown file
let cachedMarkdown = null;

const loadDeleteAccountMarkdown = () => {
  if (cachedMarkdown) return cachedMarkdown;

  const mdPath = path.join(__dirname, "..", "DELETE_ACCOUNT.md");

  // Try local path first (for development)
  if (fs.existsSync(mdPath)) {
    cachedMarkdown = fs.readFileSync(mdPath, "utf8");
    return cachedMarkdown;
  }

  // Fallback if file not found
  cachedMarkdown = `
# Delete Account and Data Request

## How to Request Deletion

To request deletion of your account and associated data, please contact us at:

**Email:** privacy@example.com  
**Subject:** "Delete My Account and Data"

We will process your request within 14 business days.

## Data We Collect

- Analytics data (automatically deleted after 90 days)
- API submission records (kept for moderation)
- Device information (deleted when app is uninstalled)

## Learn More

Please refer to our [Privacy Policy](#) for complete details.
  `;

  return cachedMarkdown;
};

// Simple markdown to HTML converter (no external dependencies)
const markdownToHtml = (markdown) => {
  let html = markdown;

  // Headers: # h1, ## h2, ### h3, etc.
  html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
  html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>");
  html = html.replace(/^# (.+)$/gm, "<h1>$1</h1>");

  // Bold: **text**
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

  // Italic: *text*
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");

  // Code inline: `text`
  html = html.replace(/`(.+?)`/g, "<code>$1</code>");

  // Links: [text](url)
  html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');

  // Horizontal rule: ---
  html = html.replace(/^---$/gm, "<hr>");

  // Tables (simple approach)
  const tableRegex = /^\|(.+)\|$/gm;
  html = html.replace(tableRegex, (match) => {
    const rows = match.split("\n").filter((line) => line.trim());
    const tableRows = rows.map((row) => {
      const cells = row.split("|").filter((cell) => cell.trim());
      return (
        "<tr>" +
        cells.map((cell) => `<td>${cell.trim()}</td>`).join("") +
        "</tr>"
      );
    });
    return "<table>" + tableRows.join("") + "</table>";
  });

  // Unordered lists: - item
  html = html.replace(/^\s*- (.+)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>");

  // Ordered lists: 1. item
  html = html.replace(/^\s*\d+\. (.+)$/gm, "<li>$1</li>");

  // Paragraphs: double newline creates p tags
  html = html
    .split("\n\n")
    .map((para) => {
      if (
        para.match(/^<[h|u|o|t|l]/) ||
        para.match(/^<\/[h|u|o|t|l]/) ||
        para.match(/^\|/) ||
        para.trim() === ""
      ) {
        return para;
      }
      return `<p>${para.trim()}</p>`;
    })
    .join("\n");

  // Line breaks
  html = html.replace(/\n/g, "<br>");

  return html;
};

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "GET") {
    try {
      const markdown = loadDeleteAccountMarkdown();

      // Check if requesting JSON or HTML
      const acceptHeader = req.headers.accept || "";

      if (acceptHeader.includes("application/json")) {
        // Return as JSON
        return res.json({
          success: true,
          content: markdown,
          contentType: "markdown",
          lastUpdated: new Date().toISOString(),
        });
      }

      // Default: return as HTML
      let html;

      try {
        html = markdownToHtml(markdown);
      } catch (e) {
        console.error("Markdown conversion error:", e);
        // Fallback to escaped text
        html = `<pre>${markdown
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")}</pre>`;
      }

      const fullHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Delete Account and Data Request - Public APIs Scraper</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      line-height: 1.6;
      color: #333;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }

    .container {
      max-width: 900px;
      margin: 0 auto;
      background: white;
      padding: 40px;
      border-radius: 12px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }

    h1 {
      color: #667eea;
      margin-bottom: 30px;
      border-bottom: 3px solid #667eea;
      padding-bottom: 10px;
    }

    h2 {
      color: #764ba2;
      margin-top: 30px;
      margin-bottom: 15px;
      border-left: 4px solid #667eea;
      padding-left: 15px;
    }

    h3 {
      color: #555;
      margin-top: 20px;
      margin-bottom: 10px;
    }

    p {
      margin-bottom: 15px;
      line-height: 1.8;
    }

    ul, ol {
      margin-left: 20px;
      margin-bottom: 15px;
    }

    li {
      margin-bottom: 8px;
    }

    a {
      color: #667eea;
      text-decoration: none;
      border-bottom: 1px solid #667eea;
    }

    a:hover {
      color: #764ba2;
      border-bottom-color: #764ba2;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
      overflow-x: auto;
      display: block;
    }

    th {
      background: #667eea;
      color: white;
      padding: 12px;
      text-align: left;
      font-weight: 600;
    }

    td {
      padding: 12px;
      border-bottom: 1px solid #ddd;
    }

    tr:nth-child(even) {
      background: #f8f9fa;
    }

    tr:hover {
      background: #f0f0f0;
    }

    strong {
      color: #764ba2;
    }

    code {
      background: #f0f0f0;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: 'Courier New', monospace;
      font-size: 0.95em;
    }

    blockquote {
      border-left: 4px solid #667eea;
      padding-left: 15px;
      margin-left: 0;
      margin-bottom: 15px;
      color: #666;
      font-style: italic;
    }

    .note {
      background: #fffbea;
      border-left: 4px solid #ffb800;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }

    .note strong {
      color: #ffb800;
    }

    hr {
      border: none;
      border-top: 2px solid #e0e0e0;
      margin: 30px 0;
    }

    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      font-size: 0.9em;
      color: #666;
      text-align: center;
    }

    @media (max-width: 768px) {
      .container {
        padding: 20px;
      }

      h1 {
        font-size: 1.5em;
      }

      h2 {
        font-size: 1.2em;
      }

      table {
        font-size: 0.9em;
      }

      th, td {
        padding: 8px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    ${html}
    <div class="footer">
      <p>Last updated: ${new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })}</p>
      <p><strong>Note:</strong> This page is automatically generated from DELETE_ACCOUNT.md. To update content, edit that file and redeploy.</p>
    </div>
  </div>
</body>
</html>
      `;

      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.status(200).send(fullHtml);
    } catch (error) {
      console.error("Delete account page error:", error);
      res.status(500).json({
        error: "Failed to load delete account page",
        message: error.message,
      });
    }
  } else {
    res.status(405).json({
      error: "Method not allowed",
      message: "Only GET requests are supported",
    });
  }
};
