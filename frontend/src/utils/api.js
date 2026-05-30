const BASE = import.meta.env.VITE_API_URL || '';

export async function checkAuth() {
  const r = await fetch(`${BASE}/auth/status`, { credentials: 'include' });
  return r.json();
}

export async function getMe() {
  const r = await fetch(`${BASE}/api/me`, { credentials: 'include' });
  if (!r.ok) throw new Error('Failed to fetch profile');
  return r.json();
}

export async function getActivities() {
  const r = await fetch(`${BASE}/api/activities`, { credentials: 'include' });
  return r.json();
}

export async function generatePlaylist(activities, playlistName) {
  const r = await fetch(`${BASE}/api/generate-playlist`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ activities, playlistName }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Generation failed');
  return data;
}

export async function logout() {
  await fetch(`${BASE}/auth/logout`, { credentials: 'include' });
}

export function loginUrl() {
  return `${BASE}/auth/login`;
}

export function fmtDuration(ms) {
  const totalSec = Math.round(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
