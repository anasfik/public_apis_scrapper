# Quick Render Deployment Guide

## Prerequisites

- A GitHub account with your repository pushed
- A Render account (sign up at https://render.com)

## Step-by-Step Deployment

### Method 1: Using render.yaml (Recommended)

1. **Push your code to GitHub**

   ```bash
   git add .
   git commit -m "Migrate to Render"
   git push origin main
   ```

2. **Create a new Blueprint in Render**

   - Go to https://dashboard.render.com
   - Click "New +" → "Blueprint"
   - Connect your GitHub account if not already connected
   - Select your repository: `public-apis-scrapper`
   - Render will automatically detect the `render.yaml` file

3. **Configure Environment Variables**

   - In the Blueprint setup, you'll see the service configuration
   - Add the `AUTH_TOKEN` environment variable:
     - Key: `AUTH_TOKEN`
     - Value: Your secret authentication token
   - Click "Apply"

4. **Deploy**
   - Render will start building and deploying your service
   - First deployment takes 2-5 minutes
   - You'll get a URL like: `https://public-apis-scrapper.onrender.com`

### Method 2: Manual Web Service Creation

1. **Create a new Web Service**

   - Go to https://dashboard.render.com
   - Click "New +" → "Web Service"
   - Connect your GitHub repository

2. **Configure the service**

   - **Name:** `public-apis-scrapper` (or your preferred name)
   - **Environment:** `Node`
   - **Region:** Choose closest to your users
   - **Branch:** `main`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free (or select a paid plan)

3. **Add Environment Variables**

   - Click "Advanced" or scroll to "Environment Variables"
   - Add: `AUTH_TOKEN` = your-secret-token

4. **Create Web Service**
   - Click "Create Web Service"
   - Wait for deployment to complete

## After Deployment

### 1. Test Your Service

```bash
# Replace YOUR_SERVICE_NAME with your actual Render service name
export API_URL="https://YOUR_SERVICE_NAME.onrender.com"
export TOKEN="your-auth-token"

# Health check (no auth required)
curl $API_URL/health

# Get APIs
curl -H "Authorization: Bearer $TOKEN" $API_URL/APIs.json

# Search APIs
curl -H "Authorization: Bearer $TOKEN" "$API_URL/search?q=weather"
```

### 2. Update Your Applications

Update any client applications with your new Render URL:

```
https://YOUR_SERVICE_NAME.onrender.com
```

### 3. Monitor Your Service

- View logs in the Render Dashboard
- Check the `/health` endpoint for service status
- Monitor response times and uptime

## Important Notes

### Free Tier Behavior

- Services spin down after 15 minutes of inactivity
- First request after spin down takes 30-50 seconds to wake up
- Consider upgrading to a paid plan for production use

### Automatic Deployments

- Render auto-deploys when you push to your connected branch
- You can disable auto-deploy in service settings
- Manual deploys available from the dashboard

### Custom Domain (Optional)

1. Go to your service settings
2. Click "Custom Domain"
3. Add your domain and configure DNS
4. Render provides free SSL certificates

## Troubleshooting

### Build Fails

- Check build logs in Render dashboard
- Ensure `package.json` has correct dependencies
- Verify Node.js version compatibility

### Service Won't Start

- Check start command is `npm start`
- Verify `server.js` is in the repository root
- Check environment variables are set correctly

### 500 Errors

- Check application logs in Render dashboard
- Ensure `AUTH_TOKEN` environment variable is set
- Verify all required files are committed

## Rollback

If you need to rollback:

1. Go to "Events" tab in your service
2. Find the previous successful deploy
3. Click "Rollback to this version"

## Support

- Render Documentation: https://render.com/docs
- Community Forum: https://community.render.com
- Status Page: https://status.render.com
