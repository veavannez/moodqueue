import React, { useState, useEffect, useRef } from 'react';
import { getActivities, generatePlaylist, fmtDuration, loginUrl } from '../utils/api';

const EMOJIS = {
  sleeping: '😴', meditating: '🧘', studying: '📚', working: '💻',
  walking: '🚶', yoga: '🧘', cooking: '🍳', commuting: '🚇',
  gym: '💪', running: '🏃', cycling: '🚴', dancing: '💃',
  partying: '🎉', custom: '✨',
};

const BPM_RANGES = {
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

export default function IpodClassic({ user, onLogout, onPlaylistGenerated }) {
  const [screen, setScreen] = useState('MAIN'); // MAIN, CREATE_SCHEDULE, ADD_ACTIVITY, BPM_REF, ABOUT, GENERATING, RESULT, TRACKS, NOW_PLAYING
  const [menuIndex, setMenuIndex] = useState(0);
  const [activities, setActivities] = useState([
    { id: 1, type: 'studying', label: 'Study session', duration: 45 },
    { id: 2, type: 'gym', label: 'Workout', duration: 30 },
  ]);
  const [newActivity, setNewActivity] = useState({ type: 'working', duration: 30, label: '' });
  const [playlistName, setPlaylistName] = useState('');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [activeTrack, setActiveTrack] = useState(null);
  const [trackProgress, setTrackProgress] = useState(30); // percentage
  const [isPlaying, setIsPlaying] = useState(true);

  const wheelRef = useRef(null);
  const isDragging = useRef(false);
  const prevAngle = useRef(0);
  const dragAccumulator = useRef(0);

  // Time formatting for Now Playing screen
  const [timeText, setTimeText] = useState('0:00');

  useEffect(() => {
    let timer;
    if (isPlaying && screen === 'NOW_PLAYING') {
      timer = setInterval(() => {
        setTrackProgress(prev => {
          if (prev >= 100) return 0;
          return prev + 0.5;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, screen]);

  // Set time text based on progress
  useEffect(() => {
    if (activeTrack) {
      const totalSec = Math.round(activeTrack.duration_ms / 1000);
      const currentSec = Math.round((trackProgress / 100) * totalSec);
      const fmt = (s) => {
        const m = Math.floor(s / 60);
        const r = s % 60;
        return `${m}:${r < 10 ? '0' : ''}${r}`;
      };
      setTimeText(`${fmt(currentSec)} / ${fmt(totalSec)}`);
    }
  }, [trackProgress, activeTrack]);

  // Define screen menus and layouts dynamically
  const getMenuItems = () => {
    switch (screen) {
      case 'MAIN':
        return [
          { label: '🎵 Create Schedule', action: () => { setScreen('CREATE_SCHEDULE'); setMenuIndex(0); } },
          { label: '⚡ BPM Reference', action: () => { setScreen('BPM_REF'); setMenuIndex(0); } },
          { label: user ? '👤 Spotify: ' + user.name : '🔑 Connect Spotify', action: () => { if (!user) window.location.href = loginUrl(); } },
          ...(user ? [{ label: '🚪 Log Out', action: onLogout }] : []),
          { label: 'ℹ️ About MoodQueue', action: () => { setScreen('ABOUT'); setMenuIndex(0); } }
        ];
      case 'CREATE_SCHEDULE':
        return [
          ...activities.map(a => ({
            label: `${EMOJIS[a.type]} ${a.label || a.type} (${a.duration}m)`,
            action: () => { } // Clicking lists does nothing or we could delete
          })),
          { label: '➕ Add Activity', action: () => { setScreen('ADD_ACTIVITY'); setMenuIndex(0); } },
          { label: `🚀 Generate (${activities.reduce((s, a) => s + a.duration, 0)}m total)`, action: handleGenerate },
          { label: '🗑️ Clear Schedule', action: () => setActivities([]) },
          { label: '◀ Back to Menu', action: () => { setScreen('MAIN'); setMenuIndex(0); } }
        ];
      case 'BPM_REF':
        return [
          ...Object.entries(BPM_RANGES).map(([key, val]) => ({
            label: `${EMOJIS[key]} ${val.label}: ${val.min}-${val.max} BPM`,
            action: () => { }
          })),
          { label: '◀ Back', action: () => { setScreen('MAIN'); setMenuIndex(0); } }
        ];
      case 'ADD_ACTIVITY':
        return [
          { label: `Type: ${newActivity.type.toUpperCase()}`, action: () => { setScreen('SELECT_TYPE'); setMenuIndex(0); } },
          { label: `Duration: ${newActivity.duration} min`, action: () => { setScreen('SELECT_DURATION'); setMenuIndex(0); } },
          {
            label: `Label: ${newActivity.label || '(Default)'}`, action: () => {
              const val = prompt("Enter custom label:", newActivity.label);
              if (val !== null) setNewActivity(prev => ({ ...prev, label: val }));
            }
          },
          {
            label: '💾 Save Activity', action: () => {
              setActivities(prev => [...prev, { ...newActivity, id: Date.now() }]);
              setScreen('CREATE_SCHEDULE');
              setMenuIndex(0);
            }
          },
          { label: '❌ Cancel', action: () => { setScreen('CREATE_SCHEDULE'); setMenuIndex(0); } }
        ];
      case 'SELECT_TYPE':
        return [
          ...Object.keys(BPM_RANGES).map(key => ({
            label: `${EMOJIS[key]} ${key.toUpperCase()}`,
            action: () => {
              setNewActivity(prev => ({ ...prev, type: key }));
              setScreen('ADD_ACTIVITY');
              setMenuIndex(0);
            }
          })),
          { label: '◀ Cancel', action: () => { setScreen('ADD_ACTIVITY'); setMenuIndex(0); } }
        ];
      case 'SELECT_DURATION':
        return [
          ...[5, 10, 15, 20, 30, 45, 60, 90, 120, 180].map(mins => ({
            label: `${mins} Minutes`,
            action: () => {
              setNewActivity(prev => ({ ...prev, duration: mins }));
              setScreen('ADD_ACTIVITY');
              setMenuIndex(1);
            }
          })),
          { label: '◀ Cancel', action: () => { setScreen('ADD_ACTIVITY'); setMenuIndex(1); } }
        ];
      case 'RESULT':
        return [
          { label: '🟢 Open in Spotify App', action: () => window.open(result.playlist.url, '_blank') },
          { label: '🎶 View Generated Tracks', action: () => { setScreen('TRACKS'); setMenuIndex(0); } },
          { label: '↺ Create New Schedule', action: () => { setScreen('CREATE_SCHEDULE'); setMenuIndex(0); } },
          { label: '◀ Back to Main Menu', action: () => { setScreen('MAIN'); setMenuIndex(0); } }
        ];
      case 'TRACKS':
        return [
          ...result.breakdown.flatMap(act => act.tracks.map(t => ({
            label: `${t.name.substring(0, 15)}.. - ${t.bpm} BPM`,
            action: () => {
              setActiveTrack(t);
              setTrackProgress(0);
              setIsPlaying(true);
              setScreen('NOW_PLAYING');
            }
          }))),
          { label: '◀ Back', action: () => { setScreen('RESULT'); setMenuIndex(0); } }
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();

  // Keyboard navigation for iPod
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (screen === 'GENERATING') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMenuIndex(prev => (prev + 1) % Math.max(1, menuItems.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMenuIndex(prev => (prev - 1 + menuItems.length) % Math.max(1, menuItems.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSelect();
      } else if (e.key === 'Backspace' || e.key === 'Escape') {
        e.preventDefault();
        handleMenuBack();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, menuItems, newActivity, activities]);

  // Click Wheel Scroll Handler
  const handleWheelStart = (e) => {
    isDragging.current = true;
    const rect = wheelRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    prevAngle.current = Math.atan2(clientY - centerY, clientX - centerX);
    dragAccumulator.current = 0;
  };

  const handleWheelMove = (e) => {
    if (!isDragging.current) return;
    const rect = wheelRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    const angle = Math.atan2(clientY - centerY, clientX - centerX);

    let diff = angle - prevAngle.current;
    // Handle wrapping around -PI to PI
    if (diff > Math.PI) diff -= 2 * Math.PI;
    if (diff < -Math.PI) diff += 2 * Math.PI;

    dragAccumulator.current += diff;
    prevAngle.current = angle;

    const threshold = 0.25; // scroll speed threshold
    if (dragAccumulator.current > threshold) {
      setMenuIndex(prev => (prev + 1) % Math.max(1, menuItems.length));
      dragAccumulator.current = 0;
    } else if (dragAccumulator.current < -threshold) {
      setMenuIndex(prev => (prev - 1 + menuItems.length) % Math.max(1, menuItems.length));
      dragAccumulator.current = 0;
    }
  };

  const handleWheelEnd = () => {
    isDragging.current = false;
  };

  // Connect touch events as well
  useEffect(() => {
    const handleGlobalMove = (e) => handleWheelMove(e);
    const handleGlobalEnd = () => handleWheelEnd();
    window.addEventListener('mousemove', handleGlobalMove);
    window.addEventListener('mouseup', handleGlobalEnd);
    window.addEventListener('touchmove', handleGlobalMove);
    window.addEventListener('touchend', handleGlobalEnd);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMove);
      window.removeEventListener('mouseup', handleGlobalEnd);
      window.removeEventListener('touchmove', handleGlobalMove);
      window.removeEventListener('touchend', handleGlobalEnd);
    };
  }, [menuItems]);

  const handleSelect = () => {
    if (screen === 'NOW_PLAYING') return;
    if (screen === 'ABOUT') { setScreen('MAIN'); return; }
    if (menuItems[menuIndex] && menuItems[menuIndex].action) {
      menuItems[menuIndex].action();
    }
  };

  const handleMenuBack = () => {
    setError('');
    if (screen === 'CREATE_SCHEDULE' || screen === 'BPM_REF' || screen === 'ABOUT') {
      setScreen('MAIN');
      setMenuIndex(0);
    } else if (screen === 'ADD_ACTIVITY') {
      setScreen('CREATE_SCHEDULE');
      setMenuIndex(0);
    } else if (screen === 'SELECT_TYPE' || screen === 'SELECT_DURATION') {
      setScreen('ADD_ACTIVITY');
      setMenuIndex(0);
    } else if (screen === 'RESULT') {
      setScreen('CREATE_SCHEDULE');
      setMenuIndex(0);
    } else if (screen === 'TRACKS') {
      setScreen('RESULT');
      setMenuIndex(1);
    } else if (screen === 'NOW_PLAYING') {
      setScreen('TRACKS');
      setMenuIndex(0);
    }
  };

  const handleGenerate = async () => {
    if (!user) {
      return setError('Spotify authentication required to generate playlists!');
    }
    if (!activities.length) {
      return setError('Add at least one activity first!');
    }
    setError('');
    setScreen('GENERATING');
    setGenerating(true);
    try {
      const payload = activities.map(a => ({
        type: a.type,
        duration: Number(a.duration),
        label: a.label || a.type.charAt(0).toUpperCase() + a.type.slice(1),
      }));
      const data = await generatePlaylist(payload, playlistName || "iPod MoodQueue Mix");
      if (onPlaylistGenerated) onPlaylistGenerated();
      setResult(data);
      setScreen('RESULT');
      setMenuIndex(0);
    } catch (e) {
      setError(e.message || 'Generation failed');
      setScreen('CREATE_SCHEDULE');
      setMenuIndex(0);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div style={styles.remoteLayout}>
      <div style={styles.ipodFrame}>
        {/* Aluminum Silver Casing */}
        <div style={styles.ipodBody}>
        {/* Fine gloss metallic highlight reflections */}
        <div style={styles.glossOverlay} />

        {/* LCD Screen Container */}
        <div style={styles.screenBezel}>
          <div style={styles.lcdScreen}>
            {/* Screen Header Status Bar */}
            <div style={styles.screenHeader}>
              <span style={styles.headerTitle}>MoodQueue</span>
              <div style={styles.headerStatus}>
                {user && <span style={styles.headerUser}>⚡ {user.name.substring(0, 10)}</span>}
                <div style={styles.batteryIcon}>
                  <div style={styles.batteryFill} />
                </div>
              </div>
            </div>

            {/* Screen Content */}
            <div style={styles.screenBody}>
              {error && (
                <div style={styles.screenError}>
                  <div style={{ fontWeight: 'bold' }}>⚠️ ERROR</div>
                  <div style={{ fontSize: 10 }}>{error.substring(0, 60)}</div>
                  <button style={styles.errorDismiss} onClick={() => setError('')}>Dismiss</button>
                </div>
              )}

              {screen === 'GENERATING' && (
                <div style={styles.generatingScreen}>
                  <div style={styles.loaderIcon}>🔄</div>
                  <div style={styles.loaderTitle}>Syncing...</div>
                  <p style={styles.loaderDesc}>Matching Spotify tracks to schedule BPMs</p>
                  <div style={styles.progressBar}>
                    <div style={styles.progressFillAnim} />
                  </div>
                </div>
              )}

              {screen === 'ABOUT' && (
                <div style={styles.aboutScreen}>
                  <div style={styles.aboutTitle}>🎵 MoodQueue</div>
                  <p style={styles.aboutText}>
                    Generate playlists that perfectly match your day's tempo.
                    Input your schedule (Running, Sleeping, Meditating, Studying),
                    and we'll build a BPM-matched custom mix from your top tracks!
                  </p>
                  <div style={styles.aboutFooter}>Click MENU to return</div>
                </div>
              )}

              {screen === 'NOW_PLAYING' && activeTrack && (
                <div style={styles.nowPlayingScreen}>
                  {/* Track Info */}
                  <div style={styles.npHeader}>Now Playing</div>
                  <div style={styles.npLayout}>
                    {activeTrack.image ? (
                      <img src={activeTrack.image} alt={activeTrack.album} style={styles.npAlbumArt} />
                    ) : (
                      <div style={styles.npAlbumPlaceholder}>💿</div>
                    )}
                    <div style={styles.npInfo}>
                      <div style={styles.npTitle}>{activeTrack.name}</div>
                      <div style={styles.npArtist}>{activeTrack.artist}</div>
                      <div style={styles.npBpm}>{activeTrack.bpm} BPM</div>
                    </div>
                  </div>
                  {/* Progress Slider */}
                  <div style={styles.npTimeRow}>
                    <span style={{ fontSize: 10 }}>{timeText.split(' / ')[0]}</span>
                    <div style={styles.npSlider}>
                      <div style={{ ...styles.npSliderFill, width: `${trackProgress}%` }} />
                    </div>
                    <span style={{ fontSize: 10 }}>{timeText.split(' / ')[1]}</span>
                  </div>
                  {styles.playbackNote && <div style={styles.playbackNote}>{isPlaying ? '▶ Playing' : '⏸ Paused'}</div>}
                </div>
              )}

              {/* Standard List Menus */}
              {['MAIN', 'CREATE_SCHEDULE', 'BPM_REF', 'ADD_ACTIVITY', 'SELECT_TYPE', 'SELECT_DURATION', 'RESULT', 'TRACKS'].includes(screen) && !error && (
                <div style={styles.menuList}>
                  {screen === 'CREATE_SCHEDULE' && (
                    <div style={styles.listHeader}>My Schedule</div>
                  )}
                  {screen === 'RESULT' && result && (
                    <div style={styles.listHeaderSuccess}>
                      🎉 Sync Complete!
                      <div style={{ fontSize: 9, fontWeight: 'normal', color: '#555' }}>
                        {result.playlist.totalTracks} tracks ({fmtDuration(result.playlist.totalDurationMs)})
                      </div>
                    </div>
                  )}
                  {screen === 'TRACKS' && (
                    <div style={styles.listHeader}>Tracklist</div>
                  )}

                  {menuItems.map((item, idx) => {
                    const isSelected = idx === menuIndex;
                    return (
                      <div
                        key={idx}
                        style={{
                          ...styles.menuItem,
                          ...(isSelected ? styles.menuItemActive : {})
                        }}
                        onClick={() => {
                          setMenuIndex(idx);
                          item.action();
                        }}
                      >
                        <span style={styles.itemLabel}>{item.label}</span>
                        <span style={{ fontSize: 12 }}>{isSelected ? '▶' : '❯'}</span>
                      </div>
                    );
                  })}
                  {menuItems.length === 0 && (
                    <div style={styles.emptyList}>No Items</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Gray iPod Click Wheel */}
        <div style={styles.wheelOuter}>
          <div
            ref={wheelRef}
            style={styles.clickWheel}
            onMouseDown={handleWheelStart}
            onTouchStart={handleWheelStart}
          >
            {/* Top Button: MENU */}
            <button style={styles.wheelBtnMenu} onClick={handleMenuBack}>
              MENU
            </button>

            {/* Left Button: PREV */}
            <button style={styles.wheelBtnPrev} onClick={() => {
              if (screen === 'NOW_PLAYING') {
                setTrackProgress(0);
              }
            }}>
              ⏮
            </button>

            {/* Right Button: NEXT */}
            <button style={styles.wheelBtnNext} onClick={() => {
              if (screen === 'NOW_PLAYING' && result) {
                // Change to next random track in list
                const all = result.breakdown.flatMap(act => act.tracks);
                const next = all[Math.floor(Math.random() * all.length)];
                if (next) {
                  setActiveTrack(next);
                  setTrackProgress(0);
                }
              }
            }}>
              ⏭
            </button>

            {/* Bottom Button: PLAY/PAUSE */}
            <button style={styles.wheelBtnPlay} onClick={() => {
              if (screen === 'NOW_PLAYING') {
                setIsPlaying(!isPlaying);
              } else if (screen === 'CREATE_SCHEDULE') {
                handleGenerate();
              }
            }}>
              ⏯
            </button>

            {/* Center Recessed Metallic Select Button */}
            <div style={styles.selectBtn} onClick={handleSelect} />
          </div>
        </div>
      </div>
      </div>

      {/* SIDE DASHBOARD - explicitly showing Create Schedule contents */}
      <div style={styles.dashboardContainer}>
        <div style={{ ...styles.screenBezel, height: 460, width: '100%', borderRadius: 24, border: '12px solid #1a1a1a', minWidth: 600 }}>
          <div style={{...styles.lcdScreen, borderRadius: 12}}>
            {/* Screen Header Status Bar */}
            <div style={{...styles.screenHeader, height: 48, fontSize: 16, padding: '0 16px', background: 'linear-gradient(to bottom, #bfeaff, #66b3f0)'}}>
              <span style={{...styles.headerTitle, fontSize: 16}}>MoodQueue - Dashboard</span>
              <div style={styles.headerStatus}>
                {user && <span style={{...styles.headerUser, fontSize: 14}}>⚡ {user.name.substring(0, 10)}</span>}
                <div style={{...styles.batteryIcon, width: 24, height: 12, borderRadius: 2, padding: 1}}>
                  <div style={styles.batteryFill} />
                </div>
              </div>
            </div>

            {/* Screen Content statically showing Create Schedule items */}
            <div style={{...styles.screenBody, padding: '8px 0'}}>
              <div style={{...styles.listHeader, fontSize: 18, borderBottom: '2px solid #5fa6d6', background: 'transparent', padding: '8px 16px', marginBottom: '8px'}}>
                Create Schedule
              </div>
              
              <div style={styles.menuList}>
                {(() => {
                  const scheduleItems = [
                    ...activities.map(a => ({
                      label: `${EMOJIS[a.type] || '✨'} ${a.label || a.type} (${a.duration}m)`
                    })),
                    { label: '➕ Add Activity' },
                    { label: `🚀 Generate (${activities.reduce((s, a) => s + a.duration, 0)}m total)` },
                    { label: '🗑️ Clear Schedule' },
                    { label: '◀ Back to Menu' }
                  ];

                  return scheduleItems.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        ...styles.menuItem,
                        height: 48,
                        fontSize: 20,
                        padding: '0 24px',
                        fontWeight: 'bold',
                        borderBottom: '1px solid rgba(10, 25, 64, 0.08)'
                      }}
                    >
                      <span style={styles.itemLabel}>{item.label}</span>
                      <span style={{ fontSize: 20, color: 'rgba(10, 25, 64, 0.4)' }}>❯</span>
                    </div>
                  ));
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Styling details to build the gorgeous iPod Classic in high-fidelity
const styles = {
  remoteLayout: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '80px',
    width: '100%',
    minWidth: 0,
    padding: '40px',
  },
  dashboardContainer: {
    'flex': '0 1 500px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ipodFrame: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px 0',
    'flex': '0 1 auto',
  },
  ipodBody: {
    width: 380,
    height: 610,
    background: 'linear-gradient(135deg, #f2f2f2 0%, #ffffff 50%, #dcdcdc 100%)', // White-Silvery aluminum body
    borderRadius: 38,
    boxShadow: `
      0 20px 50px rgba(0,0,0,0.4),
      inset 0 2px 2px rgba(255,255,255,0.8),
      inset 0 -4px 8px rgba(0,0,0,0.15)
    `,
    padding: 24,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    border: '2px solid #b8b8b8',
    userSelect: 'none',
  },
  glossOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 36,
    background: 'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 60%)',
    pointerEvents: 'none',
  },
  screenBezel: {
    width: '100%',
    height: 230,
    background: '#151515', // Original dark screen bezel
    borderRadius: 12,
    border: '4px solid #1a1a1a',
    boxShadow: 'inset 0 3px 6px rgba(0,0,0,0.8)',
    padding: 6,
    display: 'flex',
    flexDirection: 'column',
  },
  lcdScreen: {
    width: '100%',
    height: '100%',
    background: 'linear-gradient(to bottom, #e3f5ff 0%, #a3dcff 100%)', // Glowing backlit digital quartz blue screen
    borderRadius: 6,
    border: '1px solid #4a8ca6',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'var(--font-mono)', // Monospace retro-futuristic digital lettering
    color: '#0a2540', // High contrast deep space-blue text
  },
  screenHeader: {
    height: 24,
    background: 'linear-gradient(to bottom, #bfeaff, #86cdff)',
    borderBottom: '1px solid #5fa6d6',
    padding: '0 8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: 10,
    fontWeight: 'bold',
  },
  headerTitle: {
    color: '#0a2540',
    letterSpacing: '0.5px',
  },
  headerStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  headerUser: {
    fontSize: 9,
    color: '#0077ff', // Royal Blue profile name
    fontWeight: 'bold',
  },
  batteryIcon: {
    width: 16,
    height: 8,
    border: '1px solid #0a2540',
    borderRadius: 1,
    position: 'relative',
    padding: 0.5,
  },
  batteryFill: {
    width: '80%',
    height: '100%',
    background: '#0a2540',
  },
  screenBody: {
    flex: 1,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'hidden',
    position: 'relative',
  },
  menuList: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    height: '100%',
    overflowY: 'auto',
  },
  listHeader: {
    fontSize: 11,
    fontWeight: 'bold',
    background: '#86cdff',
    padding: '4px 8px',
    borderBottom: '1px solid #5fa6d6',
    color: '#0a2540',
  },
  listHeaderSuccess: {
    fontSize: 11,
    fontWeight: 'bold',
    background: '#cceeff',
    padding: '4px 8px',
    borderBottom: '1px solid #86cdff',
    textAlign: 'center',
    color: '#003d73',
  },
  menuItem: {
    height: 26,
    padding: '0 8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: 11.5,
    borderBottom: '1px solid rgba(10, 25, 64, 0.12)',
    cursor: 'pointer',
    color: '#0a2540',
  },
  menuItemActive: {
    background: 'linear-gradient(to bottom, #0077ff 0%, #0055cc 100%)', // Retro active electric blue select bar
    color: 'white',
    borderBottom: '1px solid #0044aa',
  },
  itemLabel: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '90%',
  },
  emptyList: {
    padding: 20,
    textAlign: 'center',
    color: '#2d4866',
    fontSize: 12,
  },
  screenError: {
    padding: 10,
    textAlign: 'center',
    background: '#e8f5ff',
    color: '#004080',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  errorDismiss: {
    padding: '4px 12px',
    borderRadius: 4,
    background: '#0077ff',
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  generatingScreen: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    background: '#f0f8ff',
    gap: 8,
    padding: 15,
    textAlign: 'center',
  },
  loaderIcon: {
    fontSize: 32,
    animation: 'spin 1.5s linear infinite',
  },
  loaderTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0077ff',
  },
  loaderDesc: {
    fontSize: 9,
    color: '#3d5e80',
    lineHeight: 1.3,
  },
  progressBar: {
    width: '80%',
    height: 10,
    background: '#d4ebfc',
    borderRadius: 5,
    overflow: 'hidden',
    marginTop: 4,
    border: '1px solid #a3dcff',
  },
  progressFillAnim: {
    width: '100%',
    height: '100%',
    background: 'linear-gradient(90deg, #0077ff 0%, #00f0ff 50%, #0077ff 100%)',
    backgroundSize: '200% 100%',
    animation: 'progressMove 2s linear infinite',
  },
  aboutScreen: {
    padding: 12,
    fontSize: 10.5,
    lineHeight: 1.4,
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    height: '100%',
    background: '#f0f8ff',
  },
  aboutTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0077ff',
    borderBottom: '1px solid #a3dcff',
    paddingBottom: 4,
  },
  aboutText: {
    color: '#244260',
    textAlign: 'left',
  },
  aboutFooter: {
    fontWeight: 'bold',
    color: '#0077ff',
    fontSize: 9,
  },
  nowPlayingScreen: {
    padding: 12,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    height: '100%',
    background: 'linear-gradient(to bottom, #e3f5ff, #bfeaff)',
  },
  npHeader: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#244260',
    borderBottom: '1px solid #a3dcff',
    paddingBottom: 2,
    textAlign: 'center',
  },
  npLayout: {
    display: 'flex',
    gap: 10,
    alignItems: 'center',
    margin: '8px 0',
  },
  npAlbumArt: {
    width: 60,
    height: 60,
    borderRadius: 4,
    border: '1px solid #a3dcff',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  npAlbumPlaceholder: {
    width: 60,
    height: 60,
    background: '#cceeff',
    borderRadius: 4,
    border: '1px solid #86cdff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 28,
  },
  npInfo: {
    flex: 1,
    minWidth: 0,
  },
  npTitle: {
    fontSize: 11.5,
    fontWeight: 'bold',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    color: '#0a2540',
  },
  npArtist: {
    fontSize: 10,
    color: '#2d4866',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    marginTop: 2,
  },
  npBpm: {
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#0077ff',
    marginTop: 2,
  },
  npTimeRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    fontSize: 9,
    color: '#2d4866',
  },
  npSlider: {
    flex: 1,
    height: 5,
    background: '#cceeff',
    borderRadius: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  npSliderFill: {
    height: '100%',
    background: '#0077ff',
  },
  playbackNote: {
    fontSize: 8.5,
    fontWeight: 'bold',
    color: '#0077ff',
    textAlign: 'center',
    marginTop: 4,
  },
  wheelOuter: {
    marginTop: 15,
    marginBottom: 5,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clickWheel: {
    width: 260,
    height: 260,
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #f2f2f2 0%, #eaeaea 100%)', // Iconic matching white/soft-gray plastic click wheel
    boxShadow: `
      0 6px 16px rgba(0,0,0,0.1),
      inset 0 2px 3px rgba(255,255,255,0.9),
      inset 0 -2px 3px rgba(0,0,0,0.05)
    `,
    position: 'relative',
    cursor: 'pointer',
    border: '1px solid #d4d4d4',
  },
  wheelBtnMenu: {
    position: 'absolute',
    top: 20, left: '50%',
    transform: 'translateX(-50%)',
    fontSize: 13, fontWeight: '800',
    color: '#555555', // Authentic grey legends
    cursor: 'pointer',
    background: 'none', border: 'none',
    letterSpacing: '1px',
  },
  wheelBtnPrev: {
    position: 'absolute',
    left: 20, top: '50%',
    transform: 'translateY(-50%)',
    fontSize: 16, fontWeight: '800',
    color: '#555555',
    cursor: 'pointer',
    background: 'none', border: 'none',
  },
  wheelBtnNext: {
    position: 'absolute',
    right: 20, top: '50%',
    transform: 'translateY(-50%)',
    fontSize: 16, fontWeight: '800',
    color: '#555555',
    cursor: 'pointer',
    background: 'none', border: 'none',
  },
  wheelBtnPlay: {
    position: 'absolute',
    bottom: 20, left: '50%',
    transform: 'translateX(-50%)',
    fontSize: 14, fontWeight: '800',
    color: '#555555',
    cursor: 'pointer',
    background: 'none', border: 'none',
  },
  selectBtn: {
    width: 92,
    height: 92,
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #ffffff 0%, #eaeaea 100%)', // Standard iconic matching white select button
    position: 'absolute',
    top: '50%', left: '50%',
    transform: 'translate(-50%, -50%)',
    boxShadow: `
      0 2px 4px rgba(0,0,0,0.1),
      inset 0 1px 2px rgba(255,255,255,0.8),
      inset 0 -1px 2px rgba(0,0,0,0.15)
    `,
    cursor: 'pointer',
    border: '1px solid #bfbfbf',
  },
};
