# AI Agent Prompt: API Submission Form Integration

## Context
You are building a user-facing form that allows users to submit new APIs to the platform for admin review and approval. The server provides a `/submit` endpoint with comprehensive validation. This prompt contains complete specifications for accurate implementation of the submission form.

---

## Endpoint Details

**URL:** `POST /submit`  
**Authentication:** Required (Bearer token in `Authorization` header OR `token` query parameter)  
**Content-Type:** `application/json`  
**Base URL:** `https://public-apis-scrapper-xxxxx.vercel.app`

**Stats Endpoint (No Auth Required):**  
**URL:** `GET /submit/stats`  
**Authentication:** Not required  
**Purpose:** Get submission statistics (pending, approved, rejected counts)

---

## Request Body Schema

### Required Fields

| Field | Type | Description | Validation | Example |
|-------|------|-------------|------------|---------|
| `name` | String | API name | Required, non-empty | `"OpenWeather API"` |
| `link` | String | API base URL | Required, must be valid URL format | `"https://api.openweathermap.org"` |
| `description` | String | API description | Required, minimum 10 characters | `"Weather forecasts, nowcasts and history in JSON format"` |
| `category` | String | API category | Required, non-empty | `"Weather"` |

### Optional Fields

| Field | Type | Description | Validation | Example |
|-------|------|-------------|------------|---------|
| `auth` | String | Authentication type | Optional, any string | `"apiKey"`, `"OAuth"`, `"none"` |
| `https` | Boolean | HTTPS support | Optional, must be boolean | `true`, `false` |
| `cors` | String | CORS support | Optional, any string | `"yes"`, `"no"`, `"unknown"` |
| `pricing` | String | Pricing model | Optional, any string | `"Free"`, `"Freemium"`, `"Paid"` |
| `documentation` | String | Documentation URL | Optional, any string | `"https://openweathermap.org/api"` |
| `rateLimit` | String | Rate limiting info | Optional, any string | `"60 calls/minute"`, `"1000 requests/day"` |
| `submitterEmail` | String | Submitter's email | Optional, any string | `"user@example.com"` |
| `submitterName` | String | Submitter's name | Optional, any string | `"John Doe"` |
| `notes` | String | Additional notes | Optional, any string | `"This API also supports WebSocket"` |

---

## Complete Request Example

### Minimal Request (Required Fields Only)
```json
POST /submit
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "name": "CoinGecko API",
  "link": "https://api.coingecko.com/api/v3",
  "description": "Cryptocurrency prices, market data, and historical information",
  "category": "Finance"
}
```

### Full Request (All Fields)
```json
POST /submit
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "name": "OpenWeather API",
  "link": "https://api.openweathermap.org",
  "description": "Weather forecasts, nowcasts and history in JSON format with detailed current conditions",
  "category": "Weather",
  "auth": "apiKey",
  "https": true,
  "cors": "yes",
  "pricing": "Freemium",
  "documentation": "https://openweathermap.org/api",
  "rateLimit": "60 calls/minute (free tier)",
  "submitterEmail": "john.doe@example.com",
  "submitterName": "John Doe",
  "notes": "Very reliable API, used by many weather apps"
}
```

---

## Response Formats

### Success Response (201 Created)
```json
{
  "success": true,
  "message": "API submitted successfully and is pending review",
  "submissionId": "sub_1733654800000_abc123",
  "submission": {
    "id": "sub_1733654800000_abc123",
    "name": "OpenWeather API",
    "link": "https://api.openweathermap.org",
    "description": "Weather forecasts, nowcasts and history in JSON format with detailed current conditions",
    "category": "Weather",
    "auth": "apiKey",
    "https": true,
    "cors": "yes",
    "pricing": "Freemium",
    "documentation": "https://openweathermap.org/api",
    "rateLimit": "60 calls/minute (free tier)",
    "submitterEmail": "john.doe@example.com",
    "submitterName": "John Doe",
    "notes": "Very reliable API, used by many weather apps",
    "status": "pending",
    "submittedAt": "2025-12-08T10:30:00.000Z"
  }
}
```

### Error Responses

#### 400 Bad Request - Missing Required Fields
```json
{
  "error": "Validation failed",
  "message": "Missing required fields: name, link, description, category"
}
```

#### 400 Bad Request - Invalid URL
```json
{
  "error": "Validation failed",
  "message": "Invalid URL format for 'link' field"
}
```

