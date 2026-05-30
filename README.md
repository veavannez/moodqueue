# 🎵 MoodQueue

> Your day, soundtracked. Generate Spotify playlists perfectly timed and BPM-matched to your daily activities.

## How it works

1. Log in with Spotify
2. Add your activities (Running, Studying, Sleeping, etc.) with durations
3. MoodQueue fetches your top tracks, analyzes their BPM, and builds a playlist that matches each activity's ideal tempo — and fills it to exactly the right length

---

## Project Structure

```
moodqueue/
├── backend/          # Express API + Spotify OAuth
│   ├── index.js
│   ├── package.json
│   └── .env.example
├── frontend/         # React + Vite
│   ├── src/
│   │   ├── App.jsx
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   └── ScheduleBuilder.jsx
│   │   └── utils/api.js
│   ├── package.json
│   └── .env.example
├── netlify.toml      # Frontend deploy config
└── render.yaml       # Backend deploy config
```

---

## Local Setup

### 1. Clone and install

```bash
git clone <your-repo>
cd moodqueue
npm run install:all
```

### 2. Set up Spotify Developer App

1. Go to https://developer.spotify.com/dashboard
2. Create a new app
3. Add redirect URI: `http://localhost:3001/auth/callback`
4. Copy your Client ID and Client Secret

### 3. Configure backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
SPOTIFY_REDIRECT_URI=http://localhost:3001/auth/callback
FRONTEND_URL=http://localhost:5173
SESSION_SECRET=any_random_string_here
PORT=3001
```

### 4. Configure frontend

```bash
cd frontend
cp .env.example .env
```

Edit `.env`:
```
VITE_API_URL=http://localhost:3001
```

### 5. Run both servers

Terminal 1 (backend):
```bash
cd backend
npm run dev
```

Terminal 2 (frontend):
```bash
cd frontend
npm run dev
```

Open http://localhost:5173

---

## Deploying to Production

### Backend → Render (free tier)

1. Push your code to GitHub
2. Go to https://render.com → New Web Service
3. Connect your repo, set root directory to `backend`
4. Build command: `npm install`
5. Start command: `npm start`
6. Add environment variables:
   - `SPOTIFY_CLIENT_ID`
   - `SPOTIFY_CLIENT_SECRET`
   - `SPOTIFY_REDIRECT_URI` = `https://your-render-url.onrender.com/auth/callback`
   - `FRONTEND_URL` = `https://your-netlify-url.netlify.app`
   - `SESSION_SECRET` = any random string
   - `NODE_ENV` = `production`
7. Note your Render URL (e.g. `https://moodqueue-backend.onrender.com`)

### Frontend → Netlify (free tier)

1. Go to https://netlify.com → Add new site → Import from Git
2. Connect your repo
3. Base directory: `frontend`
4. Build command: `npm run build`
5. Publish directory: `frontend/dist`
6. Add environment variable:
   - `VITE_API_URL` = your Render backend URL (e.g. `https://moodqueue-backend.onrender.com`)
7. Deploy!

### Update Spotify App

After deploying, go back to your Spotify Developer Dashboard and add your production redirect URI:
```
https://your-render-url.onrender.com/auth/callback
```

---

## BPM Reference

| Activity  | BPM Range   |
|-----------|-------------|
| Sleeping  | 40–65       |
| Meditating| 50–75       |
| Studying  | 60–100      |
| Working   | 70–110      |
| Walking   | 90–120      |
| Yoga      | 60–95       |
| Cooking   | 90–130      |
| Commuting | 80–130      |
| Gym       | 120–160     |
| Running   | 140–175     |
| Cycling   | 130–170     |
| Dancing   | 110–160     |
| Partying  | 120–175     |

---

## Tech Stack

- **Frontend**: React 18, Vite, CSS-in-JS
- **Backend**: Node.js, Express, express-session
- **Auth**: Spotify OAuth 2.0 (Authorization Code flow)
- **Spotify APIs**: Top Tracks, Audio Features, Create Playlist
- **Deploy**: Netlify (frontend) + Render (backend)
