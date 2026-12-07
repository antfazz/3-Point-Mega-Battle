import React, { useEffect, useRef } from 'react';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  phase: number;
  spinSpeed: number;
}

interface Streamer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  phase: number;
  freq: number;
  length: number;
  history: { x: number; y: number }[];
}

const CONFETTI_COLORS = [
  '#facc15', // gold
  '#f97316', // street orange
  '#4ade80', // emerald
  '#38bdf8', // sky blue
  '#f43f5e', // crimson
  '#e879f9', // magenta
  '#ffffff', // chalk white
];

export const VictoryConfettiCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      // Half-res pixel-art style scaled full screen
      canvas.width = Math.max(320, Math.floor(window.innerWidth / 2));
      canvas.height = Math.max(240, Math.floor(window.innerHeight / 2));
    };
    resize();
    window.addEventListener('resize', resize);

    const pieces: ConfettiPiece[] = [];
    const streamers: Streamer[] = [];

    const spawnBurst = (originX: number, originY: number, dirX: number) => {
      for (let i = 0; i < 42; i++) {
        const angle = -Math.PI / 2 + dirX * (0.2 + Math.random() * 0.75) + (Math.random() - 0.5) * 0.4;
        const speed = 130 + Math.random() * 210;
        pieces.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: Math.random() > 0.4 ? 4 : 3,
          h: Math.random() > 0.5 ? 3 : 2,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          phase: Math.random() * Math.PI * 2,
          spinSpeed: 4 + Math.random() * 7,
        });
      }
      for (let s = 0; s < 6; s++) {
        const angle = -Math.PI / 2 + dirX * (0.25 + Math.random() * 0.55);
        const speed = 170 + Math.random() * 140;
        streamers.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          phase: Math.random() * Math.PI * 2,
          freq: 6 + Math.random() * 5,
          length: 14,
          history: [],
        });
      }
    };

    // Initial double corner cannon burst!
    spawnBurst(20, canvas.height - 10, 1);
    spawnBurst(canvas.width - 20, canvas.height - 10, -1);

    // Continuous top rain confetti
    for (let i = 0; i < 65; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        vx: (Math.random() - 0.5) * 35,
        vy: 45 + Math.random() * 55,
        w: 3 + Math.floor(Math.random() * 2),
        h: 2 + Math.floor(Math.random() * 2),
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        spinSpeed: 3 + Math.random() * 5,
      });
    }

    let animId = 0;
    let lastTime = performance.now();
    let burstTimer = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      burstTimer += dt;

      if (burstTimer >= 2.6) {
        burstTimer = 0;
        spawnBurst(18, canvas.height - 8, 1);
        spawnBurst(canvas.width - 18, canvas.height - 8, -1);
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Update & draw confetti
        for (let i = pieces.length - 1; i >= 0; i--) {
          const p = pieces[i];
          p.vy += 120 * dt; // gravity
          p.vx *= 1 - 0.8 * dt; // air drag
          p.vy = Math.min(p.vy, 110); // terminal flutter speed
          p.phase += p.spinSpeed * dt;
          p.x += (p.vx + Math.sin(p.phase) * 24) * dt;
          p.y += p.vy * dt;

          if (p.y > canvas.height + 10) {
            if (pieces.length > 90) {
              pieces.splice(i, 1);
              continue;
            }
            p.y = -8;
            p.x = Math.random() * canvas.width;
            p.vy = 45 + Math.random() * 50;
            p.vx = (Math.random() - 0.5) * 30;
          }

          const flipScale = Math.abs(Math.cos(p.phase));
          const drawH = Math.max(1, Math.round(p.h * flipScale));
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.w, drawH);
        }

        // Update & draw curling ribbon streamers
        for (let i = streamers.length - 1; i >= 0; i--) {
          const st = streamers[i];
          st.vy += 135 * dt;
          st.vx *= 1 - 0.9 * dt;
          st.phase += st.freq * dt;
          st.x += (st.vx + Math.sin(st.phase) * 42) * dt;
          st.y += st.vy * dt;

          st.history.push({ x: st.x, y: st.y });
          if (st.history.length > st.length) st.history.shift();

          ctx.strokeStyle = st.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          st.history.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(Math.round(pt.x), Math.round(pt.y));
            else ctx.lineTo(Math.round(pt.x), Math.round(pt.y));
          });
          ctx.stroke();

          if (st.y > canvas.height + 40) {
            streamers.splice(i, 1);
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pixelated fixed inset-0 w-full h-full pointer-events-none z-50"
    />
  );
};

export const PixelTrophy: React.FC<{ size?: number }> = ({ size = 92 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let animId = 0;
    let tick = 0;

    const render = () => {
      tick++;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          const p = 2.5;
          const px = (gx: number, gy: number, gw: number, gh: number, color: string) => {
            ctx.fillStyle = color;
            ctx.fillRect(Math.round(gx * p), Math.round(gy * p), Math.ceil(gw * p), Math.ceil(gh * p));
          };

          // Cup rim
          px(6, 3, 18, 2, '#fef08a');
          // Cup body
          px(7, 5, 16, 8, '#eab308');
          px(8, 5, 4, 8, '#fde047'); // left shine
          px(19, 5, 4, 8, '#ca8a04'); // right shade
          // Tapered lower bowl
          px(9, 13, 12, 3, '#eab308');
          px(11, 16, 8, 2, '#ca8a04');

          // Trophy handles
          px(3, 5, 4, 2, '#facc15');
          px(3, 7, 2, 5, '#eab308');
          px(4, 11, 4, 2, '#ca8a04');

          px(23, 5, 4, 2, '#facc15');
          px(25, 7, 2, 5, '#eab308');
          px(22, 11, 4, 2, '#ca8a04');

          // Basketball emblem on cup
          px(13, 7, 4, 4, '#ea580c');
          px(14, 7, 2, 1, '#fb923c');
          px(13, 9, 4, 1, '#7c2d12');

          // Stem
          px(13, 18, 4, 5, '#eab308');
          px(14, 18, 1, 5, '#fef08a');

          // Pedestal base
          px(10, 23, 10, 2, '#facc15');
          px(7, 25, 16, 4, '#451a03');
          px(8, 26, 14, 2, '#78350f');
          px(11, 26, 8, 2, '#fef08a'); // plaque

          // Animated pixel sparkles
          const spPhase = Math.floor(tick / 14) % 4;
          const sparkles = [
            [4, 2],
            [25, 3],
            [2, 16],
            [27, 15],
          ];
          sparkles.forEach(([sx, sy], idx) => {
            if ((idx + spPhase) % 2 === 0) {
              px(sx, sy, 1, 3, '#ffffff');
              px(sx - 1, sy + 1, 3, 1, '#fef08a');
            }
          });
        }
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={76}
      height={76}
      style={{ width: size, height: size }}
      className="pixelated block"
    />
  );
};