#### 400 Bad Request - Description Too Short
```json
{
  "error": "Validation failed",
  "message": "Description must be at least 10 characters long"
}
```

#### 400 Bad Request - Invalid Field Type
```json
{
  "error": "Validation failed",
  "message": "Field 'https' must be a boolean"
}
```

#### 401 Unauthorized
```json
{
  "error": "Authentication required",
  "message": "Please provide a token in Authorization header or query parameter"
}
```

#### 500 Server Error
```json
{
  "error": "Submission failed",
  "message": "Error details here"
}
```

---

## Submission Stats Endpoint

### Request
```
GET /submit/stats
(No authentication required)
```

### Response
```json
{
  "success": true,
  "stats": {
    "pending": 12,
    "approved": 45,
    "rejected": 8,
    "total": 65
  }
}
```

---

## Field Guidelines for Users

### 1. API Name
- **What to enter:** The official name of the API
- **Examples:** 
  - ✅ "OpenWeather API"
  - ✅ "Stripe Payment API"
  - ❌ "weather api" (too generic)
  - ❌ "API" (not descriptive)
- **Tips:** Use the exact name from the API's official documentation

### 2. API Link (URL)
- **What to enter:** The base URL of the API endpoint
- **Format:** Must start with `http://` or `https://`
- **Examples:**
  - ✅ `https://api.openweathermap.org`
  - ✅ `https://api.stripe.com/v1`
  - ❌ `openweathermap.org` (missing protocol)
  - ❌ `www.example.com` (not an API endpoint)
- **Tips:** Include the version number if it's part of the base URL

### 3. Description
- **What to enter:** Clear explanation of what the API does
- **Minimum length:** 10 characters
- **Recommended length:** 50-200 characters
- **Examples:**
  - ✅ "Weather forecasts, nowcasts and history in JSON format"
  - ✅ "RESTful API for cryptocurrency market data and price tracking"
  - ❌ "Weather" (too short, less than 10 characters)
  - ❌ "API" (not descriptive)
- **Tips:** Include key features and data formats

### 4. Category
- **What to enter:** Primary category that best describes the API
- **Common Categories:**
  - Weather, Finance, Social, Maps, Email, SMS
  - Entertainment, Sports, News, Books, Music
  - Science, Health, Transportation, Food, Gaming
  - Developer Tools, Machine Learning, Blockchain
  - Government, Business, Education, Calendar
- **Examples:**
  - ✅ "Weather"
  - ✅ "Finance"
  - ✅ "Social Media"
  - ❌ "weather/finance" (pick one primary)
- **Tips:** Choose the most specific category that applies

### 5. Authentication (Optional)
- **What to enter:** Type of authentication required
- **Common Values:**
  - `"none"` - No authentication required
  - `"apiKey"` - API key in header or query
  - `"OAuth"` or `"OAuth2.0"` - OAuth authentication
  - `"Bearer"` - Bearer token
  - `"Basic Auth"` - Username/password
  - `"JWT"` - JSON Web Token
- **Examples:**
  - ✅ `"apiKey"`
  - ✅ `"OAuth2.0"`
  - ✅ `"none"`
  - ❌ `"yes"` (not descriptive)
- **Tips:** Check the API documentation for auth method

### 6. HTTPS Support (Optional)
- **What to enter:** Boolean value indicating HTTPS support
- **Values:** `true` or `false`
- **Examples:**
  - ✅ `true` - API supports HTTPS
  - ✅ `false` - Only HTTP available
- **Tips:** Test the API URL to verify

### 7. CORS Support (Optional)
- **What to enter:** Whether API supports Cross-Origin Resource Sharing
- **Common Values:**
  - `"yes"` - CORS enabled
  - `"no"` - CORS not supported
  - `"unknown"` - Not documented/untested
- **Examples:**
  - ✅ `"yes"`
  - ✅ `"no"`
  - ✅ `"unknown"`
- **Tips:** Important for browser-based apps

### 8. Pricing (Optional)
- **What to enter:** Pricing model of the API
- **Common Values:**
  - `"Free"` - Completely free
  - `"Freemium"` - Free tier + paid plans
  - `"Paid"` - Paid only
  - `"Open Source"` - Self-hosted, free
- **Examples:**
  - ✅ `"Free"`
  - ✅ `"Freemium (Free tier: 1000 requests/day)"`
  - ✅ `"Paid - Starting at $9/month"`
- **Tips:** Include tier details if known

