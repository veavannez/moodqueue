require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('cookie-session');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(session({
  name: 'session',
  keys: [process.env.SESSION_SECRET || 'dev-secret'],
  maxAge: 24 * 60 * 60 * 1000, // 24 hours
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  httpOnly: true,
}));

// ─── Spotify Config ────────────────────────────────────────────────────────────
const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const SPOTIFY_REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI;
const SCOPES = [
  'user-top-read',
  'playlist-modify-public',
  'playlist-modify-private',
  'user-read-private',
  'user-read-email',
].join(' ');

// ─── BPM Ranges per Activity ───────────────────────────────────────────────────
const ACTIVITY_BPM = {
  sleeping: { min: 40, max: 65, label: 'Sleeping' },
  meditating: { min: 50, max: 75, label: 'Meditating' },
  studying: { min: 60, max: 100, label: 'Studying' },
  working: { min: 70, max: 110, label: 'Working' },
  walking: { min: 90, max: 120, label: 'Walking' },
  yoga: { min: 60, max: 95, label: 'Yoga' },
  cooking: { min: 90, max: 130, label: 'Cooking' },
  commuting: { min: 80, max: 130, label: 'Commuting' },
  gym: { min: 120, max: 160, label: 'Gym' },
  running: { min: 140, max: 175, label: 'Running' },
  cycling: { min: 130, max: 170, label: 'Cycling' },
  dancing: { min: 110, max: 160, label: 'Dancing' },
  partying: { min: 120, max: 175, label: 'Partying' },
  custom: { min: 60, max: 180, label: 'Custom' },
};

// ─── Auth Routes ───────────────────────────────────────────────────────────────
app.get('/auth/login', (req, res) => {
  const params = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: SPOTIFY_REDIRECT_URI,
    scope: SCOPES,
    show_dialog: 'false',
  });
  res.redirect(`https://accounts.spotify.com/authorize?${params}`);
});

app.get('/auth/callback', async (req, res) => {
  const { code, error } = req.query;
  if (error) return res.redirect(`${process.env.FRONTEND_URL}?error=${error}`);

  try {
    const tokenRes = await axios.post('https://accounts.spotify.com/api/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: SPOTIFY_REDIRECT_URI,
      }),
      {
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      }
    );

    const { access_token, refresh_token, expires_in } = tokenRes.data;
    req.session.access_token = access_token;
    req.session.refresh_token = refresh_token;
    req.session.token_expires = Date.now() + expires_in * 1000;

    res.redirect(`${process.env.FRONTEND_URL}?auth=success`);
  } catch (err) {
    console.error('Auth error:', err.response?.data || err.message);
    res.redirect(`${process.env.FRONTEND_URL}?error=auth_failed`);
  }
});

app.post('/auth/refresh', async (req, res) => {
  if (!req.session || !req.session.refresh_token) return res.status(401).json({ error: 'No refresh token' });
  try {
    const tokenRes = await axios.post('https://accounts.spotify.com/api/token',
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: req.session.refresh_token,
      }),
      {
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      }
    );
    req.session.access_token = tokenRes.data.access_token;
    req.session.token_expires = Date.now() + tokenRes.data.expires_in * 1000;
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Refresh failed' });
  }
});

app.get('/auth/logout', (req, res) => {
  req.session = null;
  res.json({ ok: true });
});

app.get('/auth/status', (req, res) => {
  res.json({ authenticated: !!(req.session && req.session.access_token) });
});

