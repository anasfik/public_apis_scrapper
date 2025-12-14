# Public APIs Scrapper - Vercel Deployment

## Deployment Steps

### 1. Install Vercel CLI (if not already installed)
```bash
npm install -g vercel
```

### 2. Set Environment Variables
In your Vercel project settings or via CLI:
```bash
vercel env add AUTH_TOKEN
```
Enter your secret token when prompted.

### 3. Deploy to Vercel
```bash
vercel
```

For production deployment:
```bash
vercel --prod
```

## API Endpoints

Once deployed, your API will be available at `https://your-project.vercel.app`:

### GET /
Server information and available endpoints

### GET /health
Health check (no authentication required)

### GET /APIs.json
Get the list of public APIs
- **Authentication:** Required
- **Headers:** `Authorization: Bearer <token>` OR
- **Query:** `?token=<token>`

### POST /scrape
Trigger API scraping to generate new data
- **Authentication:** Required
- **Method:** POST
- **Headers:** `Authorization: Bearer <token>` OR
- **Query:** `?token=<token>`

## Important Notes

⚠️ **Dart Runtime Limitation**: Vercel serverless functions don't include Dart runtime by default. The `/scrape` endpoint is provided but may not work in Vercel's environment. 

### Workarounds:

1. **Run scraper locally and commit exports:**
   ```bash
   dart run lib/main.dart
   git add export/
   git commit -m "Update API data"
   git push
   vercel --prod
   ```

2. **Use GitHub Actions to run scraper:**
   - Set up a GitHub Action to run the Dart scraper on schedule
   - Commit the generated JSON to the repository
   - Vercel will auto-deploy on push

3. **Use a different service for scraping:**
   - Deploy scraper to a service that supports Dart (Cloud Run, Railway, etc.)
   - Keep Vercel deployment for serving the JSON API

## Local Testing

```bash
# Install dependencies
npm install

# Test locally with Vercel CLI
vercel dev
```

## Environment Variables Required

- `AUTH_TOKEN`: Secret token for API authentication

## Usage Examples

```bash
# Get APIs
curl -H "Authorization: Bearer YOUR_TOKEN" https://your-project.vercel.app/APIs.json

# Or with query parameter
curl "https://your-project.vercel.app/APIs.json?token=YOUR_TOKEN"

# Trigger scraping (may not work in Vercel)
curl -X POST -H "Authorization: Bearer YOUR_TOKEN" https://your-project.vercel.app/scrape
```