### 9. Documentation (Optional)
- **What to enter:** URL to the API's documentation
- **Examples:**
  - ✅ `"https://openweathermap.org/api"`
  - ✅ `"https://stripe.com/docs/api"`
  - ✅ `"https://developers.github.com/v3"`
- **Tips:** Link to the main API reference page

### 10. Rate Limit (Optional)
- **What to enter:** Request rate limits and quotas
- **Examples:**
  - ✅ `"60 calls/minute"`
  - ✅ `"1000 requests/day (free tier)"`
  - ✅ `"Unlimited (with paid plan)"`
  - ✅ `"100 requests per 15 minutes"`
- **Tips:** Include both rate and time period

### 11. Submitter Email (Optional)
- **What to enter:** Your email address
- **Purpose:** Admin may contact you about the submission
- **Privacy:** Not publicly displayed
- **Example:** `"john.doe@example.com"`

### 12. Submitter Name (Optional)
- **What to enter:** Your name or username
- **Purpose:** Attribution for contribution
- **Example:** `"John Doe"` or `"@johndoe"`

### 13. Additional Notes (Optional)
- **What to enter:** Any extra information about the API
- **Examples:**
  - ✅ `"Also supports WebSocket for real-time updates"`
  - ✅ `"Very active community on GitHub"`
  - ✅ `"Requires email verification for API key"`
- **Tips:** Include anything helpful for admin review

---

## Form Validation Rules

### Client-Side Validation (Before Submission)

```javascript
function validateSubmission(formData) {
  const errors = [];

  // 1. Check required fields
  if (!formData.name || formData.name.trim() === '') {
    errors.push('API Name is required');
  }

  if (!formData.link || formData.link.trim() === '') {
    errors.push('API URL is required');
  }

  if (!formData.description || formData.description.trim() === '') {
    errors.push('Description is required');
  }

  if (!formData.category || formData.category.trim() === '') {
    errors.push('Category is required');
  }

  // 2. Validate URL format
  if (formData.link && !isValidUrl(formData.link)) {
    errors.push('API URL must be a valid URL (starting with http:// or https://)');
  }

  // 3. Validate description length
  if (formData.description && formData.description.trim().length < 10) {
    errors.push('Description must be at least 10 characters long');
  }

  // 4. Validate optional URL fields
  if (formData.documentation && !isValidUrl(formData.documentation)) {
    errors.push('Documentation URL must be a valid URL');
  }

  // 5. Validate boolean fields
  if (formData.https !== undefined && typeof formData.https !== 'boolean') {
    errors.push('HTTPS support must be true or false');
  }

  // 6. Validate email format (if provided)
  if (formData.submitterEmail && !isValidEmail(formData.submitterEmail)) {
    errors.push('Please enter a valid email address');
  }

  return errors;
}

function isValidUrl(string) {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
```

---

## Form Implementation Examples

### 1. React Form Component

