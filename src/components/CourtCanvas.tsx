import React, { useEffect, useRef } from 'react';
import {
  BULLSEYE_BONUS,
  computeEffectiveTargetZoneWidth,
  computeOptimalShotTargets,
  computeShotLaunchVelocity,
  formatClockTime,
  isInBullseyeZone,
  isInGreenZone,
  MONEY_BALL_POINTS,
  POINTS_PER_BASKET,
  SHOT_SPOTS,
  solveNaturalBallisticVelocity,
  TOTAL_GAME_MINUTES,
} from '../data/gameData';
import { soundEngine } from '../audio/soundEngine';
import {
  BallSkinId,
  CourtThemeId,
  ShotOutcome,
  ShotStage,
  TeamKit,
  WeatherState,
} from '../types/game';
import { drawPixelPlayer, PlayerFacing } from './PixelPlayerPreview';

export interface PendingShotPayload {
  id: number;
  spotId: number;
  power: number; // 0 - 100
  accuracy: number; // 0 - 100
  targetZoneWidth: number;
  weather: WeatherState;
  isMoneyBall: boolean;
  onFire: boolean;
}

interface CourtCanvasProps {
  kit: TeamKit;
  courtTheme: CourtThemeId;
  ballSkin: BallSkinId;
  clockMinutes: number;
  currentSpotId: number;
  ballsLeftAtSpot: number;
  ballsPerSpot: number;
  levelNumber: number;
  shotStage: ShotStage;
  weather: WeatherState;
  pendingShot: PendingShotPayload | null;
  onShotComplete: (outcome: ShotOutcome) => void;
  isPaused: boolean;
  streak: number;
  onFire: boolean;
  isMoneyBall: boolean;
  gustWarning: string | null;
}

interface BallState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  rimHits: number;
  hitBackboard: boolean;
  scored: boolean;
  autoMake: boolean;
  bullseye: boolean;
  isMoneyBall: boolean;
  onFire: boolean;
  resolved: boolean;
  elapsed: number;
  postResolveTimer: number;
  bounces: number;
  trail: { x: number; y: number; z: number }[];
  spotId: number;
  weather: WeatherState;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface WindParticle {
  x: number;
  y: number;
  size: number;
  phase: number;
}

interface Callout {
  text: string;
  subText?: string;
  color: string;
  x: number;
  y: number;
  timer: number;
}

interface Pigeon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scaredTimer: number;
  baseX: number;
  baseY: number;
}

const CANVAS_W = 384;
const CANVAS_H = 240;

// 3D -> 2D perspective projection
function project3D(wx: number, wy: number, wz: number): { sx: number; sy: number; scale: number } {
  const camY = 4.4;
  const camZ = 14.8;
  const pitch = 0.135;
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const dx = wx;
  const dy = wy - camY;
  const dz = Math.max(1.5, camZ - wz);

  const rz = dz * cosP - dy * sinP;
  const ry = dz * sinP + dy * cosP;
  const scale = 275 / Math.max(1.2, rz);

  return {
    sx: 192 + dx * scale,
    sy: 102 - ry * scale,
    scale,
  };
}

function lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * clamped);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * clamped);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * clamped);
  return `rgb(${r},${g},${b})`;
}

