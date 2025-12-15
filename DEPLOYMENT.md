# Public APIs Scrapper - Render Deployment

## Deployment Steps

### 1. Create a Render Account

Sign up at [render.com](https://render.com) if you haven't already.

### 2. Deploy from GitHub

#### Option A: Using Render Dashboard (Recommended)

1. Click "New +" and select "Web Service"
2. Connect your GitHub repository
3. Configure the service:
   - **Name:** `public-apis-scrapper`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free or paid plan
4. Add environment variable:
   - `AUTH_TOKEN`: Your secret token for API authentication
5. Click "Create Web Service"

#### Option B: Using render.yaml (Infrastructure as Code)

1. Push the `render.yaml` file to your repository
2. In Render Dashboard, select "New +" → "Blueprint"
3. Connect your repository
4. Render will automatically detect and use the `render.yaml` configuration
5. Add the `AUTH_TOKEN` environment variable in the Render dashboard

### 3. Configure Environment Variables

In your Render service settings, add:

- `AUTH_TOKEN`: Your secret token for API authentication

## API Endpoints

Once deployed, your API will be available at `https://your-service-name.onrender.com`:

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

### Dart Runtime Support

Unlike serverless platforms, Render provides a persistent runtime environment where you can install and run Dart. The `/scrape` endpoint should work properly on Render.

To install Dart on Render, you can add a build script in your `package.json`:

```json
{
  "scripts": {
    "render-build": "apt-get update && apt-get install -y dart"
  }
}
```

### Automatic Deployments

Render automatically deploys your service when you push to your connected GitHub branch.

### Free Tier Limitations

- Services on the free tier spin down after 15 minutes of inactivity
- First request after spin down may take 30+ seconds
- Consider upgrading to a paid plan for production use

## Local Testing

```bash
# Install dependencies
npm install

# Run locally
npm start

# Server will be available at http://localhost:3000
```

## Environment Variables Required

- `AUTH_TOKEN`: Secret token for API authentication
- `PORT`: Automatically set by Render (defaults to 10000)

## Usage Examples

```bash
# Get APIs
curl -H "Authorization: Bearer YOUR_TOKEN" https://your-service-name.onrender.com/APIs.json

# Or with query parameter
curl "https://your-service-name.onrender.com/APIs.json?token=YOUR_TOKEN"

# Trigger scraping
curl -X POST -H "Authorization: Bearer YOUR_TOKEN" https://your-service-name.onrender.com/scrape
```

## Monitoring and Logs

- View real-time logs in the Render Dashboard
- Monitor service health at `/health` endpoint
- Set up alerts for service downtime in Render settings
