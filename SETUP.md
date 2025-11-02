# Setup Guide - Team Assignment Tool with MongoDB

## Prerequisites
- Node.js installed (download from https://nodejs.org/)
- MongoDB installed locally OR MongoDB Atlas account (free)

## Option 1: Local MongoDB (Recommended for Development)

### Step 1: Install MongoDB
1. Download MongoDB Community Server from: https://www.mongodb.com/try/download/community
2. Install with default settings
3. MongoDB will run on `mongodb://localhost:27017` by default

### Step 2: Install Node Dependencies
```bash
npm install
```

### Step 3: Start MongoDB (if not running)
```bash
# Windows - MongoDB should start automatically
# Or manually start:
mongod
```

### Step 4: Start the Backend Server
```bash
npm start
```

The server will run on http://localhost:3000

### Step 5: Start the Frontend Server (in a new terminal)
```bash
python -m http.server 8000
```

The frontend will run on http://localhost:8000

### Step 6: Open the App
Go to http://localhost:8000 in your browser

---

## Option 2: MongoDB Atlas (Free Cloud Database)

### Step 1: Create MongoDB Atlas Account
1. Go to https://www.mongodb.com/cloud/atlas/register
2. Sign up for FREE (no credit card required)
3. Create a FREE cluster (M0 Sandbox - 512MB)
4. Wait for cluster to be created (2-3 minutes)

### Step 2: Configure Database Access
1. In Atlas, go to "Database Access"
2. Click "Add New Database User"
3. Create a username and password (save these!)
4. Set permissions to "Read and write to any database"

### Step 3: Configure Network Access
1. Go to "Network Access"
2. Click "Add IP Address"
3. Click "Allow Access from Anywhere" (for development)
4. Confirm

### Step 4: Get Connection String
1. Go to "Database" → "Connect"
2. Choose "Connect your application"
3. Copy the connection string
4. Replace `<password>` with your database user password

Example:
```
mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/team-assignment-tool?retryWrites=true&w=majority
```

### Step 5: Update server.js
Open `server.js` and replace line 13:
```javascript
const MONGODB_URI = 'YOUR_MONGODB_ATLAS_CONNECTION_STRING';
```

### Step 6: Install Dependencies and Start
```bash
npm install
npm start
```

### Step 7: Start Frontend (in new terminal)
```bash
python -m http.server 8000
```

### Step 8: Open the App
Go to http://localhost:8000

---

## Verify Everything Works

1. **Check Backend**: Go to http://localhost:3000/api/health
   - Should see: `{"status":"ok","message":"Server is running"}`

2. **Check Frontend**: Go to http://localhost:8000
   - Should see the login page

3. **Test Login**:
   - Click "Sign in with Google"
   - Select a role (Team Creator or Invigilator)
   - Should see the dashboard

---

## Troubleshooting

### MongoDB Connection Error
- **Local**: Make sure MongoDB is running (`mongod` command)
- **Atlas**: Check connection string, username, password, and network access

### Port Already in Use
- **Backend (3000)**: Change PORT in server.js
- **Frontend (8000)**: Use different port: `python -m http.server 8001`

### CORS Errors
- Make sure both servers are running
- Check that API_BASE_URL in firebase.js matches your backend URL

---

## What's Stored in MongoDB

- **users** collection: User profiles with roles
- **tournaments** collection: Tournament data with teams
- **matches** collection: Match data with scores and invigilators

All data is persistent and survives browser refresh!
