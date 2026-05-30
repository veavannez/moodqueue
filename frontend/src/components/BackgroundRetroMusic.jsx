import React, { useEffect, useRef } from 'react';

export default function BackgroundRetroMusic() {
  const canvasRef = useRef(null);
  const mouse = useRef({ x: -1000, y: -1000, targetX: -1000, targetY: -1000, active: false });
  const lastSpawn = useRef({ x: 0, y: 0 });
  const particles = useRef([]);
  const bokehParticles = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId;

    // Handle resizing
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Track global window mousemove to prevent blocking timeline clicks/drags
    const handleMouseMove = (e) => {
      mouse.current.targetX = e.clientX;
      mouse.current.targetY = e.clientY;
      mouse.current.active = true;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Initialize bokeh highlights (drifting bubbles along the wave like the image reference)
    if (bokehParticles.current.length === 0) {
      for (let i = 0; i < 35; i++) {
        bokehParticles.current.push({
          x: Math.random() * window.innerWidth,
          yOffset: (Math.random() - 0.5) * 75,
          size: 1.5 + Math.random() * 6,
          speed: 0.15 + Math.random() * 0.35,
          maxAlpha: 0.12 + Math.random() * 0.28,
          phaseShift: Math.random() * Math.PI
        });
      }
    }

    let phase = 0;

    // Main animation loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const width = canvas.width;
      const height = canvas.height;
      const centerY = height * 0.4; // Moved higher in the page

      // 1. Easing mouse coordinates
      if (mouse.current.active) {
        mouse.current.x += (mouse.current.targetX - mouse.current.x) * 0.15;
        mouse.current.y += (mouse.current.targetY - mouse.current.y) * 0.15;
      }

      phase += 0.02; // Faster phase for spectrum-like movement

      // 2. Draw 8-bit blocky soundwave
      const blockSize = 15;
      const gap = 3;
      const step = blockSize + gap;

      for (let x = 0; x < width; x += step) {
        const dx = x - mouse.current.x;

        // Envelope: 0 at edges, 1 in center, creates the overall diamond-like shape
        const envelope = Math.pow(Math.sin((x / width) * Math.PI), 1.4);

        // Calculate amplitude combining multiple frequencies
        let baseAmp = (
          Math.sin(x * 0.015 + phase * 1.5) * 30 +
          Math.sin(x * 0.04 - phase) * 20 +
          Math.sin(x * 0.008 + phase * 0.8) * 45
        );
        
        let targetAmp = Math.abs(baseAmp) * envelope * 1.8 + 12;
        let yOffset = 0;

        // Mouse interaction: bend the wave and increase amplitude based on proximity
        if (mouse.current.active && Math.abs(dx) < 280) {
          const proximityFactor = Math.pow(1 - Math.abs(dx) / 280, 1.5);
          
          // Bend the center line towards the mouse
          const targetYOffset = mouse.current.y - centerY;
          yOffset = targetYOffset * proximityFactor * 0.6 * envelope;
          
          // Amplify the wave near the mouse
          const distY = Math.abs(mouse.current.y - centerY);
          targetAmp += (distY * 0.4 + 20) * proximityFactor * envelope;
        }

        // Calculate how many blocks to draw based on amplitude
        let numBlocks = Math.floor(targetAmp / step);
        const currentCenterY = Math.round((centerY + yOffset) / step) * step; // lock to grid vertically

        // Draw blocks up and down
        for (let i = 0; i <= numBlocks; i++) {
          const alphaFade = Math.max(0.15, 1 - (i / (numBlocks + 1)) * 0.6);
          const r = 0;
          const g = 110 + (130 * (i / (Math.max(numBlocks, 1)))); // shift cyan-ish towards tips
          const b = 255;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alphaFade})`;

          // Draw top block
          ctx.fillRect(x, currentCenterY - i * step, blockSize, blockSize);
          
          // Draw bottom block (skip i=0 to avoid double-drawing the center block)
          if (i > 0) {
            ctx.fillRect(x, currentCenterY + i * step, blockSize, blockSize);
          }
        }
      }



      animationFrameId = requestAnimationFrame(render);
    };

    render();

    // Cleanup
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div style={styles.container}>
      {/* Stark Newsprint background */}
      <div style={styles.canvasWrapper}>
        <canvas ref={canvasRef} style={styles.canvas} />
      </div>
      {/* Blueprints Grid */}
      <div style={styles.gridOverlay} />
      {/* Vignette */}
      <div style={styles.vignette} />
      {/* Center airbrush blue spray orb */}
      <div style={styles.blueSprayOrb} />
    </div>
  );
}

const styles = {
  container: {
    position: 'absolute',
    inset: 0,
    zIndex: 0,
    pointerEvents: 'none',
    overflow: 'hidden',
    background: '#FAF9F6',
  },
  canvasWrapper: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  canvas: {
    display: 'block',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  gridOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundImage: `
      linear-gradient(rgba(0, 85, 255, 0.02) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 85, 255, 0.02) 1px, transparent 1px)
    `,
    backgroundSize: '48px 48px',
    pointerEvents: 'none',
    opacity: 0.8,
  },
  vignette: {
    position: 'absolute',
    inset: 0,
    background: 'radial-gradient(circle, rgba(250,249,246,0) 40%, rgba(0,0,0,0.01) 70%, rgba(0,0,0,0.03) 100%)',
    pointerEvents: 'none',
  },
  blueSprayOrb: {
    position: 'absolute',
    top: '40%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '600px',
    height: '600px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(0, 120, 255, 0.45) 0%, rgba(0, 85, 255, 0.25) 30%, rgba(0, 85, 255, 0.08) 60%, rgba(0, 85, 255, 0) 100%)',
    filter: 'blur(85px)',
    mixBlendMode: 'multiply',
    opacity: 0.9,
    pointerEvents: 'none',
    animation: 'pulse 6s ease-in-out infinite',
  },
};
