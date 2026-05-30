import React, { useState, useEffect } from 'react';
import IpodClassic from './components/IpodClassic';
import BackgroundRetroMusic from './components/BackgroundRetroMusic';
import { checkAuth, getMe, logout, loginUrl } from './utils/api';

const ACTIVITY_EMOJIS = {
  studying: '📚', working: '💻', gym: '🏋', running: '🏃',
  walking: '🚶', yoga: '🧘', cooking: '🍳', commuting: '🚇',
  sleeping: '😴', meditating: '🧘', custom: '✨', read: '📖', game: '🎮'
};

const TIME_SLOTS = ['8:00 AM', '10:00 AM', '12:00 PM', '2:00 PM', '4:00 PM', '6:00 PM', '8:00 PM', '10:00 PM'];

const DEFAULT_DURATIONS = {
  studying: 120, working: 240, gym: 60, running: 45,
  walking: 60, yoga: 60, cooking: 45, commuting: 45,
  sleeping: 480, meditating: 30, read: 60, game: 120, custom: 60
};

export default function App() {
  const [auth, setAuth] = useState(null); // null = loading, false = not authed, true = authed
  const [user, setUser] = useState(null);
  const [githubUser, setGithubUser] = useState(localStorage.getItem('moodqueue_github') || 'veavannez');
  const [playlistsCount, setPlaylistsCount] = useState(() => Number(localStorage.getItem('moodqueue_playlists_count')) || 1200);
  const [activeModal, setActiveModal] = useState(null); // 'FEATURES', 'WORKS', 'FAQ', 'PRIVACY', 'TERMS', 'CONTACT', or null

  // NEW INTERACTIVE PORTABLE PLAYER AND SCROLL STORYTELLING STATES
  const [scrollStep, setScrollStep] = useState(1);
  const [activeTrackIndex, setActiveTrackIndex] = useState(0);
  const [mockTimeline, setMockTimeline] = useState({
    '08:00 AM': { type: 'studying', label: 'Study', duration: 120, bpm: 85 },
    '12:00 PM': null,
    '06:00 PM': { type: 'gym', label: 'Gym', duration: 60, bpm: 138 }
  });

  // NEW INTERACTIVE USER FLOW STATES
  const [activeStep, setActiveStep] = useState('BUILD'); // 'ANALYZING', 'DNA', 'BUILD', 'OUTPUT', 'IPOD', 'HISTORY', 'TEMPLATES'
  const [isCompiling, setIsCompiling] = useState(false);
  const [showPosterModal, setShowPosterModal] = useState(false);
  const [activeSlotChooser, setActiveSlotChooser] = useState(null);

  const [timelineActivities, setTimelineActivities] = useState([
    { id: 1, time: '8:00 AM', type: 'studying', label: 'Study', duration: 120 },
    { id: 2, time: '10:00 AM', type: 'meditating', label: 'Meditate', duration: 30 },
    { id: 3, time: '12:00 PM', type: 'working', label: 'Work', duration: 240 },
    { id: 4, time: '6:00 PM', type: 'gym', label: 'Gym', duration: 60 }
  ]);

  const [historySoundtracks, setHistorySoundtracks] = useState([
    { day: 'MONDAY', duration: '8h 30m', songs: 58, bpm: 108, activities: 'Study 2h · Work 6h · Gym 1h' },
    { day: 'SATURDAY', duration: '9h', songs: 64, bpm: 122, activities: 'Sleep 9h · Cook 1h · Walk 1.5h' }
  ]);

  const handlePlaylistGenerated = () => {
    setPlaylistsCount(prev => {
      const next = prev + 1;
      localStorage.setItem('moodqueue_playlists_count', next);
      return next;
    });
  };

  useEffect(() => {
    // Check for auth callback params
    const params = new URLSearchParams(window.location.search);
    const authStatus = params.get('auth');
    const error = params.get('error');

    if (authStatus || error) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    // Check auth status
    checkAuth().then(async ({ authenticated }) => {
      if (authenticated) {
        try {
          const profile = await getMe();
          setUser(profile);
          setAuth(true);
          
          // Trigger the Taste Analysis loader if they just finished Spotify login
          if (params.get('auth') || localStorage.getItem('moodqueue_just_authed') === 'true') {
            setActiveStep('ANALYZING');
            localStorage.removeItem('moodqueue_just_authed');
          }
        } catch {
          setAuth(false);
        }
      } else {
        setAuth(false);
      }
    }).catch(() => setAuth(false));
  }, []);

  // Set up global scroll observer for Y2K storytelling player steps
  useEffect(() => {
    if (user) return; // Only track scroll step on landing page

    const observerOptions = {
      root: null,
      rootMargin: '-40% 0px -40% 0px', // Center-focused triggers
      threshold: 0.15
    };

    const observerCallback = (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const stepId = entry.target.id;
          const stepNum = parseInt(stepId.replace('scroll-step-', ''), 10);
          if (!isNaN(stepNum)) {
            setScrollStep(stepNum);
          }
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);
    for (let i = 1; i <= 5; i++) {
      const el = document.getElementById(`scroll-step-${i}`);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [user, auth]);

  const calculateMockAvgTempo = () => {
    let totalBpm = 0;
    let count = 0;
    Object.values(mockTimeline).forEach(slot => {
      if (slot) {
        totalBpm += slot.bpm;
        count++;
      }
    });
    return count > 0 ? Math.round(totalBpm / count) : 0;
  };

  const toggleMockSlot = (slotTime) => {
    setMockTimeline(prev => {
      const existing = prev[slotTime];
      if (existing) {
        return { ...prev, [slotTime]: null };
      } else {
        let newData = null;
        if (slotTime === '08:00 AM') {
          newData = { type: 'studying', label: 'Study', duration: 120, bpm: 85 };
        } else if (slotTime === '12:00 PM') {
          newData = { type: 'working', label: 'Work', duration: 240, bpm: 105 };
        } else if (slotTime === '06:00 PM') {
          newData = { type: 'gym', label: 'Gym', duration: 60, bpm: 138 };
        }
        return { ...prev, [slotTime]: newData };
      }
    });
  };

  const renderY2KScreenContent = () => {
    switch (scrollStep) {
      case 1:
        return (
          <div className="y2k-screen-body" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', padding: '5px 0' }}>
            <div style={{ color: '#00f0ff', fontWeight: 'bold', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px' }}>👤 SPOTIFY CONNECTION</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', margin: '4px 0' }}>
              <svg viewBox="0 0 24 24" style={{ width: 28, height: 28, fill: '#00f0ff', animation: 'pulse 1.5s infinite' }}>
                <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.565.387-.86.207-2.377-1.454-5.37-1.783-8.893-.982-.336.075-.668-.135-.744-.47-.076-.336.135-.668.47-.743 3.856-.88 7.15-.506 9.822 1.13.295.178.387.563.205.858zm1.224-2.723c-.226.367-.707.487-1.074.26-2.72-1.672-6.87-2.157-10.075-1.183-.413.127-.85-.104-.977-.517-.127-.413.104-.847.517-.976 3.666-1.11 8.232-.574 11.35 1.344.367.227.487.708.26 1.072zm.106-2.828C14.37 8.78 8.52 8.586 5.132 9.614c-.524.16-1.077-.14-1.236-.662-.16-.524.14-1.077.662-1.236 3.886-1.18 10.344-.954 14.42 1.468.47.28.625.892.346 1.363-.28.47-.892.625-1.363.346z"/>
              </svg>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span className="y2k-screen-blinking-bar" style={{ fontSize: '11px', fontWeight: 'bold' }}>[ WAITING FOR AUTH ]</span>
                <span style={{ fontSize: '7.5px', opacity: 0.7 }}>TAP DIAL CENTER TO CONNECT</span>
              </div>
            </div>
            <div style={{ fontSize: '8px', opacity: 0.6, textAlign: 'center' }}>PORT: 3001 // STATUS: SECURE</div>
          </div>
        );
      case 2:
        return (
          <div className="y2k-screen-body" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', padding: '4px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', opacity: 0.8 }}>
              <span>📅 DAILY TIMELINE</span>
              <span>BPM PULSE</span>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', margin: '2px 0' }}>
              <div style={{ fontSize: '8px', background: 'rgba(0, 240, 255, 0.1)', padding: '1px 4px', display: 'flex', justifyContent: 'space-between' }}>
                <span>08:00 STUDY</span>
                <span>{mockTimeline['08:00 AM'] ? `${mockTimeline['08:00 AM'].bpm} BPM` : '---'}</span>
              </div>
              <div style={{ fontSize: '8px', background: 'rgba(0, 240, 255, 0.1)', padding: '1px 4px', display: 'flex', justifyContent: 'space-between' }}>
                <span>12:00 WORK</span>
                <span>{mockTimeline['12:00 PM'] ? `${mockTimeline['12:00 PM'].bpm} BPM` : '---'}</span>
              </div>
              <div style={{ fontSize: '8px', background: 'rgba(0, 240, 255, 0.1)', padding: '1px 4px', display: 'flex', justifyContent: 'space-between' }}>
                <span>06:00 GYM</span>
                <span>{mockTimeline['06:00 PM'] ? `${mockTimeline['06:00 PM'].bpm} BPM` : '---'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '3px', alignItems: 'flex-end', height: '24px', justifyContent: 'center', borderBottom: '1px solid rgba(0, 240, 255, 0.2)', paddingBottom: '2px' }}>
              {[15, 25, 45, 30, 60, 80, 50, 90, 75, 40, 65, 35, 20].map((h, i) => {
                const isStudyActive = mockTimeline['08:00 AM'] !== null;
                const isWorkActive = mockTimeline['12:00 PM'] !== null;
                const isGymActive = mockTimeline['06:00 PM'] !== null;
                
                let scale = 0.3;
                if (isGymActive) scale = 0.9;
                else if (isWorkActive) scale = 0.6;
                else if (isStudyActive) scale = 0.45;
                
                const heightVal = Math.min(20, Math.round(h * scale * (1 + Math.sin(Date.now() * 0.005 + i) * 0.25)));

                return (
                  <div key={i} style={{
                    width: '4px',
                    height: `${heightVal}px`,
                    background: '#00f0ff',
                    borderRadius: '1px',
                    transition: 'height 0.2s ease'
                  }} />
                );
              })}
            </div>
          </div>
        );
      case 3:
        return (
          <div className="y2k-screen-body" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', padding: '5px 0' }}>
            <div style={{ fontSize: '9px', opacity: 0.8, display: 'flex', justifyContent: 'space-between' }}>
              <span>🧬 LISTENING DNA</span>
              <span>GENRE %</span>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', margin: '4px 0' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px', marginBottom: '2px' }}>
                  <span>INDIE / PUNK</span>
                  <span>78%</span>
                </div>
                <div style={{ height: '3px', background: 'rgba(0, 240, 255, 0.15)', width: '100%' }}>
                  <div style={{ height: '100%', background: '#00f0ff', width: '78%' }} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px', marginBottom: '2px' }}>
                  <span>ALT ROCK</span>
                  <span>64%</span>
                </div>
                <div style={{ height: '3px', background: 'rgba(0, 240, 255, 0.15)', width: '100%' }}>
                  <div style={{ height: '100%', background: '#00f0ff', width: '64%' }} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px', marginBottom: '2px' }}>
                  <span>ELECTRONIC</span>
                  <span>52%</span>
                </div>
                <div style={{ height: '3px', background: 'rgba(0, 240, 255, 0.15)', width: '100%' }}>
                  <div style={{ height: '100%', background: '#00f0ff', width: '52%' }} />
                </div>
              </div>
            </div>

            <div style={{ fontSize: '7px', opacity: 0.5, textAlign: 'center' }}>BASED ON RECENT SPOTIFY HISTORY</div>
          </div>
        );
      case 4:
        return (
          <div className="y2k-screen-body" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', padding: '5px 0' }}>
            <div style={{ fontSize: '9px', opacity: 0.8, display: 'flex', justifyContent: 'space-between' }}>
              <span>🔊 SYNC ENGINE</span>
              <span>COMPILING...</span>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', margin: '4px 0' }}>
              <div className="y2k-screen-blinking-bar" style={{ fontSize: '10px', fontWeight: 'bold', color: '#00f0ff' }}>
                [ COMPILING MIXTAPE... ]
              </div>
              <span style={{ fontSize: '8px', opacity: 0.6, marginTop: '2px' }}>CALIBRATING TEMPO TRANSITIONS</span>
            </div>

            <div style={{ height: '20px', overflow: 'hidden', position: 'relative', borderTop: '1px dashed rgba(0, 240, 255, 0.3)', borderBottom: '1px dashed rgba(0, 240, 255, 0.3)' }}>
              <svg viewBox="0 0 100 20" style={{ width: '100%', height: '100%' }}>
                <path d={`M 0,10 Q 12.5,${10 + Math.sin(Date.now() * 0.01) * 7} 25,10 T 50,10 T 75,10 T 100,10`} fill="none" stroke="#00f0ff" strokeWidth="1.2" />
                <path d={`M 0,10 Q 12.5,${10 - Math.sin(Date.now() * 0.015) * 6} 25,10 T 50,10 T 75,10 T 100,10`} fill="none" stroke="rgba(0, 240, 255, 0.4)" strokeWidth="0.8" />
              </svg>
            </div>
          </div>
        );
      case 5:
        return (
          <div className="y2k-screen-body" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', padding: '4px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', opacity: 0.8 }}>
              <span>▶ NOW PLAYING</span>
              <span>108 BPM</span>
            </div>
            
            <div style={{ margin: '2px 0' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeTrackIndex % 2 === 0 ? 'Indie Autumn Vibe' : 'Deep Tech Workout'}
              </div>
              <div style={{ fontSize: '8px', opacity: 0.7, textTransform: 'uppercase' }}>
                {activeTrackIndex % 2 === 0 ? 'Various Artists' : 'Compilation Mix'}
              </div>
              <div style={{ fontSize: '8px', opacity: 0.5, display: 'flex', justifyContent: 'space-between' }}>
                <span>64 SONGS // 4H 15M</span>
                <span>TRACK 04/64</span>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '7px', opacity: 0.6 }}>
                <span>1:45</span>
                <span>-3:12</span>
              </div>
              <div style={{ height: '3px', background: 'rgba(0, 240, 255, 0.15)' }}>
                <div style={{
                  height: '100%',
                  background: '#00f0ff',
                  width: `${(Date.now() % 10000) / 100}%`
                }} />
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const handleLogout = async () => {
    await logout();
    setAuth(false);
    setUser(null);
    setActiveStep('BUILD');
  };

  // Simulate analyzing Spotify music taste loader (Step 2)
  useEffect(() => {
    if (activeStep === 'ANALYZING') {
      const timer = setTimeout(() => {
        setActiveStep('DNA');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [activeStep]);

  // Apply visual timeline templates (Features Worth Building)
  const applyTemplate = (templateName) => {
    switch (templateName) {
      case 'EXAM':
        setTimelineActivities([
          { id: 1, time: '8:00 AM', type: 'studying', label: 'Exam revision', duration: 120 },
          { id: 2, time: '10:00 AM', type: 'meditating', label: 'Mindful focus', duration: 30 },
          { id: 3, time: '12:00 PM', type: 'studying', label: 'Library grind', duration: 180 }
        ]);
        break;
      case 'WORK':
        setTimelineActivities([
          { id: 1, time: '8:00 AM', type: 'commuting', label: 'Morning transit', duration: 45 },
          { id: 2, time: '10:00 AM', type: 'working', label: 'Deep work sprint', duration: 240 },
          { id: 3, time: '12:00 PM', type: 'cooking', label: 'Lunch break', duration: 60 },
          { id: 4, time: '2:00 PM', type: 'working', label: 'Afternoon inbox', duration: 240 },
          { id: 5, time: '6:00 PM', type: 'commuting', label: 'Commute home', duration: 45 }
        ]);
        break;
      case 'GYM':
        setTimelineActivities([
          { id: 1, time: '6:00 PM', type: 'gym', label: 'Powerlifting', duration: 60 },
          { id: 2, time: '8:00 PM', type: 'running', label: 'Cardio track', duration: 30 }
        ]);
        break;
      case 'WEEKEND':
        setTimelineActivities([
          { id: 1, time: '8:00 AM', type: 'sleeping', label: 'Sleeping in', duration: 540 },
          { id: 2, time: '10:00 AM', type: 'cooking', label: 'Coffee & cooking', duration: 60 },
          { id: 3, time: '12:00 PM', type: 'walking', label: 'Park stroll', duration: 90 },
          { id: 4, time: '6:00 PM', type: 'custom', label: 'Rave festival', duration: 180 }
        ]);
        break;
      case 'TRIP':
        setTimelineActivities([
          { id: 1, time: '10:00 AM', type: 'commuting', label: 'Scenic highway drive', duration: 360 }
        ]);
        break;
      default:
        break;
    }
    setActiveStep('BUILD');
  };

  const assignActivityToSlot = (timeSlot, type) => {
    const defaultDur = DEFAULT_DURATIONS[type] || 60;
    const label = type.charAt(0).toUpperCase() + type.slice(1);
    setTimelineActivities(prev => {
      // Remove any existing activity at this slot
      const filtered = prev.filter(act => act.time !== timeSlot);
      // Add the new one
      return [...filtered, {
        id: Date.now(),
        time: timeSlot,
        type: type,
        label: label,
        duration: defaultDur
      }].sort((a, b) => {
        return TIME_SLOTS.indexOf(a.time) - TIME_SLOTS.indexOf(b.time);
      });
    });
  };

  const addTimelineActivity = (type) => {
    // Fallback: find first empty time slot
    const occupied = timelineActivities.map(a => a.time);
    const emptySlot = TIME_SLOTS.find(s => !occupied.includes(s));
    if (emptySlot) {
      assignActivityToSlot(emptySlot, type);
    } else {
      // If all slots are full, append
      setTimelineActivities(prev => [...prev, {
        id: Date.now(),
        time: '10:00 PM',
        type: type,
        label: type.charAt(0).toUpperCase() + type.slice(1),
        duration: 60
      }]);
    }
  };

  const deleteTimelineActivity = (id) => {
    setTimelineActivities(prev => prev.filter(act => act.id !== id));
  };

  const getDynamicPreview = (period) => {
    const slots = period === 'morning' ? ['8:00 AM', '10:00 AM'] 
                : period === 'afternoon' ? ['12:00 PM', '2:00 PM', '4:00 PM'] 
                : ['6:00 PM', '8:00 PM', '10:00 PM'];
    
    const active = timelineActivities.filter(a => slots.includes(a.time));
    if (active.length === 0) {
      return { label: 'AMBIENT SILENCE', bpm: '60 BPM', color: 'rgba(0,0,0,0.15)' };
    }
    
    const primary = active[0];
    const type = primary.type;
    
    const bpmRanges = {
      sleeping: { min: 40, max: 65, label: 'Lofi Ambient' },
      meditating: { min: 50, max: 75, label: 'Meditative Ambient' },
      studying: { min: 60, max: 100, label: 'Lofi Study' },
      working: { min: 70, max: 110, label: 'Deep Focus Tech' },
      walking: { min: 90, max: 120, label: 'Indie Stroll' },
      yoga: { min: 60, max: 95, label: 'Yoga Chills' },
      cooking: { min: 90, max: 130, label: 'Cooking Grooves' },
      commuting: { min: 80, max: 130, label: 'Transit Beats' },
      gym: { min: 120, max: 160, label: 'Power Up Hits' },
      running: { min: 140, max: 175, label: 'Cardio Sprint' },
      custom: { min: 60, max: 180, label: 'Mixtape Sound' },
      read: { min: 55, max: 85, label: 'Read Chills' },
      game: { min: 90, max: 150, label: 'Synthwave Gaming' }
    };
    
    const info = bpmRanges[type] || { min: 80, max: 120, label: 'Soundtrack Track' };
    const avg = Math.round((info.min + info.max) / 2);
    
    let label = 'LO-FI FOCUS';
    if (['gym', 'running'].includes(type)) label = 'HIGH-ENERGY BEATS';
    else if (['sleeping', 'meditating', 'yoga'].includes(type)) label = 'DEEP AMBIENT';
    else if (['working', 'game'].includes(type)) label = 'TECH / HOUSE SPRINT';
    else if (['commuting', 'cooking', 'walking'].includes(type)) label = 'INDIE GROOVES';
    
    return {
      label: `${label} // ${info.label.toUpperCase()}`,
      bpm: `${avg} BPM`,
      color: ['gym', 'running'].includes(type) ? '#ffeb3b' : '#0055ff'
    };
  };

  // Symmetrical mixtape compiler compile trigger
  const compileMixtape = () => {
    setIsCompiling(true);
    setTimeout(() => {
      setIsCompiling(false);
      handlePlaylistGenerated();
      const totalMin = timelineActivities.reduce((s, a) => s + Number(a.duration), 0);
      const hourVal = Math.floor(totalMin / 60);
      const minVal = totalMin % 60;
      
      setHistorySoundtracks(prev => [
        {
          day: new Date().toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase(),
          duration: `${hourVal > 0 ? hourVal + 'h ' : ''}${minVal}m`,
          songs: Math.round(totalMin / 3.5),
          bpm: Math.round(90 + Math.random() * 25),
          activities: timelineActivities.map(a => `${a.label || a.type} ${Math.round(a.duration / 60) || 1}h`).join(' · ')
        },
        ...prev
      ]);
      setActiveStep('OUTPUT');
    }, 2500);
  };

  // Render modal content dynamically based on active link
  const renderModalContent = () => {
    switch (activeModal) {
      case 'FEATURES':
        return (
          <div>
            <p style={styles.modalText}>MoodQueue is packed with custom tools to customize your soundtrack:</p>
            <ul style={styles.modalList}>
              <li style={styles.modalListItem}><strong>🎧 BPM Matching:</strong> Analyzes the exact tempo of your favorite Spotify tracks and pairs them to the ideal tempo of your activities.</li>
              <li style={styles.modalListItem}><strong>⏱️ Perfect Durations:</strong> Fills your generated playlists to match the exact duration of your planned daily routine.</li>
              <li style={styles.modalListItem}><strong>🔄 Interactive iPod:</strong> Fully interactive classical iPod design with physical scrolling simulation and key controls.</li>
            </ul>
          </div>
        );
      case 'WORKS':
        return (
          <div>
            <p style={styles.modalText}>Syncing your day is simple and takes just 3 steps:</p>
            <ol style={styles.modalList}>
              <li style={styles.modalListItem}><strong>1. Connect Spotify:</strong> Grant secure permissions so MoodQueue can analyze your top tracks.</li>
              <li style={styles.modalListItem}><strong>2. Plan your Day:</strong> Add activities like Studying (60m) or Commuting (45m) with custom tempos.</li>
              <li style={styles.modalListItem}><strong>3. Spin & Generate:</strong> Let our algorithm assemble a custom playlist on your Spotify account matching those activities!</li>
            </ol>
          </div>
        );
      case 'FAQ':
        return (
          <div>
            <div style={styles.faqBlock}>
              <div style={styles.faqQuestion}>🔑 Spotify API authentication issues?</div>
              <div style={styles.faqAnswer}>Ensure you load the application on <code>http://localhost:5173</code> instead of its IP address, and confirm your email has been registered under Spotify User Management.</div>
            </div>
            <div style={styles.faqBlock}>
              <div style={styles.faqQuestion}>🎧 Can I play music directly in the iPod?</div>
              <div style={styles.faqAnswer}>Yes! The "Now Playing" interface simulates actual track playback and progress, and includes direct links to listen inside the official Spotify application.</div>
            </div>
          </div>
        );
      case 'PRIVACY':
        return (
          <p style={styles.modalText}>
            Your privacy is paramount. MoodQueue does not store your Spotify credentials, email, or music history on any database. All tokens are securely stored locally inside your browser cookies, and permissions can be revoked at any time via your Spotify settings.
          </p>
        );
      case 'TERMS':
        return (
          <p style={styles.modalText}>
            By using MoodQueue, you agree to connect your Spotify account for the purpose of analyzing public music parameters and creating custom playlists. This tool is provided free of charge under the MIT license, for personal development use only.
          </p>
        );
      case 'CONTACT':
        return (
          <div>
            <p style={styles.modalText}>Got suggestions or feedback? Get in touch with our team:</p>
            <ul style={styles.modalList}>
              <li style={styles.modalListItem}>✉️ Email: <code>support@moodqueue.io</code></li>
              <li style={styles.modalListItem}>💬 Discord: <code>moodqueue-community</code></li>
              <li style={styles.modalListItem}>👾 Github Issues: <code>github.com/veavannez/moodqueue/issues</code></li>
            </ul>
          </div>
        );
      default:
        return null;
    }
  };

  // Loading screen
  if (auth === null) {
    return (
      <div style={styles.loadingPage}>
        <WaveLoader />
        <p style={styles.loadingText}>Initializing MoodQueue OS…</p>
      </div>
    );
  }

  return (
    <div style={styles.dashboardContainer}>
      {/* Off-White Grid & Blue Pulsing Spray Orb Background */}
      <BackgroundRetroMusic />

      {/* Modern Symmetrical Navbar Header */}
      <header style={styles.navbar}>
        <div onClick={() => { if (user) setActiveStep('BUILD'); }} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
          <span style={styles.logoText}>MOODQUEUE</span>
          <span style={styles.logoDot}>•</span>
        </div>
        
        {user && (
          <nav style={styles.navLinks}>
            <button onClick={() => setActiveStep('BUILD')} className="nav-link-btn" style={activeStep === 'BUILD' ? styles.navLinkActive : styles.navLink}>Create</button>
            <button onClick={() => setActiveStep('IPOD')} className="nav-link-btn" style={activeStep === 'IPOD' ? styles.navLinkActive : styles.navLink}>iPod Console</button>
            <button onClick={() => setActiveStep('TEMPLATES')} className="nav-link-btn" style={activeStep === 'TEMPLATES' ? styles.navLinkActive : styles.navLink}>Templates</button>
            <button onClick={() => setActiveStep('HISTORY')} className="nav-link-btn" style={activeStep === 'HISTORY' ? styles.navLinkActive : styles.navLink}>History</button>
          </nav>
        )}
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: 'auto', paddingLeft: '12px', borderLeft: '1px solid rgba(255,255,255,0.2)' }}>
          <button onClick={() => setActiveModal('PRIVACY')} className="nav-link-btn" style={styles.navLink}>Privacy</button>
          <button onClick={() => setActiveModal('WORKS')} className="nav-link-btn" style={styles.navLink}>How it Works</button>
          <button onClick={() => setActiveModal('CONTACT')} className="nav-link-btn" style={styles.navLink}>Contact</button>
        </div>

        <div style={styles.authSection}>
          {user && (
            <div style={styles.profileRow}>
              <div style={styles.spotifyUserPill}>
                <span style={styles.spotifyIconDot}>🟢</span>
                <span style={styles.spotifyUserName}>{user.name}</span>
              </div>
              <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
            </div>
          )}
        </div>
      </header>

      {/* Generated Playlists counter badge - visible for everyone */}
      <div style={styles.subHeaderSection}>
        <div style={styles.logoCounterBadge}>
          <span style={styles.badgePulseDot} />
          <span style={styles.badgeText}>GENERATED PLAYLISTS {playlistsCount.toLocaleString()}+</span>
        </div>
      </div>
      {/* ==================== ACTIVE VIEW FLOW SWITCH ==================== */}

      {/* Step 1 — Centered Upfront physical iPod Classic Console (Logged out) */}
      {!user && (
        <section className="editorial-console-section" style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', zIndex: 10 }}>
          <div style={{ textAlign: 'center', marginBottom: '24px', maxWidth: '600px', padding: '0 20px', margin: '0 auto' }}>
            <h1 className="editorial-title" style={{ fontSize: 'clamp(36px, 5.5vw, 68px)', letterSpacing: '-3px', lineHeight: '0.95', marginBottom: '16px', textAlign: 'center' }}>
              YOUR DAY,<br />SOUNDTRACKED.
            </h1>
            <p className="editorial-desc" style={{ fontSize: '15px', color: 'rgba(0,0,0,0.6)', lineHeight: '1.5', maxWidth: '540px', margin: '0 auto', textAlign: 'center' }}>
              Build a schedule. Connect Spotify. Generate playlists perfectly timed to every part of your day directly from the physical console below.
            </p>
          </div>
          <div className="editorial-console-container" style={styles.ipodSection}>
            <IpodClassic user={null} onLogout={handleLogout} onPlaylistGenerated={handlePlaylistGenerated} />
          </div>
        </section>
      )}

      {/* Step 2 — Spotify Auth Loading Taste Analyzer */}
      {user && activeStep === 'ANALYZING' && (
        <div className="taste-loader-screen">
          <div className="taste-loader-wave-container">
            {[1, 2, 3, 4, 5, 6, 7].map((bar, i) => (
              <div key={i} className="taste-loader-wave-bar" style={{ animationDelay: `${i * 0.12}s` }} />
            ))}
          </div>
          <p className="taste-loader-label">Analyzing your music taste...</p>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: 'rgba(0,0,0,0.5)', marginTop: '8px' }}>
            Syncing top tracks, genres, saved audio and artists from Spotify profile
          </p>
        </div>
      )}

      {/* Step 3 — Music Profile DNA Card */}
      {user && activeStep === 'DNA' && (
        <div className="dna-card">
          <span className="dna-badge">ANALYSIS COMPLETED // SOUND SIGNATURE</span>
          <h2 className="dna-title">YOUR MUSIC DNA</h2>
          
          <div className="dna-bar-item">
            <div className="dna-bar-meta"><span>INDIE ROCK / PUNK</span><span>78%</span></div>
            <div className="dna-bar-track"><div className="dna-bar-fill" style={{ width: '78%' }} /></div>
          </div>
          
          <div className="dna-bar-item">
            <div className="dna-bar-meta"><span>ALTERNATIVE ROCK</span><span>64%</span></div>
            <div className="dna-bar-track"><div className="dna-bar-fill" style={{ width: '64%' }} /></div>
          </div>

          <div className="dna-bar-item">
            <div className="dna-bar-meta"><span>ELECTRONIC / LO-FI TECH</span><span>52%</span></div>
            <div className="dna-bar-track"><div className="dna-bar-fill" style={{ width: '52%' }} /></div>
          </div>

          <div className="dna-bar-item">
            <div className="dna-bar-meta"><span>INDIE DANCE / ELECTRO POP</span><span>41%</span></div>
            <div className="dna-bar-track"><div className="dna-bar-fill" style={{ width: '41%' }} /></div>
          </div>

          <button 
            onClick={() => setActiveStep('BUILD')} 
            className="editorial-btn-premium dna-card-btn"
          >
            Enter Visual Console →
          </button>
        </div>
      )}

      {/* Step 4 — Symmetrical Centerpiece Schedule Builder (BUILD Step) */}
      {user && activeStep === 'BUILD' && (
        <>
          {isCompiling ? (
            /* Generating mixtape compiler animation */
            <div className="taste-loader-screen">
              <div className="taste-loader-wave-container">
                {[1, 2, 3, 4, 5, 6, 7].map((bar, i) => (
                  <div key={i} className="taste-loader-wave-bar" style={{ animationDelay: `${i * 0.15}s`, background: '#ffeb3b' }} />
                ))}
              </div>
              <p className="taste-loader-label" style={{ color: '#0055ff' }}>COMPILING YOUR SOUNDTRACK...</p>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#000000', marginTop: '10px' }}>
                Waveforms connecting... matching BPM blocks... songs flying into place...
              </p>
            </div>
          ) : (
            /* Visual schedule centerpiece builder */
            <div className="visual-timeline-layout">
              {/* Left Column: centerpiece visual timeline */}
              <div className="timeline-column-left">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1.5px solid #000', paddingBottom: '12px', marginBottom: '20px' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: '900', textTransform: 'uppercase' }}>TODAY'S TIMELINE</h2>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', background: '#0055ff', color: '#fff', padding: '2px 8px', fontWeight: 'bold' }}>
                    {timelineActivities.reduce((s, a) => s + Number(a.duration), 0)} MIN COMPILATION
                  </span>
                </div>

                <div className="timeline-slots-grid">
                  {TIME_SLOTS.map((slot) => {
                    const act = timelineActivities.find(a => a.time === slot);
                    const isChooserOpen = activeSlotChooser === slot;
                    
                    return (
                      <div key={slot} 
                           className="timeline-slot"
                           onDragOver={(e) => e.preventDefault()}
                           onDrop={(e) => {
                             const type = e.dataTransfer.getData('text/plain');
                             if (type) assignActivityToSlot(slot, type);
                           }}
                      >
                        <span className="timeline-time-label">{slot}</span>
                        <div className="timeline-card-content">
                          {act ? (
                            <div className="timeline-active-card">
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                <div className="timeline-card-title">
                                  <span>{ACTIVITY_EMOJIS[act.type] || '✨'}</span>
                                  <span>{act.label || act.type}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(0,0,0,0.5)' }}>{act.duration} min</span>
                                  <button className="timeline-delete-btn" onClick={() => deleteTimelineActivity(act.id)}>×</button>
                                </div>
                              </div>
                              <div className="duration-slider-row" style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', marginTop: '10px', borderTop: '1px dashed rgba(0,0,0,0.08)', paddingTop: '8px' }}>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(0,0,0,0.4)', minWidth: '70px' }}>DURATION</span>
                                <input 
                                  type="range" 
                                  min="15" 
                                  max="360" 
                                  step="15" 
                                  value={act.duration} 
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setTimelineActivities(prev => prev.map(a => a.id === act.id ? { ...a, duration: val } : a));
                                  }}
                                  className="brutalist-slider"
                                  style={{ flex: 1 }}
                                />
                              </div>
                            </div>
                          ) : isChooserOpen ? (
                            <div className="slot-quick-selector" style={{ background: '#ffffff', border: '1.5px solid #000000', padding: '12px', boxShadow: '3px 3px 0px #000000' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span style={{ fontFamily: 'var(--font-display)', fontSize: '9px', fontWeight: '900', color: '#0055ff' }}>SELECT ACTIVITY</span>
                                <button onClick={() => setActiveSlotChooser(null)} style={{ border: 'none', background: 'none', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}>×</button>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                                {Object.entries(ACTIVITY_EMOJIS).map(([type, emoji]) => (
                                  <button key={type} 
                                          onClick={() => { assignActivityToSlot(slot, type); setActiveSlotChooser(null); }} 
                                          style={{
                                            background: '#ffffff',
                                            border: '1px solid #000000',
                                            padding: '4px',
                                            fontFamily: 'var(--font-display)',
                                            fontSize: '8px',
                                            fontWeight: '900',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            gap: '2px',
                                            textTransform: 'uppercase'
                                          }}
                                          className="quick-select-item"
                                  >
                                    <span>{emoji}</span>
                                    <span>{type}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="timeline-empty-card" onClick={() => setActiveSlotChooser(slot)}>
                              <span>➕ Empty Slot. Click or drag block here.</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button 
                  onClick={compileMixtape} 
                  className="editorial-btn-premium"
                  style={{ marginTop: '24px', width: '100%', justifyContent: 'center' }}
                  disabled={timelineActivities.length === 0}
                >
                  🚀 GENERATE MY DAY
                </button>
              </div>

              {/* Right Column: Deck Cards & Live Preview */}
              <div className="timeline-column-right">
                
                {/* Visual Option Cards deck */}
                <div className="activity-deck-section">
                  <h3 className="activity-deck-title">ADD ACTIVITY BLOCK</h3>
                  <div className="activity-deck-grid">
                    {Object.entries(ACTIVITY_EMOJIS).map(([type, emoji]) => (
                      <button 
                        key={type} 
                        className="activity-deck-btn" 
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', type);
                        }}
                        onClick={() => addTimelineActivity(type)}
                      >
                        <span className="activity-deck-emoji">{emoji}</span>
                        <span>{type}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Preview Panel */}
                <div className="live-preview-section">
                  <h3 className="live-preview-title">
                    <span className="live-preview-indicator" />
                    LIVE BPM SOUND WAVE
                  </h3>
                  <div className="live-preview-flow">
                    <div className="live-preview-row" style={{ borderLeftColor: getDynamicPreview('morning').color }}>
                      <span className="live-preview-time">🌅 MORNING SOUNDS</span>
                      <span className="live-preview-bpm">{getDynamicPreview('morning').label}</span>
                    </div>
                    <div className="live-preview-row" style={{ borderLeftColor: getDynamicPreview('afternoon').color }}>
                      <span className="live-preview-time">☀️ AFTERNOON RUNS</span>
                      <span className="live-preview-bpm">{getDynamicPreview('afternoon').label}</span>
                    </div>
                    <div className="live-preview-row" style={{ borderLeftColor: getDynamicPreview('evening').color }}>
                      <span className="live-preview-time">🌃 EVENING ENERGY</span>
                      <span className="live-preview-bpm">{getDynamicPreview('evening').label}</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}
        </>
      )}

      {/* Step 5 — Playlist Output Screen & export details (OUTPUT Step) */}
      {user && activeStep === 'OUTPUT' && (
        <section className="output-hero-section">
          <div className="output-poster-container">
            {/* Left side: details statistics */}
            <div>
              <h1 className="editorial-title" style={{ textAlign: 'left', fontSize: 'clamp(36px, 5.5vw, 68px)', letterSpacing: '-3.5px', marginBottom: '24px' }}>
                TODAY'S SOUNDTRACK.
              </h1>
              
              {/* Symmetrical stats layout */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', borderTop: '2px solid #000', borderBottom: '2px solid #000', padding: '16px 0', marginBottom: '32px' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(0,0,0,0.5)', textTransform: 'uppercase' }}>DURATION</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: '900', marginTop: '4px' }}>
                    {Math.floor(timelineActivities.reduce((s, a) => s + a.duration, 0) / 60)} HOURS
                  </div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(0,0,0,0.5)', textTransform: 'uppercase' }}>TOTAL AUDIO</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: '900', marginTop: '4px' }}>
                    {Math.round(timelineActivities.reduce((s, a) => s + a.duration, 0) / 3.5)} SONGS
                  </div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(0,0,0,0.5)', textTransform: 'uppercase' }}>TEMPO COMPILER</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: '900', marginTop: '4px' }}>
                    108 AVG BPM
                  </div>
                </div>
              </div>

              {/* Sections details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
                <div style={{ borderLeft: '3.5px solid #0055ff', paddingLeft: '16px' }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', color: '#0055ff' }}>MORNING FOCUS</h3>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: 'rgba(0,0,0,0.6)', marginTop: '4px' }}>
                    Matched 16 lo-fi focus tracks from Spotify profile (matched to 85 BPM).
                  </p>
                </div>
                <div style={{ borderLeft: '3.5px solid #ffeb3b', paddingLeft: '16px' }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', color: '#000' }}>AFTERNOON MOMENTUM</h3>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: 'rgba(0,0,0,0.6)', marginTop: '4px' }}>
                    Matched 32 indie dance and alternative tracks (matched to 105 BPM).
                  </p>
                </div>
                <div style={{ borderLeft: '3.5px solid #000000', paddingLeft: '16px' }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', color: '#000' }}>EVENING RECOVERY</h3>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: 'rgba(0,0,0,0.6)', marginTop: '4px' }}>
                    Matched 9 synth and deep electronic ambient recovery tracks (matched to 145 BPM).
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => setShowPosterModal(true)} className="editorial-btn-premium">
                  🎴 EXPORT POSTER CARD
                </button>
                <button onClick={() => setActiveStep('BUILD')} className="editorial-btn-secondary">
                  ↺ Build Another
                </button>
              </div>
            </div>

            {/* Right side: visual rendering of shareable poster card */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div className="poster-export-card">
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#0055ff', fontWeight: 'bold' }}>MOODQUEUE AUDIO COMPILATION</span>
                <div className="poster-divider-bold" />
                <span className="poster-header-day">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
                </span>
                <div className="poster-divider-bold" style={{ height: '1.5px', margin: '12px 0' }} />
                
                <div className="poster-activity-list">
                  {timelineActivities.map((act) => (
                    <div key={act.id} className="poster-activity-row">
                      <span>{act.label || act.type}</span>
                      <span className="poster-activity-duration">{Math.round(act.duration / 60) || 1}H</span>
                    </div>
                  ))}
                </div>

                <div className="poster-footer-stats">
                  <div className="poster-footer-stat-item">
                    <span className="poster-footer-stat-label">AUDIO SIZE</span>
                    <span className="poster-footer-stat-val">
                      {Math.round(timelineActivities.reduce((s, a) => s + a.duration, 0) / 3.5)} SONGS
                    </span>
                  </div>
                  <div className="poster-footer-stat-item">
                    <span className="poster-footer-stat-label">AVG TEMPO</span>
                    <span className="poster-footer-stat-val">108 BPM</span>
                  </div>
                </div>

                <div className="poster-badge-logo">
                  MOOD<span>QUEUE</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* PHYSICAL PRESERVED IPOD CLASSIC CONSOLE */}
      {user && activeStep === 'IPOD' && (
        <section className="editorial-console-section" style={{ marginTop: '20px' }}>
          <div className="editorial-console-container" style={styles.ipodSection}>
            <IpodClassic user={user} onLogout={handleLogout} onPlaylistGenerated={handlePlaylistGenerated} />
          </div>
        </section>
      )}

      {/* TEMPLATES INTERACTIVE SCREEN (Features Worth Building) */}
      {user && activeStep === 'TEMPLATES' && (
        <div style={{ width: '100%', maxWidth: '800px', margin: '40px auto 60px auto', zIndex: 10 }}>
          <h2 className="editorial-title">DAILY LAYOUT TEMPLATES</h2>
          <p className="editorial-desc">
            Load customized layouts blocks built around specific visual schedules. Instant compilation templates:
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '24px' }}>
            <div className="timeline-active-card" onClick={() => applyTemplate('EXAM')} style={{ cursor: 'pointer' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: '900' }}>📚 EXAM DAY SYNC</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(0,0,0,0.5)', marginTop: '4px' }}>Focused study blocks, mindful deep breathes, and balanced tempos.</div>
              </div>
              <span style={{ fontSize: '18px', color: '#0055ff' }}>➔</span>
            </div>

            <div className="timeline-active-card" onClick={() => applyTemplate('WORK')} style={{ cursor: 'pointer' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: '900' }}>💻 DEEP WORKDAY</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(0,0,0,0.5)', marginTop: '4px' }}>Commute playlists, long deep focus sessions, and active transits.</div>
              </div>
              <span style={{ fontSize: '18px', color: '#0055ff' }}>➔</span>
            </div>

            <div className="timeline-active-card" onClick={() => applyTemplate('GYM')} style={{ cursor: 'pointer' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: '900' }}>🏋 POWER WORKOUT</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(0,0,0,0.5)', marginTop: '4px' }}>High energy, accelerated BPM, and power track compiled audio.</div>
              </div>
              <span style={{ fontSize: '18px', color: '#0055ff' }}>➔</span>
            </div>

            <div className="timeline-active-card" onClick={() => applyTemplate('WEEKEND')} style={{ cursor: 'pointer' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: '900' }}>🎉 RAVE WEEKEND</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(0,0,0,0.5)', marginTop: '4px' }}>Sleeping in, coffee walks, and intensive late-night raves.</div>
              </div>
              <span style={{ fontSize: '18px', color: '#0055ff' }}>➔</span>
            </div>

            <div className="timeline-active-card" onClick={() => applyTemplate('TRIP')} style={{ cursor: 'pointer' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: '900' }}>🚙 ROAD TRIP Compiles</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(0,0,0,0.5)', marginTop: '4px' }}>Long continuous drive tracks matched to comfortable cruising tempos.</div>
              </div>
              <span style={{ fontSize: '18px', color: '#0055ff' }}>➔</span>
            </div>
          </div>
        </div>
      )}

      {/* HISTORY & ARCHIVE POSTERS Crate (Features Worth Building) */}
      {user && activeStep === 'HISTORY' && (
        <div style={{ width: '100%', maxWidth: '900px', margin: '40px auto 60px auto', zIndex: 10 }}>
          <h2 className="editorial-title">SOUNDTRACK ARCHIVE CRATE</h2>
          <p className="editorial-desc">
            Revisit every collectible zine soundtrack poster you ever generated. screenshot to share:
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '30px', marginTop: '32px' }} className="timeline-slots-grid">
            {historySoundtracks.map((hist, i) => (
              <div key={i} className="timeline-active-card" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#0055ff', fontWeight: 'bold' }}>{hist.day} • SYNCED SOUNDTRACK</span>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: '900', textTransform: 'uppercase' }}>{hist.songs} tracks · {hist.duration} · {hist.bpm} AVG BPM</div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: 'rgba(0,0,0,0.6)' }}>{hist.activities}</div>
                </div>
                <button onClick={() => {
                  // Simulate reloading this history item
                  setActiveStep('OUTPUT');
                }} className="editorial-btn-secondary" style={{ padding: '8px 16px', fontSize: '10px' }}>
                  View Poster
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Highly Structured Editorial Pre-Footer */}
      <section style={styles.preFooter}>
        <div style={styles.preFooterGrid}>
          <div style={styles.preFooterColumnLeft}>
            <h2 style={styles.preFooterTitle}>BUILT OPEN SOURCE</h2>
            <p style={styles.preFooterDesc}>
              A transparent, community-driven sync engine built for Spotify enthusiasts. Check the code, fork the project, or report enhancements.
            </p>
          </div>
          <div style={styles.preFooterColumnRight}>
            <a href={`https://github.com/${githubUser}/moodqueue`} target="_blank" rel="noreferrer" className="footer-link-box" style={styles.footerLinkItem}>
              <span>View source code</span>
              <span style={styles.arrowIcon}>↗</span>
            </a>
            <a href={`https://github.com/${githubUser}/moodqueue/issues`} target="_blank" rel="noreferrer" className="footer-link-box" style={styles.footerLinkItem}>
              <span>Report issues</span>
              <span style={styles.arrowIcon}>↗</span>
            </a>
            <a href={`https://github.com/${githubUser}/moodqueue/pulls`} target="_blank" rel="noreferrer" className="footer-link-box" style={styles.footerLinkItem}>
              <span>Contribute</span>
              <span style={styles.arrowIcon}>↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* Clean Bottom Footer */}
      <footer style={styles.footer}>
        <div style={styles.footerDivider} />
        <div style={styles.footerBottomRow}>
          <div style={styles.footerCopyright}>
            © 2026 MoodQueue. Industry Standard Digital Audio Sync.
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
            {/* Monospace creative studio footer credit */}
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(0,0,0,0.4)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              BUILT BY VANNEZ
            </span>
          </div>
        </div>
      </footer>

      {/* Interactive Modal Dialog Overlays */}
      {activeModal && (
        <div style={styles.modalBackdrop} onClick={() => setActiveModal(null)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>{activeModal === 'WORKS' ? 'HOW IT WORKS' : activeModal}</h2>
              <button className="modal-close-trigger" style={styles.modalCloseBtn} onClick={() => setActiveModal(null)}>×</button>
            </div>
            <div style={styles.modalBody}>
              {renderModalContent()}
            </div>
          </div>
        </div>
      )}

      {/* Shareable Screenshot Poster Modal Overlay */}
      {showPosterModal && (
        <div style={styles.modalBackdrop} onClick={() => setShowPosterModal(false)}>
          <div style={{ ...styles.modalContent, maxWidth: '480px', padding: '24px' }} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>SHAREABLE POSTER CARD</h2>
              <button className="modal-close-trigger" style={styles.modalCloseBtn} onClick={() => setShowPosterModal(false)}>×</button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0' }}>
              {/* Symmetrical poster card */}
              <div className="poster-export-card" style={{ boxShadow: '6px 6px 0px #000000', margin: 0 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#0055ff', fontWeight: 'bold' }}>MOODQUEUE AUDIO COMPILATION</span>
                <div className="poster-divider-bold" />
                <span className="poster-header-day">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
                </span>
                <div className="poster-divider-bold" style={{ height: '1.5px', margin: '12px 0' }} />
                
                <div className="poster-activity-list">
                  {timelineActivities.map((act) => (
                    <div key={act.id} className="poster-activity-row">
                      <span>{act.label || act.type}</span>
                      <span className="poster-activity-duration">{Math.round(act.duration / 60) || 1}H</span>
                    </div>
                  ))}
                </div>

                <div className="poster-footer-stats">
                  <div className="poster-footer-stat-item">
                    <span className="poster-footer-stat-label">AUDIO SIZE</span>
                    <span className="poster-footer-stat-val">
                      {Math.round(timelineActivities.reduce((s, a) => s + a.duration, 0) / 3.5)} SONGS
                    </span>
                  </div>
                  <div className="poster-footer-stat-item">
                    <span className="poster-footer-stat-label">AVG TEMPO</span>
                    <span className="poster-footer-stat-val">108 BPM</span>
                  </div>
                </div>

                <div className="poster-badge-logo">
                  MOOD<span>QUEUE</span>
                </div>
              </div>
            </div>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '12.5px', color: 'rgba(0,0,0,0.5)', textAlign: 'center', lineHeight: '1.4' }}>
              Right-click the poster or screenshot to save and share your daily soundtrack compile with your community.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function WaveLoader() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 32 }}>
      {[0.5, 0.8, 1, 0.7, 0.9, 0.6, 0.4].map((h, i) => (
        <div key={i} style={{
          width: 4, borderRadius: 2,
          background: 'var(--orange)',
          height: `${h * 32}px`,
          animation: `waveBar 1.2s ease-in-out ${i * 0.1}s infinite`,
        }} />
      ))}
    </div>
  );
}

const styles = {
  loadingPage: {
    minHeight: '100vh', 
    display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'center',
    flexDirection: 'column', 
    gap: 20,
    background: '#faf9f6',
  },
  loadingText: { 
    color: '#000000', 
    fontFamily: "var(--font-mono)", 
    fontSize: 14,
    fontWeight: 'bold',
  },
  dashboardContainer: {
    minHeight: '100vh',
    background: 'transparent',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '0 24px',
    position: 'relative',
    overflowX: 'hidden',
  },
  navbar: {
    width: '100%',
    height: 'clamp(70px, 10vh, 90px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-start',
    background: 'linear-gradient(to right, #1e3a8a, #2563eb)',
    borderBottom: '2px solid rgba(37, 99, 235, 0.3)',
    zIndex: 100,
    marginBottom: 'clamp(20px, 5vh, 50px)',
    paddingLeft: 'clamp(20px, 5vw, 60px)',
    paddingRight: 'clamp(20px, 5vw, 60px)',
    boxShadow: '0 4px 12px rgba(30, 58, 138, 0.25)',
  },
  subHeaderSection: {
    width: '100%',
    display: 'flex',
    justifyContent: 'flex-start',
    marginBottom: 'clamp(12px, 3vh, 24px)',
    marginTop: 'clamp(-12px, -2vh, -6px)',
    zIndex: 90,
    paddingLeft: 'clamp(20px, 5vw, 60px)',
  },
  logoSection: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  logoText: {
    fontFamily: "var(--font-display)",
    fontWeight: '900',
    fontSize: 'clamp(18px, 3vw, 24px)',
    letterSpacing: '-1px',
    color: '#ffffff',
  },
  logoDot: {
    color: '#ffffff',
    fontSize: '22px',
    fontWeight: '900',
  },
  logoCounterBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: 'rgba(37, 99, 235, 0.12)',
    border: '1px solid rgba(37, 99, 235, 0.25)',
    borderRadius: '100px',
    padding: '8px 16px',
    boxShadow: '0 2px 8px rgba(37, 99, 235, 0.1)',
    marginLeft: '0',
    backdropFilter: 'blur(4px)',
  },
  badgePulseDot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: '#0055ff',
    animation: 'pulse 1.5s infinite',
  },
  badgeText: {
    fontSize: 'clamp(9px, 1vw, 11px)',
    fontWeight: '700',
    fontFamily: 'var(--font-mono)',
    color: '#1e3a8a',
    letterSpacing: '0.3px',
  },
  navLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: 'clamp(16px, 3vw, 40px)',
    marginLeft: 'auto',
    marginRight: 'auto',
  },
  navLink: {
    fontFamily: 'var(--font-body)',
    fontSize: 'clamp(11px, 1.2vw, 14px)',
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.85)',
    textDecoration: 'none',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    transition: 'color 0.2s',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
  },
  navLinkActive: {
    fontFamily: 'var(--font-body)',
    fontSize: 'clamp(11px, 1.2vw, 14px)',
    fontWeight: '800',
    color: '#ffffff',
    textDecoration: 'none',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
  },
  authSection: {
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
  },
  spotifyLoginBtn: {
    background: '#1DB954',
    color: '#ffffff',
    border: 'none',
    borderRadius: '100px',
    padding: '10px 22px',
    fontSize: '12.5px',
    fontWeight: '700',
    fontFamily: 'var(--font-body)',
    cursor: 'pointer',
    boxShadow: '0 4px 15px rgba(29, 185, 84, 0.25)',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    transition: 'all 0.25s',
  },
  spotifySvgIcon: {
    width: 16,
    height: 16,
  },
  spotifyUserPill: {
    background: 'rgba(255, 255, 255, 0.15)',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    borderRadius: '100px',
    padding: '6px 14px',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  spotifyIconDot: {
    fontSize: '8px',
  },
  spotifyUserName: {
    fontSize: 'clamp(11px, 1.2vw, 14px)',
    fontWeight: '700',
    color: '#ffffff',
    fontFamily: 'var(--font-body)',
  },
  logoutBtn: {
    background: 'rgba(255, 255, 255, 0.2)',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    borderRadius: '100px',
    padding: '6px 14px',
    fontSize: '12px',
    fontWeight: '600',
    color: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s',
    marginLeft: '8px',
  },
  mainContent: {
    width: '100%',
    maxWidth: '480px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '24px',
    zIndex: 10,
    flex: 1,
    marginTop: '20px',
    marginBottom: '40px',
  },
  ipodSection: {
    display: 'flex',
    justifyContent: 'center',
    filter: 'drop-shadow(0 20px 45px rgba(0, 85, 255, 0.08))',
  },
  preFooter: {
    width: '100%',
    maxWidth: '1100px',
    padding: '40px 0',
    borderTop: '1px solid rgba(0, 0, 0, 0.06)',
    marginTop: '60px',
    zIndex: 10,
  },
  preFooterGrid: {
    display: 'grid',
    gridTemplateColumns: '1.2fr 0.8fr',
    gap: '40px',
  },
  preFooterColumnLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  preFooterTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '15px',
    fontWeight: '900',
    letterSpacing: '1px',
    color: '#000000',
  },
  preFooterDesc: {
    fontFamily: 'var(--font-body)',
    fontSize: '13px',
    color: 'rgba(0, 0, 0, 0.6)',
    lineHeight: '1.6',
    maxWidth: '540px',
  },
  preFooterColumnRight: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    justifyContent: 'center',
  },
  footerLinkItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontFamily: 'var(--font-body)',
    fontSize: '13.5px',
    fontWeight: '700',
    color: '#000000',
    textDecoration: 'none',
    borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
    paddingBottom: '8px',
    transition: 'all 0.2s',
  },
  arrowIcon: {
    color: '#0055ff',
    fontWeight: 'bold',
  },
  footer: {
    width: '100%',
    maxWidth: '1100px',
    paddingBottom: '40px',
    zIndex: 10,
  },
  footerDivider: {
    height: '1px',
    background: 'rgba(0, 0, 0, 0.06)',
    width: '100%',
    marginBottom: '20px',
  },
  footerBottomRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '16px',
  },
  footerCopyright: {
    fontFamily: 'var(--font-body)',
    fontSize: '12.5px',
    color: 'rgba(0, 0, 0, 0.5)',
  },
  footerSubLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: '24px',
  },
  footerSubLinkBtn: {
    fontFamily: 'var(--font-body)',
    fontSize: '12.5px',
    color: 'rgba(0, 0, 0, 0.5)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
    transition: 'color 0.2s',
  },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(250, 249, 246, 0.8)',
    backdropFilter: 'blur(12px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    animation: 'fadeIn 0.25s',
  },
  modalContent: {
    width: '90%',
    maxWidth: '520px',
    background: '#ffffff',
    border: '1px solid rgba(0, 0, 0, 0.08)',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.06)',
    borderRadius: '24px',
    padding: '32px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    animation: 'fadeUp 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
    paddingBottom: '16px',
  },
  modalTitle: {
    fontFamily: 'var(--font-display)',
    fontWeight: '900',
    fontSize: '18px',
    color: '#0055ff',
    letterSpacing: '1px',
    textTransform: 'uppercase',
  },
  modalCloseBtn: {
    fontSize: '28px',
    fontWeight: '300',
    color: 'rgba(0, 0, 0, 0.4)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
    lineHeight: '20px',
    transition: 'color 0.2s',
  },
  modalBody: {
    display: 'flex',
    flexDirection: 'column',
  },
  modalText: {
    fontFamily: 'var(--font-body)',
    fontSize: '14px',
    color: 'rgba(0, 0, 0, 0.7)',
    lineHeight: '1.6',
    marginBottom: '12px',
  },
  modalList: {
    paddingLeft: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  modalListItem: {
    fontFamily: 'var(--font-body)',
    fontSize: '13.5px',
    color: 'rgba(0, 0, 0, 0.7)',
    lineHeight: '1.5',
  },
  faqBlock: {
    marginBottom: '16px',
  },
  faqQuestion: {
    fontFamily: 'var(--font-body)',
    fontSize: '14px',
    fontWeight: '700',
    color: '#000000',
    marginBottom: '6px',
  },
  faqAnswer: {
    fontFamily: 'var(--font-body)',
    fontSize: '13px',
    color: 'rgba(0, 0, 0, 0.6)',
    lineHeight: '1.5',
  },
};
