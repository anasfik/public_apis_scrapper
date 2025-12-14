# Delete Account and Data Request

## Overview

Public APIs respects your privacy and provides you with full control over your personal data. This page explains how to request deletion of your account and associated data from all platforms (mobile app, server, and cloud services).

## What Data We Collect

The Public APIs app collects data across multiple platforms:

### 1. Mobile App (Local Database & Shared Preferences)

- **User Authentication**: Firebase Auth UID, email, display name
- **Saved APIs**: API names, URLs, categories marked as favorites
- **Search History**: Search queries, filters used, timestamps
- **User Preferences**: Theme settings, language, notification preferences
- **Recent Views**: Recently viewed APIs, timestamps
- **Drafts**: Unsaved API submissions

### 2. Firebase & Firestore (Cloud Services)

- **User Profile**: Firebase Auth UID, email, name, profile picture, account creation date
- **User Collections**: Saved/favorited APIs, categorized bookmarks
- **Search Records**: Search history with timestamps, queries performed
- **Rating & Reviews**: API ratings, review text, timestamps (if user submitted)
- **Submission Tracking**: APIs submitted for review, status, review feedback
- **Activity Log**: Login timestamps, last activity date, IP addresses
- **Custom Claims**: User roles, subscription status, beta access

### 3. Server (Backend API)

- **API Submissions**: Submitted API details (name, URL, description, category, auth type, pricing, etc.)
- **Submission Metadata**: Submission ID, timestamp, status (pending/approved/rejected), reviewer notes
- **Submitter Information**: Email, name, contact information
- **Submission History**: All versions of submitted APIs, approval/rejection records

### 4. Device Information

- **Device Identifiers**: Unique device ID, Android/iOS identifier
- **OS Information**: Operating system version, device model, manufacturer
- **App Information**: App version, build number, installation date
- **Analytics**: API searches, feature interactions, feature usage frequency
- **Crash Reports**: Stack traces, error logs, device state at time of crash

## Data Retention

### Mobile App (Local Database)
- **Saved APIs**: Kept indefinitely until user deletes
- **Search History**: Kept for 90 days, then auto-purged
- **User Preferences**: Kept until app uninstalled
- **Drafts**: Kept until app uninstalled
- **Recent Views**: Kept for 30 days, then auto-purged

### Firebase & Firestore (Cloud Services)
- **User Profile**: Kept indefinitely (unless deletion requested)
- **Collections/Bookmarks**: Kept indefinitely (unless deletion requested)
- **Search Records**: Kept for 90 days, then auto-purged
- **Ratings & Reviews**: Kept indefinitely (unless deletion requested)
- **Activity Log**: Kept for 90 days, then auto-purged
- **Custom Claims**: Deleted when user account deleted

### Server Backend
- **API Submissions**: Kept indefinitely for admin review and moderation (unless deletion requested)
- **Submitter Information**: Kept with submission until deletion requested
- **Submission History**: Kept for audit purposes (unless deletion requested)

### Analytics & Crash Reports
- **Analytics Data**: Automatically deleted after 90 days
- **Crash Reports**: Kept for 30 days for debugging purposes, then purged
- **Device Analytics**: Tied to device ID, purged when analytics cleared

## How to Request Account and Data Deletion

### Option 1: Delete Local App Data Only

To delete only data stored locally on your device:

1. Open the app and go to **Settings** → **Privacy** → **Clear Local Data**
2. Select which data to delete:
   - Search history
   - Saved APIs
   - Recent views
   - App cache
3. Tap **Delete** to confirm

This **does not** delete your Firebase account or server submissions. Data is removed immediately from your device.

### Option 2: Delete Firebase Account & Cloud Data

To delete your Firebase authentication account and all associated Firestore data:

**Email:** work@gwhyyy.com

**Subject:** "Delete My Firebase Account and Cloud Data"

**Include in Email:**

- Your email address (used to sign in to the app)
- Request type: "Complete Firebase Account Deletion"

**What We'll Delete:**
- Firebase Auth account
- User profile from Firestore
- All saved/favorited APIs
- All ratings and reviews
- Search history from Firestore
- Activity logs from Firestore
- Custom user claims

**What We'll Keep:**
- Anonymized analytics
- Aggregate usage statistics

**Response Time:** We will process your request within 7 business days and send confirmation to your email.

### Option 3: Delete Server Submissions

To delete an API submission from the server:

**Email:** work@gwhyyy.com

**Subject:** "Delete My API Submission"

**Include in Email:**

- Your submission ID (shown when you submitted the API)
- Your name or email used in the submission
- Brief reason for deletion (optional)

**Response Time:** We will process deletion requests within 7 business days.

### Option 4: Complete Account Deletion Across All Platforms

To request complete removal of all data associated with your account everywhere:

**Email:** work@gwhyyy.com

**Subject:** "Delete My Complete Account and All Data"

**Include in Email:**

- Email address associated with your account
- Request type: "Complete deletion across all platforms"
- Any additional context

