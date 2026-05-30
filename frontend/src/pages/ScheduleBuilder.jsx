import React, { useState, useEffect } from 'react';
import { getActivities, generatePlaylist, fmtDuration } from '../utils/api';

const ACTIVITY_EMOJIS = {
  sleeping: '😴', meditating: '🧘', studying: '📚', working: '💻',
  walking: '🚶', yoga: '🧘', cooking: '🍳', commuting: '🚇',
  gym: '💪', running: '🏃', cycling: '🚴', dancing: '💃',
  partying: '🎉', custom: '✨',
};

export default function ScheduleBuilder({ user, onLogout }) {
  const [activities, setActivities] = useState([]);
  const [activityTypes, setActivityTypes] = useState({});
  const [playlistName, setPlaylistName] = useState('');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [expandedActivity, setExpandedActivity] = useState(null);

  useEffect(() => {
    getActivities().then(setActivityTypes).catch(console.error);
  }, []);

  const addActivity = () => {
    setActivities(prev => [...prev, {
      id: Date.now(),
      type: 'working',
      label: '',
      duration: 30,
    }]);
  };

  const updateActivity = (id, field, value) => {
    setActivities(prev => prev.map(a => a.id === id ? { ...a, [field]: value } : a));
  };

  const removeActivity = (id) => {
    setActivities(prev => prev.filter(a => a.id !== id));
  };

  const totalMinutes = activities.reduce((s, a) => s + Number(a.duration), 0);

  const handleGenerate = async () => {
    if (!activities.length) return setError('Add at least one activity!');
    setError('');
    setGenerating(true);
    setResult(null);
    try {
      const payload = activities.map(a => ({
        type: a.type,
        duration: Number(a.duration),
        label: a.label || activityTypes[a.type]?.label || a.type,
      }));
      const data = await generatePlaylist(payload, playlistName);
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  };

  if (result) return <ResultView result={result} onReset={() => setResult(null)} activityTypes={activityTypes} />;

  return (
    <div style={styles.page}>
      <div style={styles.blob1} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <WaveIcon />
          <span style={styles.logoText}>MoodQueue</span>
        </div>
        <div style={styles.userRow}>
          {user?.image && <img src={user.image} alt={user.name} style={styles.avatar} />}
          <span style={styles.userName}>{user?.name}</span>
          <button style={styles.logoutBtn} onClick={onLogout}>Log out</button>
        </div>
      </header>

      <div style={styles.container}>
        {/* Page title */}
        <div style={styles.titleBlock}>
          <h1 style={styles.title}>Plan your day</h1>
          <p style={styles.subtitle}>Add your activities and we'll build the perfect soundtrack</p>
        </div>

        {/* Playlist name */}
        <div style={styles.card}>
          <label style={styles.label}>Playlist name <span style={styles.optional}>(optional)</span></label>
          <input
            style={styles.input}
            placeholder={`My ${new Date().toLocaleDateString('en-US', { weekday: 'long' })} Mix`}
            value={playlistName}
            onChange={e => setPlaylistName(e.target.value)}
          />
        </div>

        {/* Activities */}
        <div style={styles.activitiesSection}>
          <div style={styles.sectionHeader}>
            <span style={styles.sectionTitle}>Activities</span>
            {totalMinutes > 0 && (
              <span style={styles.totalBadge}>{Math.floor(totalMinutes / 60) > 0 ? `${Math.floor(totalMinutes / 60)}h ` : ''}{totalMinutes % 60}m total</span>
            )}
          </div>

          {activities.length === 0 && (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>🎵</div>
              <p style={styles.emptyText}>No activities yet. Add one to get started!</p>
            </div>
          )}

          <div style={styles.activityList}>
            {activities.map((activity, idx) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                idx={idx}
                activityTypes={activityTypes}
                expanded={expandedActivity === activity.id}
                onToggle={() => setExpandedActivity(expandedActivity === activity.id ? null : activity.id)}
                onUpdate={(field, val) => updateActivity(activity.id, field, val)}
                onRemove={() => removeActivity(activity.id)}
              />
            ))}
          </div>

          <button style={styles.addBtn} onClick={addActivity}>
            <span style={{ fontSize: 20 }}>+</span>
            Add activity
          </button>
        </div>

        {/* Error */}
        {error && <div style={styles.errorBox}>{error}</div>}

        {/* Generate */}
        <button
          style={{
            ...styles.generateBtn,
            opacity: activities.length === 0 || generating ? 0.5 : 1,
            cursor: activities.length === 0 || generating ? 'not-allowed' : 'pointer',
          }}
          onClick={handleGenerate}
          disabled={activities.length === 0 || generating}
          onMouseEnter={e => { if (activities.length > 0 && !generating) { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 40px rgba(29,185,84,0.5)'; } }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(29,185,84,0.3)'; }}
        >
          {generating ? (
            <>
              <Spinner /> Building your playlist…
            </>
          ) : (
            <>
              <SparkIcon />
              Generate playlist{activities.length > 0 ? ` (${activities.length} ${activities.length === 1 ? 'activity' : 'activities'})` : ''}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function ActivityCard({ activity, idx, activityTypes, expanded, onToggle, onUpdate, onRemove }) {
  const type = activityTypes[activity.type];
  const emoji = ACTIVITY_EMOJIS[activity.type] || '✨';

  return (
    <div style={{ ...styles.activityCard, animation: `fadeUp 0.3s ease ${idx * 0.05}s both` }}>
      <div style={styles.activityHeader} onClick={onToggle}>
        <div style={styles.activityLeft}>
          <span style={styles.activityEmoji}>{emoji}</span>
          <div>
            <div style={styles.activityName}>
              {activity.label || type?.label || activity.type}
            </div>
            <div style={styles.activityMeta}>
              {activity.duration} min · {type?.min}–{type?.max} BPM
            </div>
          </div>
        </div>
        <div style={styles.activityRight}>
          <button
            style={styles.removeBtn}
            onClick={e => { e.stopPropagation(); onRemove(); }}
          >×</button>
          <span style={{ color: 'var(--white-30)', fontSize: 12 }}>{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      {expanded && (
        <div style={styles.activityBody}>
          <div style={styles.fieldRow}>
            <div style={styles.field}>
              <label style={styles.fieldLabel}>Activity type</label>
              <select
                style={styles.select}
                value={activity.type}
                onChange={e => onUpdate('type', e.target.value)}
              >
                {Object.entries(activityTypes).map(([key, val]) => (
                  <option key={key} value={key}>{ACTIVITY_EMOJIS[key]} {val.label}</option>
                ))}
              </select>
            </div>
            <div style={styles.field}>
              <label style={styles.fieldLabel}>Duration (minutes)</label>
              <input
                style={styles.input}
                type="number" min="1" max="480"
                value={activity.duration}
                onChange={e => onUpdate('duration', e.target.value)}
              />
            </div>
          </div>
          <div style={styles.field}>
            <label style={styles.fieldLabel}>Custom label <span style={styles.optional}>(optional)</span></label>
            <input
              style={styles.input}
              placeholder={`e.g. "Morning run in the park"`}
              value={activity.label}
              onChange={e => onUpdate('label', e.target.value)}
            />
          </div>
          {type && (
            <div style={styles.bpmInfo}>
              <span style={styles.bpmDot} />
              Target BPM: <strong style={{ color: 'var(--green)' }}>{type.min}–{type.max}</strong> — tracks will be matched to this range from your Spotify history
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ResultView({ result, onReset, activityTypes }) {
  const [openSection, setOpenSection] = useState(0);
  const { playlist, breakdown } = result;

  return (
    <div style={styles.page}>
      <div style={styles.blob1} />
      <div style={styles.container}>

        {/* Success header */}
        <div style={styles.successHeader}>
          <div style={styles.successIcon}>🎉</div>
          <h1 style={styles.successTitle}>Your playlist is ready!</h1>
          <p style={styles.successSub}>
            <strong style={{ color: 'var(--white)' }}>{playlist.name}</strong>
            {' '}· {playlist.totalTracks} tracks · {fmtDuration(playlist.totalDurationMs)}
          </p>

          <div style={styles.resultActions}>
            <a
              href={playlist.url}
              target="_blank"
              rel="noopener noreferrer"
              style={styles.openSpotifyBtn}
            >
              <SpotifyIcon /> Open in Spotify
            </a>
            <button style={styles.resetBtn} onClick={onReset}>
              ↺ Build another
            </button>
          </div>
        </div>

        {/* Breakdown */}
        <div style={styles.breakdownSection}>
          <h2 style={styles.sectionTitle}>Activity breakdown</h2>
          {breakdown.map((activity, i) => (
            <div key={i} style={styles.breakdownCard}>
              <div
                style={styles.breakdownHeader}
                onClick={() => setOpenSection(openSection === i ? -1 : i)}
              >
                <div style={styles.activityLeft}>
                  <span style={styles.activityEmoji}>{ACTIVITY_EMOJIS[activity.type] || '✨'}</span>
                  <div>
                    <div style={styles.activityName}>{activity.label}</div>
                    <div style={styles.activityMeta}>
                      {activity.trackCount} tracks · {fmtDuration(activity.actualDurationMs)} · {activity.bpmRange.min}–{activity.bpmRange.max} BPM
                    </div>
                  </div>
                </div>
                <span style={{ color: 'var(--white-30)', fontSize: 12 }}>{openSection === i ? '▲' : '▼'}</span>
              </div>

              {openSection === i && (
                <div style={styles.trackList}>
                  {activity.tracks.map((track, j) => (
                    <div key={j} style={styles.trackItem}>
                      {track.image && <img src={track.image} alt={track.album} style={styles.trackImg} />}
                      <div style={styles.trackInfo}>
                        <div style={styles.trackName}>{track.name}</div>
                        <div style={styles.trackArtist}>{track.artist}</div>
                      </div>
                      <div style={styles.trackBpm}>{track.bpm} BPM</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

function WaveIcon() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 18 }}>
      {[0.6, 1, 0.75, 0.9, 0.5].map((h, i) => (
        <div key={i} style={{
          width: 3, borderRadius: 2, background: 'var(--green)',
          height: `${h * 18}px`,
          animation: `waveBar 1.2s ease-in-out ${i * 0.15}s infinite`,
        }} />
      ))}
    </div>
  );
}

function Spinner() {
  return <div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />;
}

function SparkIcon() {
  return <span style={{ fontSize: 18 }}>✦</span>;
}

function SpotifyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
    </svg>
  );
}

const styles = {
  page: { minHeight: '100vh', padding: '0 20px 60px', position: 'relative' },
  blob1: {
    position: 'fixed', top: '-10%', right: '-5%',
    width: 500, height: 500, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(29,185,84,0.08) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '20px 0', maxWidth: 720, margin: '0 auto',
    borderBottom: '1px solid var(--border)', marginBottom: 40,
  },
  logo: { display: 'flex', alignItems: 'center', gap: 10 },
  logoText: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20 },
  userRow: { display: 'flex', alignItems: 'center', gap: 10 },
  avatar: { width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' },
  userName: { color: 'var(--white-60)', fontSize: 14 },
  logoutBtn: {
    background: 'var(--surface2)', border: '1px solid var(--border)',
    color: 'var(--white-60)', padding: '6px 14px', borderRadius: 100, fontSize: 13,
    cursor: 'pointer',
  },
  container: { maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 },
  titleBlock: { animation: 'fadeUp 0.4s ease both' },
  title: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 36, letterSpacing: '-1px' },
  subtitle: { color: 'var(--white-60)', marginTop: 6 },
  card: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: 24,
    animation: 'fadeUp 0.4s ease 0.1s both',
  },
  label: { display: 'block', fontWeight: 500, marginBottom: 10, fontSize: 14 },
  optional: { color: 'var(--white-30)', fontWeight: 400 },
  input: {
    width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)', padding: '12px 16px', color: 'var(--white)',
    fontSize: 15, outline: 'none', transition: 'border-color var(--transition)',
  },
  activitiesSection: { display: 'flex', flexDirection: 'column', gap: 12, animation: 'fadeUp 0.4s ease 0.15s both' },
  sectionHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 },
  totalBadge: {
    background: 'var(--green-dim)', border: '1px solid rgba(29,185,84,0.25)',
    color: 'var(--green)', borderRadius: 100, padding: '4px 12px', fontSize: 13, fontWeight: 500,
  },
  emptyState: {
    background: 'var(--surface)', border: '1px dashed var(--border)',
    borderRadius: 'var(--radius)', padding: 40, textAlign: 'center',
  },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { color: 'var(--white-60)' },
  activityList: { display: 'flex', flexDirection: 'column', gap: 10 },
  activityCard: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', overflow: 'hidden',
  },
  activityHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '16px 20px', cursor: 'pointer',
  },
  activityLeft: { display: 'flex', alignItems: 'center', gap: 14 },
  activityEmoji: { fontSize: 28 },
  activityName: { fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15 },
  activityMeta: { color: 'var(--green)', fontSize: 13, marginTop: 2 },
  activityRight: { display: 'flex', alignItems: 'center', gap: 12 },
  removeBtn: {
    width: 28, height: 28, borderRadius: '50%',
    background: 'var(--surface3)', color: 'var(--white-60)',
    fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer',
  },
  activityBody: {
    padding: '0 20px 20px', borderTop: '1px solid var(--border)',
    display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 16,
  },
  fieldRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
  field: { display: 'flex', flexDirection: 'column', gap: 8 },
  fieldLabel: { fontSize: 13, color: 'var(--white-60)', fontWeight: 500 },
  select: {
    background: 'var(--surface2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)', padding: '12px 16px', color: 'var(--white)',
    fontSize: 15, outline: 'none',
  },
  bpmInfo: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: 'var(--green-dim)', border: '1px solid rgba(29,185,84,0.2)',
    borderRadius: 'var(--radius-sm)', padding: '10px 14px',
    fontSize: 13, color: 'var(--white-60)',
  },
  bpmDot: { width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', flexShrink: 0 },
  addBtn: {
    display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center',
    border: '1px dashed var(--border)', borderRadius: 'var(--radius)',
    padding: '16px', color: 'var(--white-60)',
    fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15,
    cursor: 'pointer', transition: 'all var(--transition)',
    background: 'transparent',
  },
  errorBox: {
    background: 'rgba(255,80,80,0.1)', border: '1px solid rgba(255,80,80,0.3)',
    borderRadius: 'var(--radius-sm)', padding: '14px 18px',
    color: '#ff6b6b', fontSize: 14,
  },
  generateBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
    background: 'var(--green)', color: 'white',
    padding: '18px 40px', borderRadius: 100,
    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17,
    boxShadow: '0 4px 20px rgba(29,185,84,0.3)',
    transition: 'all 0.2s ease', alignSelf: 'center',
    animation: 'fadeUp 0.4s ease 0.2s both',
  },
  // Result styles
  successHeader: {
    textAlign: 'center', padding: '60px 20px 40px',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
    animation: 'fadeUp 0.5s ease both',
  },
  successIcon: { fontSize: 56 },
  successTitle: { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 40, letterSpacing: '-1.5px' },
  successSub: { color: 'var(--white-60)', fontSize: 16 },
  resultActions: { display: 'flex', gap: 12, marginTop: 8 },
  openSpotifyBtn: {
    display: 'flex', alignItems: 'center', gap: 10,
    background: 'var(--green)', color: 'white', textDecoration: 'none',
    padding: '14px 28px', borderRadius: 100,
    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15,
  },
  resetBtn: {
    background: 'var(--surface2)', border: '1px solid var(--border)',
    color: 'var(--white-60)', padding: '14px 24px', borderRadius: 100,
    fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15, cursor: 'pointer',
  },
  breakdownSection: { display: 'flex', flexDirection: 'column', gap: 12, animation: 'fadeUp 0.5s ease 0.1s both' },
  breakdownCard: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', overflow: 'hidden',
  },
  breakdownHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '18px 20px', cursor: 'pointer',
  },
  trackList: { borderTop: '1px solid var(--border)', maxHeight: 320, overflowY: 'auto' },
  trackItem: {
    display: 'flex', alignItems: 'center', gap: 14,
    padding: '12px 20px', borderBottom: '1px solid var(--border)',
  },
  trackImg: { width: 44, height: 44, borderRadius: 8, objectFit: 'cover', flexShrink: 0 },
  trackInfo: { flex: 1, minWidth: 0 },
  trackName: { fontWeight: 500, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  trackArtist: { color: 'var(--white-60)', fontSize: 13, marginTop: 2 },
  trackBpm: { color: 'var(--green)', fontSize: 13, fontWeight: 600, flexShrink: 0 },
};