```javascript
import React, { useState } from 'react';

function ApiSubmissionForm() {
  const [formData, setFormData] = useState({
    name: '',
    link: '',
    description: '',
    category: '',
    auth: '',
    https: true,
    cors: '',
    pricing: '',
    documentation: '',
    rateLimit: '',
    submitterEmail: '',
    submitterName: '',
    notes: ''
  });

  const [errors, setErrors] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors([]);
    setSuccess(false);

    // Validate
    const validationErrors = validateSubmission(formData);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      // Remove empty optional fields
      const cleanData = Object.fromEntries(
        Object.entries(formData).filter(([_, v]) => v !== '' && v !== null)
      );

      const response = await fetch('https://api.example.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer YOUR_TOKEN'
        },
        body: JSON.stringify(cleanData)
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        // Reset form
        setFormData({
          name: '', link: '', description: '', category: '',
          auth: '', https: true, cors: '', pricing: '',
          documentation: '', rateLimit: '', submitterEmail: '',
          submitterName: '', notes: ''
        });
        // Show success message with submission ID
        alert(`Success! Your API has been submitted for review. Submission ID: ${data.submissionId}`);
      } else {
        setErrors([data.message || 'Submission failed']);
      }
    } catch (error) {
      setErrors([`Error: ${error.message}`]);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Error Messages */}
      {errors.length > 0 && (
        <div style={{ color: 'red', marginBottom: '20px' }}>
          <ul>
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div style={{ color: 'green', marginBottom: '20px' }}>
          API submitted successfully! It will be reviewed by an admin.
        </div>
      )}

      {/* Required Fields */}
      <div>
        <label>API Name *</label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g., OpenWeather API"
          required
        />
      </div>

      <div>
        <label>API URL *</label>
        <input
          type="url"
          name="link"
          value={formData.link}
          onChange={handleChange}
          placeholder="https://api.example.com"
          required
        />
      </div>

      <div>
        <label>Description * (min 10 characters)</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Describe what this API does..."
          rows={4}
          required
        />
      </div>

      <div>
        <label>Category *</label>
        <select
          name="category"
          value={formData.category}
          onChange={handleChange}
          required
        >
          <option value="">Select a category</option>
          <option value="Weather">Weather</option>
          <option value="Finance">Finance</option>
          <option value="Social">Social Media</option>
          <option value="Maps">Maps & Location</option>
          <option value="Entertainment">Entertainment</option>
          <option value="Sports">Sports</option>
          <option value="News">News</option>
          <option value="Developer Tools">Developer Tools</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {/* Optional Fields */}
      <div>
        <label>Authentication Type</label>
        <select name="auth" value={formData.auth} onChange={handleChange}>
          <option value="">Select (optional)</option>
          <option value="none">None</option>
          <option value="apiKey">API Key</option>
          <option value="OAuth">OAuth</option>
          <option value="OAuth2.0">OAuth 2.0</option>
          <option value="Bearer">Bearer Token</option>
        </select>
      </div>

      <div>
        <label>
          <input
            type="checkbox"
            name="https"
            checked={formData.https}
            onChange={handleChange}
          />
          Supports HTTPS
        </label>
      </div>

      <div>
        <label>CORS Support</label>
        <select name="cors" value={formData.cors} onChange={handleChange}>
          <option value="">Select (optional)</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
          <option value="unknown">Unknown</option>
        </select>
      </div>

      <div>
        <label>Pricing Model</label>
        <select name="pricing" value={formData.pricing} onChange={handleChange}>
          <option value="">Select (optional)</option>
          <option value="Free">Free</option>
          <option value="Freemium">Freemium</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      <div>
        <label>Documentation URL</label>
        <input
          type="url"
          name="documentation"
          value={formData.documentation}
          onChange={handleChange}
          placeholder="https://docs.example.com"
        />
      </div>

      <div>
        <label>Rate Limit</label>
        <input
          type="text"
          name="rateLimit"
          value={formData.rateLimit}
          onChange={handleChange}
          placeholder="e.g., 60 calls/minute"
        />
      </div>

      <div>
        <label>Your Email (optional)</label>
        <input
          type="email"
          name="submitterEmail"
          value={formData.submitterEmail}
          onChange={handleChange}
          placeholder="your@email.com"
        />
      </div>

      <div>
        <label>Your Name (optional)</label>
        <input
          type="text"
          name="submitterName"
          value={formData.submitterName}
          onChange={handleChange}
          placeholder="John Doe"
        />
      </div>

      <div>
        <label>Additional Notes</label>
        <textarea
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          placeholder="Any additional information..."
          rows={3}
        />
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting...' : 'Submit API'}
      </button>
    </form>
  );
}
```

### 2. Flutter Form Widget