**What We'll Delete:**
- Firebase Auth account
- Firestore user profile and all user data
- All saved/favorited APIs
- All ratings and reviews
- All API submissions with your email
- Search history (cloud and analytics)
- Activity logs
- Device identifiers tied to your account
- All personal information

**What We'll Keep:**
- Anonymized analytics (cannot identify you)
- Aggregate usage statistics
- System logs (for security purposes, purged after 90 days)

## Data Deletion Timeline

| Data Location | Data Type | Automatic | Manual | Notes |
|---|---|---|---|---|
| **Local Device** | Search history | 90 days | On app uninstall | User can clear manually |
| **Local Device** | Saved APIs | Never | On app uninstall | User controls retention |
| **Local Device** | Recent views | 30 days | On app uninstall | Auto-purged |
| **Local Device** | Preferences | Never | On app uninstall | Cleared when app deleted |
| **Local Device** | Drafts | Never | On app uninstall | Lost when app uninstalled |
| **Firebase/Firestore** | User profile | Never (unless requested) | 7 business days | Must request deletion |
| **Firebase/Firestore** | Collections/Bookmarks | Never (unless requested) | 7 business days | Must request deletion |
| **Firebase/Firestore** | Search records | 90 days | Immediate on request | Auto-purged from cloud |
| **Firebase/Firestore** | Activity logs | 90 days | Immediate on request | Auto-purged from cloud |
| **Server** | API submissions | Indefinite (moderation) | 7 business days | Can request deletion |
| **Server** | Submission records | Indefinite | 7 business days | Audit trail retained if needed |
| **Analytics** | User analytics | 90 days | N/A | Auto-purged |
| **Analytics** | Crash reports | 30 days | N/A | Auto-purged for privacy |

## Rights and Responsibilities

### Your Rights

- **Right to Know**: You can inquire what data we have about you
- **Right to Delete**: You can request deletion of your personal data
- **Right to Opt-Out**: You can disable analytics in app settings
- **Right to Portability**: You can request a copy of your submitted APIs in JSON format

### Our Responsibilities

- Respond to all deletion requests within 14 business days
- Delete data securely and permanently
- Maintain encrypted backups (auto-deleted after 90 days)
- Not retain data longer than necessary
- Provide confirmation of deletion upon request

## Privacy and Security

We take your privacy seriously:

- All data transmission uses HTTPS encryption
- API submissions are stored on secure servers
- We do not sell or share your data with third parties
- Regular security audits are conducted
- GDPR and CCPA compliant

## Frequently Asked Questions

### Q: Does the app require a Firebase account to use?

**A:** Yes. The app uses Firebase Authentication for sign-in. However, you can use the app without submitting any personal information if you choose not to create a profile.

### Q: Does my data get deleted across all platforms when I delete locally?

**A:** No. Deleting local app data only removes data from your device. Your Firebase account and server submissions remain intact. You must separately request deletion from Firebase and the server.

### Q: How long does complete data deletion take?

**A:** It depends on which data you want deleted:

- Local app data: Immediate (after clearing in settings)
- Firebase account deletion: 7 business days
- Server submission deletion: 7 business days
- Complete deletion across all platforms: 7-14 business days

### Q: Will deletion of my account affect my submitted APIs on the server?

**A:** Your personal information (name, email) will be deleted from the server. However, the approved API entry will remain in our database (anonymized). If your submission is still pending, it will be completely removed.

### Q: Can I delete just my Firebase data but keep server submissions?

**A:** Yes. You can request Firebase deletion separately from server submission deletion. Specify in your email which data you want deleted.

### Q: What happens if I uninstall the app?

**A:** All local data is immediately deleted from your device. Your Firebase account and server submissions remain active and intact. To delete those, you must make a separate request.

### Q: How do I opt out of analytics?

**A:** Open the app → **Settings** → **Privacy** → Toggle **"Analytics"** to OFF. This prevents future analytics collection immediately. Past analytics are automatically deleted after 90 days.

### Q: Can I get a copy of my data before deletion?

**A:** Yes. Email work@gwhyyy.com with subject **"Data Export Request"** and include:
- Your email address
- Request type: Data export
- We'll provide your data in JSON format within 7 days.

### Q: Is my data encrypted in transit?

**A:** Yes. All communication with our servers uses HTTPS encryption. Firebase also encrypts data in transit and at rest.

### Q: How is my data secured?

**A:** We use:
- Firebase's enterprise-grade security
- HTTPS encryption for all data transmission
- Secure servers for backend data
- Regular security audits and updates
- No third-party data sharing

## Contact Information

| Request Type | Email | Response Time |
|---|---|---|
| Local data deletion | In-app settings | Immediate |
| Firebase account deletion | work@gwhyyy.com | 7 business days |
| Server submission deletion | work@gwhyyy.com | 7 business days |
| Complete account deletion | work@gwhyyy.com | 7-14 business days |
| Data export request | work@gwhyyy.com | 7 business days |
| Privacy questions | work@gwhyyy.com | 3 business days |

## Last Updated

December 9, 2025

---

**Note for Developers:** To edit this content, modify the `DELETE_ACCOUNT.md` file in the project root and redeploy.