// ─── Helper: get valid token ───────────────────────────────────────────────────
async function getToken(req, res) {
  if (!req.session || !req.session.access_token) {
    res.status(401).json({ error: 'Not authenticated' });
    return null;
  }
  // Refresh if expiring in < 5 min
  if (req.session.token_expires && Date.now() > req.session.token_expires - 300000) {
    try {
      const tokenRes = await axios.post('https://accounts.spotify.com/api/token',
        new URLSearchParams({ grant_type: 'refresh_token', refresh_token: req.session.refresh_token }),
        { headers: { 'Authorization': 'Basic ' + Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' } }
      );
      req.session.access_token = tokenRes.data.access_token;
      req.session.token_expires = Date.now() + tokenRes.data.expires_in * 1000;
    } catch (e) { /* use existing */ }
  }
  return req.session.access_token;
}

// ─── Spotify API Helper ────────────────────────────────────────────────────────
function spotifyApi(token) {
  return axios.create({
    baseURL: 'https://api.spotify.com/v1',
    headers: { Authorization: `Bearer ${token}` }
  });
}

// ─── User Profile ──────────────────────────────────────────────────────────────
app.get('/api/me', async (req, res) => {
  const token = await getToken(req, res);
  if (!token) return;
  try {
    const { data } = await spotifyApi(token).get('/me');
    res.json({ id: data.id, name: data.display_name, image: data.images?.[0]?.url, email: data.email });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// ─── Activity BPM Ranges ──────────────────────────────────────────────────────
app.get('/api/activities', (req, res) => {
  res.json(ACTIVITY_BPM);
});

// ─── Generate Playlist ────────────────────────────────────────────────────────
app.post('/api/generate-playlist', async (req, res) => {
  const token = await getToken(req, res);
  if (!token) return;

  const { activities, playlistName } = req.body;
  // activities: [{ type: 'running', duration: 30, label: 'Morning Run' }, ...]

  if (!activities?.length) return res.status(400).json({ error: 'No activities provided' });

  const api = spotifyApi(token);

  try {
    // 1. Get user profile
    const { data: profile } = await api.get('/me');
    const userId = profile.id;

    // 2. Fetch top tracks (up to 100 across different time ranges for variety)
    const timeRanges = ['short_term', 'medium_term', 'long_term'];
    const trackSets = await Promise.all(
      timeRanges.map(range =>
        api.get('/me/top/tracks', { params: { limit: 50, time_range: range } })
          .then(r => r.data.items)
          .catch(() => [])
      )
    );

    // Deduplicate tracks
    const seen = new Set();
    const allTracks = [];
    for (const set of trackSets) {
      for (const track of set) {
        if (!seen.has(track.id)) {
          seen.add(track.id);
          allTracks.push(track);
        }
      }
    }

    if (allTracks.length === 0) return res.status(400).json({ error: 'No top tracks found. Listen to more music on Spotify first!' });

    // 3. Fetch audio features (BPM etc) in batches of 100
    const batches = [];
    for (let i = 0; i < allTracks.length; i += 100) {
      batches.push(allTracks.slice(i, i + 100));
    }
    const featuresResults = await Promise.all(
      batches.map(batch =>
        api.get('/audio-features', { params: { ids: batch.map(t => t.id).join(',') } })
          .then(r => r.data.audio_features)
          .catch(() => [])
      )
    );
    const allFeatures = featuresResults.flat();

    // 4. Combine tracks with their features
    const tracksWithFeatures = allTracks
      .map((track, i) => ({ track, features: allFeatures[i] }))
      .filter(({ features }) => features && features.tempo);

    // 5. Build playlist track list per activity
    const selectedTrackUris = [];
    const activityBreakdown = [];

    for (const activity of activities) {
      const { type, duration, label } = activity; // duration in minutes
      const bpmRange = ACTIVITY_BPM[type] || ACTIVITY_BPM.custom;
      const targetMs = duration * 60 * 1000;

      // Filter tracks matching BPM range
      let matching = tracksWithFeatures.filter(({ features }) => {
        const bpm = features.tempo;
        // Also consider half-time and double-time BPM
        return (
          (bpm >= bpmRange.min && bpm <= bpmRange.max) ||
          (bpm / 2 >= bpmRange.min && bpm / 2 <= bpmRange.max) ||
          (bpm * 2 >= bpmRange.min && bpm * 2 <= bpmRange.max)
        );
      });

      // If not enough matching tracks, relax BPM by ±20
      if (matching.length < 3) {
        matching = tracksWithFeatures.filter(({ features }) => {
          const bpm = features.tempo;
          return bpm >= bpmRange.min - 20 && bpm <= bpmRange.max + 20;
        });
      }

      // If still not enough, use all tracks sorted by BPM proximity to center
      if (matching.length < 3) {
        const centerBpm = (bpmRange.min + bpmRange.max) / 2;
        matching = [...tracksWithFeatures].sort((a, b) =>
          Math.abs(a.features.tempo - centerBpm) - Math.abs(b.features.tempo - centerBpm)
        );
      }

      // Shuffle for variety
      const shuffled = [...matching].sort(() => Math.random() - 0.5);

      // Fill to duration
      let accumulated = 0;
      const activityTracks = [];
      let idx = 0;
      while (accumulated < targetMs) {
        const item = shuffled[idx % shuffled.length];
        activityTracks.push(item.track);
        selectedTrackUris.push(item.track.uri);
        accumulated += item.track.duration_ms;
        idx++;
        if (idx > shuffled.length * 3) break; // safety limit
      }

      activityBreakdown.push({
        label: label || bpmRange.label,
        type,
        duration,
        bpmRange,
        trackCount: activityTracks.length,
        actualDurationMs: accumulated,
        tracks: activityTracks.map(t => ({
          id: t.id,
          name: t.name,
          artist: t.artists.map(a => a.name).join(', '),
          album: t.album.name,
          image: t.album.images?.[1]?.url,
          duration_ms: t.duration_ms,
          bpm: Math.round(tracksWithFeatures.find(tf => tf.track.id === t.id)?.features?.tempo || 0),
        }))
      });
    }

    // 6. Create Spotify playlist
    const totalMinutes = activities.reduce((s, a) => s + a.duration, 0);
    const finalPlaylistName = playlistName || `MoodQueue — ${new Date().toLocaleDateString()}`;
    const description = `Generated by MoodQueue for your ${totalMinutes}-min schedule. Activities: ${activities.map(a => a.label || a.type).join(', ')}.`;

    const { data: playlist } = await api.post(`/users/${userId}/playlists`, {
      name: finalPlaylistName,
      description,
      public: false,
    });

    // 7. Add tracks in batches of 100
    for (let i = 0; i < selectedTrackUris.length; i += 100) {
      await api.post(`/playlists/${playlist.id}/tracks`, {
        uris: selectedTrackUris.slice(i, i + 100)
      });
    }

    res.json({
      playlist: {
        id: playlist.id,
        name: playlist.name,
        url: playlist.external_urls.spotify,
        totalTracks: selectedTrackUris.length,
        totalDurationMs: activityBreakdown.reduce((s, a) => s + a.actualDurationMs, 0),
      },
      breakdown: activityBreakdown,
    });

  } catch (err) {
    console.error('Generate error:', err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data?.error?.message || 'Failed to generate playlist' });
  }
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`MoodQueue backend running on port ${PORT}`));
}

module.exports = app;