export const CourtCanvas: React.FC<CourtCanvasProps> = ({
  kit,
  courtTheme,
  ballSkin,
  clockMinutes,
  currentSpotId,
  ballsLeftAtSpot,
  ballsPerSpot,
  levelNumber,
  shotStage,
  weather,
  pendingShot,
  onShotComplete,
  isPaused,
  streak,
  onFire,
  isMoneyBall,
  gustWarning,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    kit,
    courtTheme,
    ballSkin,
    clockMinutes,
    currentSpotId,
    ballsLeftAtSpot,
    ballsPerSpot,
    levelNumber,
    shotStage,
    weather,
    isPaused,
    streak,
    onFire,
    isMoneyBall,
    gustWarning,
    onShotComplete,
  });
  propsRef.current = {
    kit,
    courtTheme,
    ballSkin,
    clockMinutes,
    currentSpotId,
    ballsLeftAtSpot,
    ballsPerSpot,
    levelNumber,
    shotStage,
    weather,
    isPaused,
    streak,
    onFire,
    isMoneyBall,
    gustWarning,
    onShotComplete,
  };

  const lastShotIdRef = useRef<number>(0);
  const netSwishTimerRef = useRef<number>(0);
  const rimShakeTimerRef = useRef<number>(0);
  const screenShakeTimerRef = useRef<number>(0);
  const slowMoTimerRef = useRef<number>(0);
  const shooterPoseTimerRef = useRef<number>(0);
  const celebrateTimerRef = useRef<number>(0);
  const defenderXRef = useRef<number>(0);
  const defenderZRef = useRef<number>(3.2);
  const defenderJumpRef = useRef<number>(0);
  const calloutRef = useRef<Callout | null>(null);

  const pigeonsRef = useRef<Pigeon[]>([
    { baseX: 28, baseY: 132, x: 28, y: 132, vx: 0, vy: 0, scaredTimer: 0 },
    { baseX: 44, baseY: 136, x: 44, y: 136, vx: 0, vy: 0, scaredTimer: 0 },
    { baseX: 344, baseY: 134, x: 344, y: 134, vx: 0, vy: 0, scaredTimer: 0 },
  ]);

  const ballRef = useRef<BallState>({
    active: false,
    x: 0,
    y: 2,
    z: 7,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    rimHits: 0,
    hitBackboard: false,
    scored: false,
    autoMake: false,
    bullseye: false,
    isMoneyBall: false,
    onFire: false,
    resolved: false,
    elapsed: 0,
    postResolveTimer: 0,
    bounces: 0,
    trail: [],
    spotId: 2,
    weather,
  });

  const rainDropsRef = useRef<RainDrop[]>(
    Array.from({ length: 120 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      len: 5 + Math.random() * 6,
      speed: 190 + Math.random() * 110,
    }))
  );

  const windParticlesRef = useRef<WindParticle[]>(
    Array.from({ length: 18 }, () => ({
      x: Math.random() * CANVAS_W,
      y: 45 + Math.random() * 170,
      size: Math.random() > 0.5 ? 2 : 1,
      phase: Math.random() * Math.PI * 2,
    }))
  );

  // Trigger new shot when pendingShot changes
  useEffect(() => {
    if (!pendingShot || pendingShot.id === lastShotIdRef.current) return;
    lastShotIdRef.current = pendingShot.id;

    const { targetPower, targetAccuracy } = computeOptimalShotTargets(
      pendingShot.spotId,
      pendingShot.weather
    );
    const effectiveWidth = computeEffectiveTargetZoneWidth(
      pendingShot.targetZoneWidth,
      pendingShot.weather,
      pendingShot.onFire
    );
    const inPowerGreen = isInGreenZone(pendingShot.power, targetPower, effectiveWidth);
    const inAccGreen = isInGreenZone(pendingShot.accuracy, targetAccuracy, effectiveWidth);
    const autoMake = inPowerGreen && inAccGreen;
    const bullseye =
      autoMake &&
      isInBullseyeZone(pendingShot.power, targetPower, effectiveWidth) &&
      isInBullseyeZone(pendingShot.accuracy, targetAccuracy, effectiveWidth);

    let launch: { startX: number; startY: number; startZ: number; vx: number; vy: number; vz: number };
    if (autoMake) {
      // Pre-solve exact parabolic ballistic arc through the hoop under real wind & rain!
      const spreadScale = bullseye ? 0 : 0.055;
      const offsetX = Math.max(
        -0.06,
        Math.min(0.06, ((pendingShot.accuracy - targetAccuracy) / (effectiveWidth * 0.5)) * spreadScale)
      );
      const offsetZ = Math.max(
        -0.05,
        Math.min(0.05, ((pendingShot.power - targetPower) / (effectiveWidth * 0.5)) * spreadScale)
      );
      launch = solveNaturalBallisticVelocity(
        pendingShot.spotId,
        offsetX,
        3.05,
        offsetZ,
        pendingShot.weather
      );
    } else {
      launch = computeShotLaunchVelocity(pendingShot.spotId, pendingShot.power, pendingShot.accuracy);
    }

    ballRef.current = {
      active: true,
      x: launch.startX,
      y: launch.startY,
      z: launch.startZ,
      vx: launch.vx,
      vy: launch.vy,
      vz: launch.vz,
      spin: 0,
      rimHits: 0,
      hitBackboard: false,
      scored: false,
      autoMake,
      bullseye,
      isMoneyBall: pendingShot.isMoneyBall,
      onFire: pendingShot.onFire,
      resolved: false,
      elapsed: 0,
      postResolveTimer: 0,
      bounces: 0,
      trail: [],
      spotId: pendingShot.spotId,
      weather: pendingShot.weather,
    };

    shooterPoseTimerRef.current = 0.45;
    if (propsRef.current.levelNumber >= 4) {
      defenderJumpRef.current = 0.45;
    }
    soundEngine.playShoot();
    soundEngine.triggerHaptic('medium');
  }, [pendingShot]);

  useEffect(() => {
    let animId = 0;
    let lastTime = performance.now();
    let frameTick = 0;

    const finishShot = (b: BallState, made: boolean) => {
      b.resolved = true;
      b.scored = made;
      b.postResolveTimer = 0.65;

      const swish = made && b.rimHits === 0 && !b.hitBackboard;
      const bank = made && b.hitBackboard;
      const basePts = b.isMoneyBall ? MONEY_BALL_POINTS : POINTS_PER_BASKET;
      const bonusPts = made && b.bullseye ? BULLSEYE_BONUS : 0;
      const pointsAwarded = made ? basePts + bonusPts : 0;

      let label = 'MISS!';
      let subText: string | undefined;
      let color = '#f87171';

      if (made) {
        if (b.isMoneyBall) {
          label = `MONEY BALL! +${pointsAwarded}`;
          subText = b.bullseye ? 'BULLSEYE BONUS!' : 'DOUBLE POINTS!';
          color = '#fde047';
          screenShakeTimerRef.current = 0.22;
        } else if (b.bullseye) {
          label = `BULLSEYE SWISH! +${pointsAwarded}`;
          subText = 'FROM DOWNTOWN!';
          color = '#fde047';
          screenShakeTimerRef.current = 0.16;
        } else if (swish) {
          label = `SWISH! +${pointsAwarded}`;
          subText = propsRef.current.streak + 1 >= 3 ? "HE'S HEATING UP!" : undefined;
          color = '#fde047';
        } else if (bank) {
          label = `BANK IN! +${pointsAwarded}`;
          color = '#4ade80';
        } else {
          label = `BUCKET! +${pointsAwarded}`;
          color = '#4ade80';
        }

        netSwishTimerRef.current = 0.6;
        celebrateTimerRef.current = 0.65;
        if (swish || b.isMoneyBall) {
          soundEngine.playSwish();
        } else {
          soundEngine.playScoreChime();
        }
        const isImpressive =
          swish ||
          bank ||
          b.isMoneyBall ||
          b.bullseye ||
          propsRef.current.onFire ||
          propsRef.current.streak >= 1 ||
          propsRef.current.weather.windSpeed >= 12 ||
          propsRef.current.weather.rain === 'rain' ||
          propsRef.current.weather.rain === 'storm';
        soundEngine.playCrowdCheer(isImpressive);
        soundEngine.triggerHaptic('success');
      } else if (b.rimHits > 0) {
        label = 'RIM OUT!';
        color = '#fb923c';
        soundEngine.playCrowdGasp();
        soundEngine.triggerHaptic('error');
      } else if (b.hitBackboard) {
        label = 'OFF GLASS!';
        color = '#f87171';
        soundEngine.playCrowdGasp();
        soundEngine.triggerHaptic('error');
      } else {
        label = 'AIRBALL!';
        color = '#f87171';
        soundEngine.triggerHaptic('error');
      }

      calloutRef.current = {
        text: label,
        subText,
        color,
        x: 192,
        y: 66,
        timer: 1.15,
      };

      propsRef.current.onShotComplete({
        made,
        swish,
        bank,
        bullseye: made && b.bullseye,
        isMoneyBall: b.isMoneyBall,
        rimHits: b.rimHits,
        pointsAwarded,
        label,
        callout: subText,
        spotId: b.spotId,
      });
    };

    const stepPhysics = (dt: number) => {
      const b = ballRef.current;
      if (!b.active) return;

      const subSteps = 3;
      const subDt = dt / subSteps;
      const w = b.weather;
      const windRad = (w.windAngleDeg * Math.PI) / 180;
      const windAccelX = Math.cos(windRad) * w.windSpeed * 0.135;
      const windAccelZ = -Math.sin(windRad) * w.windSpeed * 0.135;
      const gravity = 9.81 * (1 + w.rainFactor * 0.14);
      const airDrag = w.rainFactor * 0.16;

      for (let s = 0; s < subSteps; s++) {
        const prevY = b.y;
        const prevZ = b.z;

        b.vx += (windAccelX - b.vx * airDrag) * subDt;
        b.vz += (windAccelZ - b.vz * airDrag) * subDt;
        b.vy -= gravity * subDt;

        b.x += b.vx * subDt;
        b.y += b.vy * subDt;
        b.z += b.vz * subDt;

        // Backboard collision (only if not pre-solved autoMake swish)
        if (
          !b.autoMake &&
          prevZ >= -0.22 &&
          b.z < -0.22 &&
          b.z > -0.55 &&
          Math.abs(b.x) <= 0.94 &&
          b.y >= 2.84 &&
          b.y <= 3.98 &&
          b.vy > -12
        ) {
          b.z = -0.22;
          b.vz = Math.abs(b.vz) * 0.62;
          b.vx *= 0.85;
          b.vy *= 0.85;
          b.hitBackboard = true;
          soundEngine.playBackboardHit();
          soundEngine.triggerHaptic('light');
        }

        // Rim torus collision at (0, 3.05, 0), radius 0.24
        const radialDist = Math.hypot(b.x, b.z);
        const rimRadius = 0.24;
        const rimY = 3.05;
        const ballRadius = 0.12;

        // Check basket score cleanly along natural parabola passing through hoop plane
        if (!b.resolved && prevY >= rimY && b.y < rimY && b.vy < 0 && radialDist < (b.autoMake ? 0.24 : 0.195)) {
          finishShot(b, true);
        } else if (!b.autoMake && radialDist > 0.01 && Math.abs(b.y - rimY) < ballRadius + 0.03) {
          const rimClosestX = (b.x / radialDist) * rimRadius;
          const rimClosestZ = (b.z / radialDist) * rimRadius;
          const dx = b.x - rimClosestX;
          const dy = b.y - rimY;
          const dz = b.z - rimClosestZ;
          const distToTorus = Math.hypot(dx, dy, dz);

          if (distToTorus < ballRadius + 0.025 && distToTorus > 0.0001) {
            const nx = dx / distToTorus;
            const ny = dy / distToTorus;
            const nz = dz / distToTorus;

            const dot = b.vx * nx + b.vy * ny + b.vz * nz;
            if (dot < 0) {
              const restitution = 0.56;
              b.vx -= (1 + restitution) * dot * nx;
              b.vy -= (1 + restitution) * dot * ny;
              b.vz -= (1 + restitution) * dot * nz;
              const push = ballRadius + 0.028 - distToTorus;
              b.x += nx * push;
              b.y += ny * push;
              b.z += nz * push;

              b.rimHits++;
              rimShakeTimerRef.current = 0.24;
              screenShakeTimerRef.current = 0.16;
              slowMoTimerRef.current = 0.24;
              soundEngine.playRimHit();
              soundEngine.triggerHaptic('light');
            }
          }
        }

        // Floor bounce at y = 0.12
        if (b.y <= 0.12) {
          b.y = 0.12;
          if (Math.abs(b.vy) > 0.9) {
            const impact = Math.min(1, Math.abs(b.vy) / 9);
            b.vy = Math.abs(b.vy) * 0.62;
            b.vx *= 0.82;
            b.vz *= 0.82;
            b.bounces++;
            soundEngine.playBounce(impact);
            // Scatter pigeons on bounce!
            pigeonsRef.current.forEach((p, idx) => {
              if (p.scaredTimer <= 0) {
                p.scaredTimer = 1.4;
                p.vx = (idx % 2 === 0 ? -1 : 1) * (18 + Math.random() * 14);
                p.vy = -(22 + Math.random() * 14);
              }
            });
          } else {
            b.vy = 0;
            b.vx *= 0.94;
            b.vz *= 0.94;
          }

          if (!b.resolved) {
            finishShot(b, false);
          }
        }
      }

      b.elapsed += dt;
      b.spin += dt * 12;
      if (frameTick % 2 === 0 && !b.resolved) {
        b.trail.push({ x: b.x, y: b.y, z: b.z });
        if (b.trail.length > 12) b.trail.shift();
      }

      if (!b.resolved && b.elapsed > 3.2) {
        finishShot(b, false);
      }

      if (b.resolved) {
        b.postResolveTimer -= dt;
        if (b.postResolveTimer <= 0 || b.bounces >= 3) {
          b.active = false;
        }
      }
    };

    const drawBasketball = (
      ctx: CanvasRenderingContext2D,
      bx: number,
      by: number,
      bw: number,
      spin: number,
      skin: BallSkinId,
      money: boolean,
      fire: boolean
    ) => {
      if (fire) {
        ctx.fillStyle = frameTick % 6 < 3 ? 'rgba(249, 115, 22, 0.45)' : 'rgba(253, 224, 71, 0.45)';
        ctx.fillRect(bx - 2, by - 2, bw + 4, bw + 4);
      }

      if (money || skin === 'money') {
        // Red, White, Blue Money Ball stripes
        const stripeH = Math.max(1, Math.floor(bw / 3));
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(bx, by, bw, stripeH);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(bx, by + stripeH, bw, stripeH);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(bx, by + stripeH * 2, bw, Math.max(1, bw - stripeH * 2));
      } else if (skin === 'gold') {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(bx, by, bw, bw);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(bx + 1, by, Math.max(1, bw - 2), 1);
        ctx.fillStyle = '#854d0e';
        const seamShift = Math.floor(spin) % 2 === 0 ? 0 : 1;
        ctx.fillRect(bx, by + Math.floor(bw / 2) + seamShift - 1, bw, 1);
      } else if (skin === 'flame') {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(bx, by, bw, bw);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(bx + 1, by + 1, Math.max(1, bw - 2), Math.max(1, Math.floor(bw / 2)));
      } else {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(bx, by, bw, bw);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(bx + 1, by, Math.max(1, bw - 2), 1);
        ctx.fillStyle = '#7c2d12';
        const seamShift = Math.floor(spin) % 2 === 0 ? 0 : 1;
        ctx.fillRect(bx, by + Math.floor(bw / 2) + seamShift - 1, bw, 1);
      }
    };

    const drawScene = (ctx: CanvasRenderingContext2D, dt: number) => {
      const {
        kit: currentKit,
        courtTheme: theme,
        ballSkin: skin,
        clockMinutes: mins,
        currentSpotId: spotId,
        ballsLeftAtSpot: ballsLeft,
        ballsPerSpot: rackSize,
        levelNumber: lvl,
        shotStage: stage,
        weather: curWeather,
        streak: curStreak,
        onFire: isOnFire,
        isMoneyBall: moneyBallActive,
        gustWarning: gustWarn,
      } = propsRef.current;

      ctx.save();
      if (screenShakeTimerRef.current > 0) {
        const sx = Math.round((Math.random() - 0.5) * 4);
        const sy = Math.round((Math.random() - 0.5) * 4);
        ctx.translate(sx, sy);
      }

      const dayProgress = Math.max(0, Math.min(1, mins / TOTAL_GAME_MINUTES));
      const isNight = dayProgress > 0.66 || theme === 'neon';
      const isDusk = (dayProgress > 0.42 && dayProgress <= 0.66) || theme === 'beach';

      // 1. Dynamic Sky Gradient (with Theme accents)
      let skyTop: [number, number, number];
      let skyBot: [number, number, number];
      if (theme === 'neon') {
        skyTop = [8, 9, 26];
        skyBot = [49, 16, 66];
      } else if (theme === 'beach') {
        skyTop = dayProgress > 0.65 ? [15, 23, 56] : [14, 116, 144];
        skyBot = dayProgress > 0.65 ? [88, 28, 135] : [251, 146, 60];
      } else if (dayProgress < 0.35) {
        skyTop = [37, 99, 235];
        skyBot = [165, 208, 250];
      } else if (dayProgress < 0.65) {
        const t = (dayProgress - 0.35) / 0.3;
        skyTop = [
          Math.round(37 + (67 - 37) * t),
          Math.round(99 + (20 - 99) * t),
          Math.round(235 + (105 - 235) * t),
        ];
        skyBot = [
          Math.round(186 + (249 - 186) * t),
          Math.round(214 + (115 - 214) * t),
          Math.round(247 + (22 - 247) * t),
        ];
      } else {
        const t = (dayProgress - 0.65) / 0.35;
        skyTop = [
          Math.round(67 + (7 - 67) * t),
          Math.round(20 + (11 - 20) * t),
          Math.round(105 + (30 - 105) * t),
        ];
        skyBot = [
          Math.round(249 + (23 - 249) * t),
          Math.round(115 + (37 - 115) * t),
          Math.round(22 + (84 - 22) * t),
        ];
      }

      const stormDarken = curWeather.rainFactor * 0.4;
      const bands = 10;
      const skyHeight = 112;
      const bandH = Math.ceil(skyHeight / bands);
      for (let i = 0; i < bands; i++) {
        ctx.fillStyle = lerpColor(skyTop, skyBot, i / (bands - 1));
        ctx.fillRect(0, i * bandH, CANVAS_W, bandH);
      }
      if (stormDarken > 0) {
        ctx.fillStyle = `rgba(15, 23, 42, ${stormDarken})`;
        ctx.fillRect(0, 0, CANVAS_W, skyHeight);
      }

      // Stars
      if ((dayProgress > 0.6 || theme === 'neon') && curWeather.rainFactor < 0.6) {
        ctx.fillStyle = 'rgba(255, 252, 220, 0.85)';
        const stars = [
          [24, 14], [58, 22], [95, 10], [134, 28], [244, 15],
          [282, 26], [318, 12], [356, 20], [160, 12], [220, 22],
        ];
        stars.forEach(([sx, sy], idx) => {
          if ((frameTick + idx * 17) % 40 < 34) ctx.fillRect(sx, sy, 1, 1);
        });
      }

      // Celestial Body
      const celestialX = Math.round(44 + dayProgress * 296);
      const celestialY = Math.round(52 - Math.sin(dayProgress * Math.PI) * 34);
      if (dayProgress < 0.68 && theme !== 'neon') {
        ctx.fillStyle = isDusk ? '#fb923c' : '#fde047';
        ctx.fillRect(celestialX - 5, celestialY - 5, 10, 10);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(celestialX - 3, celestialY - 3, 6, 6);
      } else {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(celestialX - 4, celestialY - 4, 8, 8);
      }

      // Clouds
      const windPush = Math.cos((curWeather.windAngleDeg * Math.PI) / 180) * curWeather.windSpeed * 0.04;
      const cloudShift = (frameTick * (0.08 + Math.abs(windPush))) % (CANVAS_W + 60);
      const cloudColor = curWeather.rainFactor > 0.3
        ? '#475569'
        : isNight
        ? '#1e293b'
        : isDusk
        ? '#fdba74'
        : '#f8fafc';
      [0, 130, 260].forEach((base, idx) => {
        const cx = Math.round(((base + cloudShift) % (CANVAS_W + 60)) - 40);
        const cy = 18 + (idx % 2) * 14;
        ctx.fillStyle = cloudColor;
        ctx.fillRect(cx, cy, 28, 6);
        ctx.fillRect(cx + 5, cy - 4, 16, 4);
      });

      // 2. Theme-Specific Horizon & Architecture
      if (theme === 'beach') {
        // Ocean horizon + waves + sandy boardwalk + palm trees
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 82, CANVAS_W, 18);
        ctx.fillStyle = '#38bdf8';
        for (let x = (frameTick % 24) - 24; x < CANVAS_W; x += 24) {
          ctx.fillRect(x, 86, 10, 2);
          ctx.fillRect(x + 12, 92, 8, 2);
        }
        // Sand wall / boardwalk
        ctx.fillStyle = '#eab308';
        ctx.fillRect(0, 98, CANVAS_W, 18);
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(0, 98, CANVAS_W, 2);

        // Palm trees
        [22, 68, 320, 362].forEach((px, i) => {
          const sway = Math.round(Math.sin(frameTick * 0.06 + i) * (1 + curWeather.windSpeed * 0.1));
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px, 54, 4, 46);
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(px - 10 + sway, 48, 24, 5);
          ctx.fillRect(px - 6 + sway, 44, 16, 4);
          ctx.fillRect(px - 13 + sway, 53, 8, 3);
          ctx.fillRect(px + 9 + sway, 53, 8, 3);
        });
      } else {
        // Skyline Buildings (taller for rooftop, neon outlines for neon)
        const buildings = theme === 'rooftop'
          ? [
              [0, 38, 36, 74], [36, 48, 30, 64], [66, 30, 38, 82],
              [104, 54, 28, 58], [250, 46, 34, 66], [284, 28, 40, 84],
              [324, 44, 32, 68], [356, 36, 28, 76],
            ]
          : [
              [0, 58, 34, 54], [34, 68, 28, 44], [62, 50, 38, 62],
              [100, 72, 26, 40], [254, 64, 34, 48], [288, 48, 36, 64],
              [324, 66, 32, 46], [356, 56, 28, 56],
            ];
        buildings.forEach(([bx, by, bw, bh], idx) => {
          ctx.fillStyle = theme === 'neon' ? '#0b1024' : isNight ? '#0f172a' : isDusk ? '#3b2447' : '#334155';
          ctx.fillRect(bx, by, bw, bh);
          if (theme === 'neon') {
            ctx.strokeStyle = idx % 2 === 0 ? '#ec4899' : '#22d3ee';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
          }
          if (isNight || isDusk) {
            ctx.fillStyle = theme === 'neon' ? (idx % 2 === 0 ? '#22d3ee' : '#f472b6') : '#fde047';
            for (let wy = by + 6; wy < 104; wy += 9) {
              for (let wx = bx + 5; wx < bx + bw - 6; wx += 7) {
                if ((wx + wy + idx) % 3 === 0) {
                  ctx.fillRect(wx, wy, 3, 4);
                }
              }
            }
          }
        });

        // Baseline Wall
        ctx.fillStyle =
          theme === 'neon'
            ? '#1e1b4b'
            : theme === 'rooftop'
            ? '#334155'
            : isNight
            ? '#3f1d1d'
            : '#7c2d12';
        ctx.fillRect(0, 96, CANVAS_W, 20);
        ctx.fillStyle = theme === 'neon' ? '#ec4899' : isNight ? '#271010' : '#451a03';
        for (let y = 96; y < 116; y += theme === 'neon' ? 10 : 4) {
          ctx.fillRect(0, y, CANVAS_W, 1);
        }
        // Graffiti / Neon Sign
        ctx.fillStyle = theme === 'neon' ? '#22d3ee' : '#f97316';
        ctx.fillRect(14, 101, 24, 8);
        ctx.fillStyle = theme === 'neon' ? '#ec4899' : '#facc15';
        ctx.fillRect(18, 103, 16, 4);

        // Chain-link fence
        const fenceTop = theme === 'rooftop' ? 62 : 72;
        ctx.fillStyle = theme === 'neon' ? '#6366f1' : '#64748b';
        ctx.fillRect(0, fenceTop, CANVAS_W, 2);
        for (let x = 0; x < CANVAS_W; x += 28) {
          ctx.fillRect(x, fenceTop, 2, 116 - fenceTop);
        }
        ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
        for (let x = 0; x < CANVAS_W; x += 6) {
          for (let y = fenceTop + 2; y < 116; y += 6) {
            ctx.fillRect(x, y, 1, 1);
            ctx.fillRect(x + 3, y + 3, 1, 1);
          }
        }
      }

      // Sideline Spectators along the back wall!
      const crowdExcitement = curStreak >= 2 || celebrateTimerRef.current > 0;
      const spectatorX = [56, 70, 84, 118, 262, 276, 304, 318];
      const shirtColors = ['#ef4444', '#38bdf8', '#facc15', '#a855f7', '#22c55e', '#f97316', '#ec4899', '#e2e8f0'];
      spectatorX.forEach((sx, idx) => {
        const bounce = crowdExcitement ? Math.abs(Math.round(Math.sin(frameTick * 0.35 + idx) * 3)) : (frameTick + idx * 9) % 50 < 4 ? 1 : 0;
        const sy = 96 - bounce;
        // Legs / torso
        ctx.fillStyle = shirtColors[idx % shirtColors.length];
        ctx.fillRect(sx, sy - 7, 5, 6);
        // Head
        ctx.fillStyle = idx % 2 === 0 ? '#d99b72' : '#8d5524';
        ctx.fillRect(sx + 1, sy - 11, 3, 4);
        // Raised cheering arms when excited
        if (crowdExcitement) {
          ctx.fillStyle = shirtColors[idx % shirtColors.length];
          ctx.fillRect(sx - 1, sy - 10, 1, 4);
          ctx.fillRect(sx + 5, sy - 10, 1, 4);
        }
      });

      // Pulsing Pixel Boombox on left baseline
      const beatPulse = frameTick % 16 < 4 ? 1 : 0;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(92, 106 - beatPulse, 14, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(96, 104 - beatPulse, 6, 2);
      ctx.fillStyle = beatPulse ? '#fde047' : '#475569';
      ctx.fillRect(94, 108 - beatPulse, 3, 4);
      ctx.fillRect(101, 108 - beatPulse, 3, 4);

      // Streetlamp / Floodlight Poles
      [32, 352].forEach((lx) => {
        ctx.fillStyle = '#475569';
        ctx.fillRect(lx, 36, 3, 80);
        ctx.fillRect(lx - 4, 34, 11, 4);
        ctx.fillStyle = isNight || isDusk ? '#fef08a' : '#cbd5e1';
        ctx.fillRect(lx - 3, 37, 9, 3);
        if (isNight) {
          ctx.fillStyle = theme === 'neon' ? 'rgba(34, 211, 238, 0.08)' : 'rgba(254, 240, 138, 0.08)';
          ctx.beginPath();
          ctx.moveTo(lx - 4, 40);
          ctx.lineTo(lx - 46, 175);
          ctx.lineTo(lx + 48, 175);
          ctx.lineTo(lx + 6, 40);
          ctx.closePath();
          ctx.fill();
        }
      });

      // 3. Asphalt Half-Court
      const courtTopY = 116;
      const asphaltBase =
        theme === 'neon'
          ? '#0f1024'
          : theme === 'beach'
          ? '#475569'
          : theme === 'rooftop'
          ? '#3b4252'
          : isNight
          ? '#1e2433'
          : '#333b4d';
      const asphaltLight = theme === 'neon' ? '#1e1b4b' : '#3f495e';
      ctx.fillStyle = asphaltBase;
      ctx.fillRect(0, courtTopY, CANVAS_W, CANVAS_H - courtTopY);

      ctx.fillStyle = theme === 'beach' ? '#ca8a04' : '#1f2937';
      ctx.fillRect(0, courtTopY, CANVAS_W, 12);

      // Paint / Key
      const k1 = project3D(-2.45, 0, -0.5);
      const k2 = project3D(2.45, 0, -0.5);
      const k3 = project3D(2.45, 0, 5.2);
      const k4 = project3D(-2.45, 0, 5.2);
      ctx.fillStyle =
        theme === 'neon'
          ? '#701a75'
          : theme === 'beach'
          ? '#0d9488'
          : theme === 'rooftop'
          ? '#991b1b'
          : isNight
          ? '#1e3a5f'
          : '#2563eb';
      ctx.beginPath();
      ctx.moveTo(k1.sx, k1.sy);
      ctx.lineTo(k2.sx, k2.sy);
      ctx.lineTo(k3.sx, k3.sy);
      ctx.lineTo(k4.sx, k4.sy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = theme === 'neon' ? '#22d3ee' : '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Asphalt sheen
      ctx.fillStyle = curWeather.rainFactor > 0.2 ? '#475569' : asphaltLight;
      for (let i = 0; i < 45; i++) {
        const px = (i * 53) % CANVAS_W;
        const py = courtTopY + 14 + ((i * 29) % 105);
        ctx.fillRect(px, py, curWeather.rainFactor > 0.4 ? 5 : 2, 1);
      }

      // 3-Point Arc
      ctx.strokeStyle = theme === 'neon' ? '#ec4899' : '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const lcStart = project3D(-6.75, 0, -0.5);
      const lcEnd = project3D(-6.75, 0, 1.5);
      ctx.moveTo(lcStart.sx, lcStart.sy);
      ctx.lineTo(lcEnd.sx, lcEnd.sy);
      for (let a = 0; a <= 24; a++) {
        const theta = Math.PI - (a / 24) * Math.PI;
        const ax = Math.cos(theta) * 6.75;
        const az = 1.5 + Math.sin(theta) * 5.8;
        const pt = project3D(ax, 0, az);
        ctx.lineTo(pt.sx, pt.sy);
      }
      const rcEnd = project3D(6.75, 0, -0.5);
      ctx.lineTo(rcEnd.sx, rcEnd.sy);
      ctx.stroke();

      // 5 Shooting Spot Markers
      SHOT_SPOTS.forEach((sp) => {
        const p = project3D(sp.courtX, 0, sp.courtZ);
        const isCurrent = sp.id === spotId;
        const isDone = sp.id < spotId;
        ctx.fillStyle = isCurrent
          ? frameTick % 24 < 14
            ? '#fde047'
            : '#f97316'
          : isDone
          ? '#22c55e'
          : '#cbd5e1';
        ctx.fillRect(Math.round(p.sx - 6), Math.round(p.sy - 2), 12, 4);
        ctx.fillStyle = '#090b12';
        ctx.fillRect(Math.round(p.sx - 4), Math.round(p.sy - 1), 8, 2);
      });

      // Park Pigeons (peck near court corners, scatter on ball bounce!)
      pigeonsRef.current.forEach((p, idx) => {
        if (p.scaredTimer > 0) {
          p.scaredTimer -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 12 * dt;
          if (p.scaredTimer <= 0) {
            p.x = p.baseX;
            p.y = p.baseY;
            p.vx = 0;
            p.vy = 0;
          }
        }
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        if (px > 0 && px < CANVAS_W && py > 10 && py < CANVAS_H) {
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(px, py, 3, 2);
          ctx.fillStyle = '#64748b';
          const flap = p.scaredTimer > 0 && frameTick % 6 < 3 ? -2 : 0;
          ctx.fillRect(px + 1, py + flap, 2, 2);
          if (p.scaredTimer <= 0 && (frameTick + idx * 11) % 30 < 6) {
            ctx.fillStyle = '#f97316';
            ctx.fillRect(px + 3, py + 1, 1, 1);
          }
        }
      });

      // 4. Stanchion, Backboard & Digital Clock Above Backboard
      const poleBase = project3D(0, 0, -0.95);
      const poleTop = project3D(0, 3.4, -0.95);
      ctx.fillStyle = '#334155';
      ctx.fillRect(Math.round(poleBase.sx - 3), Math.round(poleTop.sy), 6, Math.round(poleBase.sy - poleTop.sy));
      ctx.fillStyle = '#64748b';
      ctx.fillRect(Math.round(poleBase.sx - 2), Math.round(poleTop.sy), 2, Math.round(poleBase.sy - poleTop.sy));

      const bbTL = project3D(-0.92, 3.98, -0.35);
      const bbBR = project3D(0.92, 2.86, -0.35);
      const bbW = Math.round(bbBR.sx - bbTL.sx);
      const bbH = Math.round(bbBR.sy - bbTL.sy);
      const bbX = Math.round(bbTL.sx);
      const bbY = Math.round(bbTL.sy);

      const clockW = 64;
      const clockH = 16;
      const clockX = Math.round(192 - clockW / 2);
      const clockY = bbY - clockH - 3;

      ctx.fillStyle = '#475569';
      ctx.fillRect(190, clockY + clockH, 4, 4);

      ctx.fillStyle = '#090b12';
      ctx.fillRect(clockX - 2, clockY - 2, clockW + 4, clockH + 4);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(clockX, clockY, clockW, clockH);

      const isUrgent = mins >= 630;
      const clockBlinkOff = isUrgent && frameTick % 20 >= 14;
      ctx.fillStyle = isUrgent ? (clockBlinkOff ? '#7f1d1d' : '#ff3b3b') : '#fbbf24';
      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatClockTime(mins), 192, clockY + clockH / 2 + 1);

      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.fillRect(bbX, bbY, bbW, bbH);
      ctx.strokeStyle = theme === 'neon' ? '#22d3ee' : '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(bbX, bbY, bbW, bbH);

      ctx.strokeStyle = theme === 'neon' ? '#ec4899' : '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(192 - 7, bbY + bbH - 13, 14, 10);

      // Rim & Net (with heat flames when On Fire!)
      const rimShakeY = rimShakeTimerRef.current > 0 ? Math.sin(frameTick * 1.8) * 1.5 : 0;
      const rimCenter = project3D(0, 3.05, 0);
      const rimLeft = project3D(-0.24, 3.05, 0);
      const rimRight = project3D(0.24, 3.05, 0);
      const rimRx = Math.max(5, Math.round((rimRight.sx - rimLeft.sx) / 2));
      const rimCy = Math.round(rimCenter.sy + rimShakeY);

      const netSway = netSwishTimerRef.current > 0
        ? Math.sin(frameTick * 0.9) * 3
        : Math.cos((curWeather.windAngleDeg * Math.PI) / 180) * (curWeather.windSpeed * 0.08);
      ctx.strokeStyle = isOnFire && netSwishTimerRef.current > 0 ? '#fde047' : '#f8fafc';
      ctx.lineWidth = 1;
      for (let n = -3; n <= 3; n++) {
        const topX = 192 + (n / 3) * (rimRx - 1);
        const botX = 192 + (n / 3) * (rimRx * 0.55) + netSway;
        ctx.beginPath();
        ctx.moveTo(topX, rimCy + 1);
        ctx.lineTo(botX, rimCy + 9);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(192 - rimRx * 0.72 + netSway * 0.5, rimCy + 5);
      ctx.lineTo(192 + rimRx * 0.72 + netSway * 0.5, rimCy + 5);
      ctx.stroke();

      ctx.fillStyle = '#ea580c';
      ctx.fillRect(Math.round(192 - rimRx), rimCy - 1, rimRx * 2, 3);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(Math.round(192 - rimRx + 1), rimCy - 1, rimRx * 2 - 2, 1);

      // 5. Wind Sock / Flag Pole
      const flagX = 336;
      const flagY = 62;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(flagX, flagY, 2, 54);
      const windXDir = Math.cos((curWeather.windAngleDeg * Math.PI) / 180);
      const windLen = Math.max(4, Math.round((curWeather.windSpeed / 24) * 18));
      const flagDir = windXDir >= 0 ? 1 : -1;
      const flutter = Math.sin(frameTick * (0.15 + curWeather.windSpeed * 0.02)) * 2;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(flagDir > 0 ? flagX + 2 : flagX - windLen, Math.round(flagY + 2 + flutter * 0.4), windLen, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(
        flagDir > 0 ? flagX + 2 + Math.floor(windLen / 2) : flagX - Math.floor(windLen / 2),
        Math.round(flagY + 2 + flutter * 0.4),
        Math.max(2, Math.floor(windLen / 3)),
        4
      );

      // 6. Ball Rack (last ball is Money Ball in red-white-blue!)
      const activeSpot = SHOT_SPOTS[spotId] ?? SHOT_SPOTS[2];
      const rackOffset = activeSpot.courtX < 0 ? 0.95 : -0.95;
      const rackPos = project3D(activeSpot.courtX + rackOffset, 0, activeSpot.courtZ - 0.1);
      ctx.fillStyle = '#475569';
      ctx.fillRect(Math.round(rackPos.sx - 10), Math.round(rackPos.sy - 7), 20, 2);
      ctx.fillRect(Math.round(rackPos.sx - 9), Math.round(rackPos.sy - 7), 2, 7);
      ctx.fillRect(Math.round(rackPos.sx + 7), Math.round(rackPos.sy - 7), 2, 7);
      const rackBalls = Math.max(0, Math.min(rackSize, ballsLeft - (ballRef.current.active ? 0 : 1)));
      for (let rb = 0; rb < rackBalls; rb++) {
        const rx = Math.round(rackPos.sx - 7 + rb * 4);
        const ry = Math.round(rackPos.sy - 11);
        const isLastRackMoney = rb === 0; // remaining last ball drawn leftmost or rightmost
        drawBasketball(ctx, rx, ry, 4, 0, skin, isLastRackMoney && rackBalls === 1, false);
      }

      // 6b. Defender Close-Out on Levels 4 & 5
      if (lvl >= 4) {
        const targetDefX = stage === 'ACCURACY' || stage === 'FLYING' ? activeSpot.courtX * 0.62 : activeSpot.courtX * 0.35;
        const targetDefZ = stage === 'ACCURACY' || stage === 'FLYING' ? Math.max(1.2, activeSpot.courtZ - 1.35) : 2.6;
        defenderXRef.current += (targetDefX - defenderXRef.current) * Math.min(1, dt * 4.5);
        defenderZRef.current += (targetDefZ - defenderZRef.current) * Math.min(1, dt * 4.5);
        const defJumpY = defenderJumpRef.current > 0 ? Math.sin((defenderJumpRef.current / 0.45) * Math.PI) * 0.65 : 0;
        const defProj = project3D(defenderXRef.current, defJumpY, defenderZRef.current);
        const dScale = Math.max(0.8, defProj.scale / 22);
        const dx = Math.round(defProj.sx);
        const dy = Math.round(defProj.sy);
        // Shadow
        const dShadow = project3D(defenderXRef.current, 0, defenderZRef.current);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(Math.round(dShadow.sx - 6), Math.round(dShadow.sy - 1), 12, 2);
        // Defender rival jersey (black & crimson)
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(Math.round(dx - 4 * dScale), Math.round(dy - 14 * dScale), Math.round(8 * dScale), Math.round(8 * dScale));
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(Math.round(dx - 4 * dScale), Math.round(dy - 21 * dScale), Math.round(8 * dScale), Math.round(8 * dScale));
        ctx.fillStyle = '#6b3e26';
        ctx.fillRect(Math.round(dx - 3 * dScale), Math.round(dy - 26 * dScale), Math.round(6 * dScale), Math.round(5 * dScale));
        // Raised contest arm
        ctx.fillStyle = '#6b3e26';
        ctx.fillRect(
          Math.round(dx + 3 * dScale),
          Math.round(dy - (defenderJumpRef.current > 0 || stage === 'ACCURACY' ? 32 : 22) * dScale),
          Math.round(2 * dScale),
          Math.round(11 * dScale)
        );
      }

      // 7. Pixel Shooter
      const shooterProj = project3D(activeSpot.courtX, 0, activeSpot.courtZ);
      const spriteScale = Math.max(0.85, shooterProj.scale / 22);
      let pose: 'idle' | 'crouch' | 'release' | 'celebrate' = 'idle';
      if (celebrateTimerRef.current > 0) pose = 'celebrate';
      else if (shooterPoseTimerRef.current > 0) pose = 'release';
      else if (stage === 'POWER' || stage === 'ACCURACY') pose = 'crouch';

      const hoopFacing: PlayerFacing =
        activeSpot.courtX < -1 ? 'hoop_right' : activeSpot.courtX > 1 ? 'hoop_left' : 'back';
      const facing: PlayerFacing =
        pose === 'celebrate' || pose === 'idle' ? 'front' : hoopFacing;

      if (isOnFire || curStreak >= 3) {
        ctx.fillStyle = frameTick % 8 < 4 ? 'rgba(249, 115, 22, 0.42)' : 'rgba(250, 204, 21, 0.42)';
        ctx.fillRect(
          Math.round(shooterProj.sx - 10 * spriteScale),
          Math.round(shooterProj.sy - 5 * spriteScale),
          Math.round(20 * spriteScale),
          Math.round(6 * spriteScale)
        );
      }

      drawPixelPlayer(ctx, currentKit, {
        x: shooterProj.sx,
        y: shooterProj.sy,
        scale: spriteScale,
        pose,
        facing,
        hasBall: !ballRef.current.active && stage !== 'RESULT',
        frameTick,
      });

      // 8. Active Basketball Trajectory + Shadow
      const b = ballRef.current;
      if (b.active) {
        b.trail.forEach((tp, idx) => {
          const pTrail = project3D(tp.x, tp.y, tp.z);
          const alpha = ((idx + 1) / b.trail.length) * (b.onFire ? 0.65 : 0.35);
          ctx.fillStyle = b.onFire
            ? idx % 2 === 0
              ? `rgba(249, 115, 22, ${alpha})`
              : `rgba(253, 224, 71, ${alpha})`
            : b.isMoneyBall
            ? `rgba(56, 189, 248, ${alpha})`
            : `rgba(251, 146, 60, ${alpha})`;
          const sz = b.onFire ? 4 : 3;
          ctx.fillRect(Math.round(pTrail.sx - 1), Math.round(pTrail.sy - 1), sz, sz);
        });

        const bShadow = project3D(b.x, 0, b.z);
        const shadowSize = Math.max(2, Math.round((bShadow.scale * 0.14) / (1 + b.y * 0.2)));
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(Math.round(bShadow.sx - shadowSize), Math.round(bShadow.sy - 1), shadowSize * 2, 2);

        const bProj = project3D(b.x, b.y, b.z);
        const br = Math.max(2.5, Math.round(bProj.scale * 0.14));
        drawBasketball(
          ctx,
          Math.round(bProj.sx - br),
          Math.round(bProj.sy - br),
          br * 2,
          b.spin,
          skin,
          b.isMoneyBall,
          b.onFire
        );
      }

      // 9. Wind Particles & Rain Weather Overlay
      const windDx = Math.cos((curWeather.windAngleDeg * Math.PI) / 180) * curWeather.windSpeed * 5;
      if (curWeather.windSpeed >= 4) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
        windParticlesRef.current.forEach((wp) => {
          wp.x += windDx * dt;
          wp.y += Math.sin(wp.phase + frameTick * 0.08) * 8 * dt;
          if (wp.x > CANVAS_W) wp.x -= CANVAS_W;
          if (wp.x < 0) wp.x += CANVAS_W;
          ctx.fillRect(Math.round(wp.x), Math.round(wp.y), wp.size * 2, 1);
        });
      }

      if (curWeather.rainFactor > 0) {
        const activeCount = Math.floor(rainDropsRef.current.length * curWeather.rainFactor);
        ctx.strokeStyle = curWeather.rain === 'storm' ? 'rgba(186, 230, 253, 0.65)' : 'rgba(147, 197, 253, 0.52)';
        ctx.lineWidth = 1;
        const windSlant = windDx * 0.06;
        ctx.beginPath();
        for (let i = 0; i < activeCount; i++) {
          const rd = rainDropsRef.current[i];
          rd.y += rd.speed * dt;
          rd.x += windSlant * rd.speed * dt * 0.05;
          if (rd.y > CANVAS_H) {
            rd.y = -10;
            rd.x = Math.random() * CANVAS_W;
          }
          if (rd.x > CANVAS_W) rd.x -= CANVAS_W;
          if (rd.x < 0) rd.x += CANVAS_W;

          ctx.moveTo(Math.round(rd.x), Math.round(rd.y));
          ctx.lineTo(Math.round(rd.x + windSlant), Math.round(rd.y + rd.len));
        }
        ctx.stroke();

        if (curWeather.rain === 'storm' && frameTick % 240 === 12) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        }
      }

      // 10. Money Ball / Gust Warning Canvas Badges
      if (moneyBallActive && frameTick % 24 < 18) {
        ctx.font = 'bold 7px "Press Start 2P", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#090b12';
        ctx.fillText('MONEY BALL 6 PTS', 9, 13);
        ctx.fillStyle = '#fde047';
        ctx.fillText('MONEY BALL 6 PTS', 8, 12);
      }

      if (gustWarn && frameTick % 16 < 11) {
        ctx.font = 'bold 7px "Press Start 2P", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#090b12';
        ctx.fillText(gustWarn, CANVAS_W - 7, 13);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(gustWarn, CANVAS_W - 8, 12);
      }

      // 11. Floating Shot Outcome Callout
      if (calloutRef.current) {
        const c = calloutRef.current;
        c.timer -= dt;
        c.y -= dt * 10;
        if (c.timer <= 0) {
          calloutRef.current = null;
        } else {
          ctx.font = 'bold 9px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#090b12';
          ctx.fillText(c.text, Math.round(c.x) + 1, Math.round(c.y) + 1);
          ctx.fillStyle = c.color;
          ctx.fillText(c.text, Math.round(c.x), Math.round(c.y));
          if (c.subText) {
            ctx.font = 'bold 7px "Press Start 2P", monospace';
            ctx.fillStyle = '#090b12';
            ctx.fillText(c.subText, Math.round(c.x) + 1, Math.round(c.y) + 13);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(c.subText, Math.round(c.x), Math.round(c.y) + 12);
          }
        }
      }

      ctx.restore();
    };

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let effectiveDt = rawDt;
      if (slowMoTimerRef.current > 0) {
        slowMoTimerRef.current -= rawDt;
        effectiveDt = rawDt * 0.42;
      }

      if (!propsRef.current.isPaused) {
        frameTick++;
        if (netSwishTimerRef.current > 0) netSwishTimerRef.current -= rawDt;
        if (rimShakeTimerRef.current > 0) rimShakeTimerRef.current -= rawDt;
        if (screenShakeTimerRef.current > 0) screenShakeTimerRef.current -= rawDt;
        if (shooterPoseTimerRef.current > 0) shooterPoseTimerRef.current -= rawDt;
        if (celebrateTimerRef.current > 0) celebrateTimerRef.current -= rawDt;
        if (defenderJumpRef.current > 0) defenderJumpRef.current -= rawDt;
        stepPhysics(effectiveDt);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          drawScene(ctx, propsRef.current.isPaused ? 0 : effectiveDt);
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="relative flex-1 min-h-0 w-full overflow-hidden pixel-box bg-[#090b12] flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="pixelated block w-full h-full object-contain"
      />
      <div className="crt-scanlines absolute inset-0" />
    </div>
  );
};