```dart
class ApiSubmissionForm extends StatefulWidget {
  @override
  State<ApiSubmissionForm> createState() => _ApiSubmissionFormState();
}

class _ApiSubmissionFormState extends State<ApiSubmissionForm> {
  final _formKey = GlobalKey<FormState>();
  final _apiService = ApiService();

  final _nameController = TextEditingController();
  final _linkController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _categoryController = TextEditingController();
  final _authController = TextEditingController();
  final _corsController = TextEditingController();
  final _pricingController = TextEditingController();
  final _docsController = TextEditingController();
  final _rateLimitController = TextEditingController();
  final _emailController = TextEditingController();
  final _nameSubmitterController = TextEditingController();
  final _notesController = TextEditingController();

  bool _httpsSupport = true;
  bool _isSubmitting = false;

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      child: ListView(
        padding: EdgeInsets.all(16),
        children: [
          // API Name
          TextFormField(
            controller: _nameController,
            decoration: InputDecoration(
              labelText: 'API Name *',
              hintText: 'e.g., OpenWeather API',
              border: OutlineInputBorder(),
            ),
            validator: (value) {
              if (value == null || value.isEmpty) {
                return 'API Name is required';
              }
              return null;
            },
          ),
          SizedBox(height: 12),

          // API URL
          TextFormField(
            controller: _linkController,
            decoration: InputDecoration(
              labelText: 'API URL *',
              hintText: 'https://api.example.com',
              border: OutlineInputBorder(),
            ),
            validator: (value) {
              if (value == null || value.isEmpty) {
                return 'API URL is required';
              }
              if (!value.startsWith('http://') && !value.startsWith('https://')) {
                return 'URL must start with http:// or https://';
              }
              return null;
            },
          ),
          SizedBox(height: 12),

          // Description
          TextFormField(
            controller: _descriptionController,
            decoration: InputDecoration(
              labelText: 'Description *',
              hintText: 'Describe what this API does...',
              border: OutlineInputBorder(),
            ),
            maxLines: 4,
            validator: (value) {
              if (value == null || value.isEmpty) {
                return 'Description is required';
              }
              if (value.length < 10) {
                return 'Description must be at least 10 characters';
              }
              return null;
            },
          ),
          SizedBox(height: 12),

          // Category
          TextFormField(
            controller: _categoryController,
            decoration: InputDecoration(
              labelText: 'Category *',
              hintText: 'e.g., Weather, Finance, Maps',
              border: OutlineInputBorder(),
            ),
            validator: (value) {
              if (value == null || value.isEmpty) {
                return 'Category is required';
              }
              return null;
            },
          ),
          SizedBox(height: 12),

          // HTTPS Support
          SwitchListTile(
            title: Text('Supports HTTPS'),
            value: _httpsSupport,
            onChanged: (value) => setState(() => _httpsSupport = value),
          ),

          // Optional fields...
          // (Add similar fields for other optional parameters)

          SizedBox(height: 24),

          // Submit Button
          ElevatedButton(
            onPressed: _isSubmitting ? null : _submitForm,
            child: _isSubmitting
                ? CircularProgressIndicator()
                : Text('Submit API for Review'),
          ),
        ],
      ),
    );
  }

  Future<void> _submitForm() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSubmitting = true);

    try {
      final response = await _apiService.submitApi(
        name: _nameController.text,
        link: _linkController.text,
        description: _descriptionController.text,
        category: _categoryController.text,
        auth: _authController.text.isNotEmpty ? _authController.text : null,
        https: _httpsSupport,
        cors: _corsController.text.isNotEmpty ? _corsController.text : null,
        pricing: _pricingController.text.isNotEmpty ? _pricingController.text : null,
        documentation: _docsController.text.isNotEmpty ? _docsController.text : null,
        rateLimit: _rateLimitController.text.isNotEmpty ? _rateLimitController.text : null,
        submitterEmail: _emailController.text.isNotEmpty ? _emailController.text : null,
        submitterName: _nameSubmitterController.text.isNotEmpty ? _nameSubmitterController.text : null,
        notes: _notesController.text.isNotEmpty ? _notesController.text : null,
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('API submitted! ID: ${response['submissionId']}'),
            backgroundColor: Colors.green,
          ),
        );
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSubmitting = false);
      }
    }
  }

  @override
  void dispose() {
    _nameController.dispose();
    _linkController.dispose();
    _descriptionController.dispose();
    _categoryController.dispose();
    // ... dispose other controllers
    super.dispose();
  }
}
```

### 3. Plain JavaScript/HTML Form

```html
<!DOCTYPE html>
<html>
<head>
  <title>Submit API</title>
  <style>
    form { max-width: 600px; margin: 0 auto; }
    .form-group { margin-bottom: 15px; }
    label { display: block; margin-bottom: 5px; font-weight: bold; }
    input, textarea, select { width: 100%; padding: 8px; }
    .error { color: red; margin-top: 10px; }
    .success { color: green; margin-top: 10px; }
  </style>
</head>
<body>
  <form id="apiForm">
    <h2>Submit New API</h2>
    
    <div class="form-group">
      <label>API Name *</label>
      <input type="text" name="name" required />
    </div>

    <div class="form-group">
      <label>API URL *</label>
      <input type="url" name="link" required />
    </div>

    <div class="form-group">
      <label>Description * (min 10 chars)</label>
      <textarea name="description" required minlength="10"></textarea>
    </div>

    <div class="form-group">
      <label>Category *</label>
      <input type="text" name="category" required />
    </div>

    <div class="form-group">
      <label>
        <input type="checkbox" name="https" checked />
        Supports HTTPS
      </label>
    </div>

    <button type="submit">Submit API</button>

    <div id="message"></div>
  </form>

  <script>
    document.getElementById('apiForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const formData = new FormData(e.target);
      const data = {
        name: formData.get('name'),
        link: formData.get('link'),
        description: formData.get('description'),
        category: formData.get('category'),
        https: formData.get('https') === 'on'
      };

      try {
        const response = await fetch('https://api.example.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer YOUR_TOKEN'
          },
          body: JSON.stringify(data)
        });

        const result = await response.json();

        if (response.ok) {
          document.getElementById('message').innerHTML = 
            `<div class="success">Success! Submission ID: ${result.submissionId}</div>`;
          e.target.reset();
        } else {
          document.getElementById('message').innerHTML = 
            `<div class="error">Error: ${result.message}</div>`;
        }
      } catch (error) {
        document.getElementById('message').innerHTML = 
          `<div class="error">Network error: ${error.message}</div>`;
      }
    });
  </script>
</body>
</html>
```

