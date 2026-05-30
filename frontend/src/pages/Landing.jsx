import React from 'react';
import { loginUrl } from '../utils/api';

const ACTIVITY_PREVIEWS = [
  { emoji: '🏃', label: 'Running', bpm: '140–175 BPM' },
  { emoji: '📚', label: 'Studying', bpm: '60–100 BPM' },
  { emoji: '🧘', label: 'Yoga', bpm: '60–95 BPM' },
  { emoji: '💪', label: 'Gym', bpm: '120–160 BPM' },
  { emoji: '😴', label: 'Sleeping', bpm: '40–65 BPM' },
  { emoji: '🚴', label: 'Cycling', bpm: '130–170 BPM' },
];

export default function Landing() {
  return (
    <div style={styles.page}>
      {/* Ambient blobs */}
      <div style={styles.blob1} />
      <div style={styles.blob2} />

      <div style={styles.container}>
        {/* Logo */}
        <div style={styles.logo}>
          <WaveIcon />
          <span style={styles.logoText}>MoodQueue</span>
        </div>

        {/* Hero */}
        <div style={styles.hero}>
          <div style={styles.badge}>Your day. Your soundtrack.</div>
          <h1 style={styles.headline}>
            Playlists that<br />
            <span style={styles.accent}>move with you</span>
          </h1>
          <p style={styles.sub}>
            Input your schedule, connect Spotify, and get a perfectly timed playlist
            built from your taste — matched to the BPM of each activity.
          </p>

          <button
            style={styles.loginBtn}
            onClick={() => window.location.href = loginUrl()}
            onMouseEnter={e => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 40px rgba(29,185,84,0.5)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(29,185,84,0.3)';
            }}
          >
            <SpotifyIcon />
            Continue with Spotify
          </button>
          <p style={styles.hint}>Free — no credit card needed</p>
        </div>

        {/* Activity pills */}
        <div style={styles.pillGrid}>
          {ACTIVITY_PREVIEWS.map((a) => (
            <div key={a.label} style={styles.pill}>
              <span style={styles.pillEmoji}>{a.emoji}</span>
              <div>
                <div style={styles.pillLabel}>{a.label}</div>
                <div style={styles.pillBpm}>{a.bpm}</div>
              </div>
            </div>
          ))}
        </div>

        {/* How it works */}
        <div style={styles.steps}>
          {[
            { n: '01', title: 'Log in', desc: 'Connect your Spotify account securely' },
            { n: '02', title: 'Plan your day', desc: 'Add activities and their durations' },
            { n: '03', title: 'Get your playlist', desc: 'We match your taste to the right BPM and build it live' },
          ].map(s => (
            <div key={s.n} style={styles.step}>
              <div style={styles.stepNum}>{s.n}</div>
              <div style={styles.stepTitle}>{s.title}</div>
              <div style={styles.stepDesc}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WaveIcon() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 20 }}>
      {[0.6, 1, 0.75, 0.9, 0.5].map((h, i) => (
        <div key={i} style={{
          width: 3, borderRadius: 2,
          background: 'var(--green)',
          height: `${h * 20}px`,
          animation: `waveBar 1.2s ease-in-out ${i * 0.15}s infinite`,
        }} />
      ))}
    </div>
  );
}

function SpotifyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
    </svg>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
    position: 'relative',
    overflow: 'hidden',
  },
  blob1: {
    position: 'fixed', top: '-20%', right: '-10%',
    width: 600, height: 600, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(29,185,84,0.12) 0%, transparent 70%)',
    pointerEvents: 'none', animation: 'float 8s ease-in-out infinite',
  },
  blob2: {
    position: 'fixed', bottom: '-20%', left: '-10%',
    width: 500, height: 500, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(29,185,84,0.07) 0%, transparent 70%)',
    pointerEvents: 'none', animation: 'float 10s ease-in-out 2s infinite',
  },
  container: {
    maxWidth: 720, width: '100%', margin: '0 auto',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 48,
    animation: 'fadeUp 0.6s ease both',
  },
  logo: {
    display: 'flex', alignItems: 'center', gap: 10,
  },
  logoText: {
    fontFamily: 'var(--font-display)',
    fontWeight: 800, fontSize: 22, letterSpacing: '-0.5px',
    color: 'var(--white)',
  },
  hero: {
    textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
  },
  badge: {
    display: 'inline-block',
    background: 'var(--green-dim)',
    border: '1px solid rgba(29,185,84,0.25)',
    color: 'var(--green)',
    borderRadius: 100, padding: '6px 16px',
    fontSize: 13, fontWeight: 500, letterSpacing: '0.02em',
  },
  headline: {
    fontFamily: 'var(--font-display)',
    fontWeight: 800, fontSize: 'clamp(40px, 8vw, 72px)',
    lineHeight: 1.05, letterSpacing: '-2px',
    color: 'var(--white)',
  },
  accent: { color: 'var(--green)' },
  sub: {
    color: 'var(--white-60)', fontSize: 17, lineHeight: 1.7,
    maxWidth: 480,
  },
  loginBtn: {
    display: 'flex', alignItems: 'center', gap: 12,
    background: 'var(--green)', color: 'white',
    padding: '16px 36px', borderRadius: 100,
    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16,
    boxShadow: '0 4px 20px rgba(29,185,84,0.3)',
    transition: 'all 0.2s ease', marginTop: 8,
  },
  hint: { color: 'var(--white-30)', fontSize: 13 },
  pillGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, width: '100%',
  },
  pill: {
    display: 'flex', alignItems: 'center', gap: 12,
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)', padding: '14px 16px',
  },
  pillEmoji: { fontSize: 24 },
  pillLabel: { fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 14 },
  pillBpm: { color: 'var(--green)', fontSize: 12, fontWeight: 500, marginTop: 2 },
  steps: {
    display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, width: '100%',
  },
  step: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: 24,
    display: 'flex', flexDirection: 'column', gap: 8,
  },
  stepNum: {
    fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 28,
    color: 'var(--green)', letterSpacing: '-1px',
  },
  stepTitle: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 },
  stepDesc: { color: 'var(--white-60)', fontSize: 14, lineHeight: 1.5 },
};