---

## UX Best Practices

### 1. Required Field Indicators
- Mark required fields with asterisk (*)
- Use different colors for required vs optional fields
- Show validation errors inline next to fields

### 2. Help Text
- Add placeholder text with examples
- Include tooltips explaining what each field is for
- Show character count for description field

### 3. Dropdown Pre-fills
- Provide common options for category, auth, pricing
- Allow custom input if option not in list
- Show most common selections first

### 4. Auto-detection
- Auto-detect HTTPS from URL (check if link starts with https://)
- Suggest category based on API name or description
- Validate URLs in real-time

### 5. Success Feedback
- Show submission ID prominently
- Explain what happens next (admin review)
- Provide link to check submission status (if available)

### 6. Error Handling
- Show clear, specific error messages
- Highlight fields with errors
- Allow users to fix and resubmit without losing data

---

## Common Categories Reference

Provide these as dropdown options:

- **Development:** Developer Tools, APIs, Testing, CI/CD
- **Data:** Weather, Finance, Cryptocurrency, Stock Market, Currency
- **Social:** Social Media, Messaging, Forums, Community
- **Location:** Maps, Geolocation, Geocoding, IP Lookup
- **Communication:** Email, SMS, Voice, Video, Chat
- **Entertainment:** Music, Movies, TV Shows, Games, Books
- **Sports:** Scores, Statistics, Teams, Players
- **News:** Headlines, Articles, Blogs, RSS
- **Science:** Astronomy, Chemistry, Biology, Physics
- **Health:** Medical, Nutrition, Fitness, Mental Health
- **Transportation:** Flights, Trains, Public Transit, Traffic
- **Food:** Recipes, Restaurants, Nutrition, Delivery
- **Business:** CRM, Invoicing, Accounting, HR
- **Education:** Courses, Universities, Libraries, Learning
- **Government:** Open Data, Laws, Statistics, Public Records
- **AI/ML:** Machine Learning, NLP, Computer Vision, Chatbots
- **Blockchain:** Cryptocurrency, Smart Contracts, DeFi
- **Other:** Miscellaneous APIs

---

## Testing Checklist

Before deploying your submission form, test:

- [ ] All required fields validate correctly
- [ ] URL validation works (http/https check)
- [ ] Description minimum length enforced (10 chars)
- [ ] Optional fields can be left empty
- [ ] Boolean field (https) works correctly
- [ ] Form submits successfully with minimal data
- [ ] Form submits successfully with all fields filled
- [ ] Error messages display correctly
- [ ] Success message shows submission ID
- [ ] Form resets after successful submission
- [ ] Authentication token is included
- [ ] Network errors are handled gracefully

---

## Quick Reference

```
SUBMISSION ENDPOINT: POST /submit

REQUIRED FIELDS:
  - name: String (API name)
  - link: String (valid URL)
  - description: String (min 10 chars)
  - category: String (category name)

OPTIONAL FIELDS:
  - auth: String (e.g., "apiKey", "OAuth", "none")
  - https: Boolean (true/false)
  - cors: String (e.g., "yes", "no", "unknown")
  - pricing: String (e.g., "Free", "Freemium", "Paid")
  - documentation: String (docs URL)
  - rateLimit: String (e.g., "60 calls/minute")
  - submitterEmail: String
  - submitterName: String
  - notes: String

RESPONSE:
  - Success: 201 with submission object and ID
  - Error: 400 (validation), 401 (auth), 500 (server)

STATS ENDPOINT: GET /submit/stats
  - No auth required
  - Returns counts: pending, approved, rejected, total
```

---

**Last Updated:** December 8, 2025  
**API Version:** 1.0  
**Support:** See API_DOCUMENTATION.md for full server documentation
