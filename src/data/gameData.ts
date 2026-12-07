import {
  AchievementDefinition,
  BallSkinDef,
  ColorSwatch,
  CourtThemeDef,
  JerseyPattern,
  LevelConfig,
  RainIntensity,
  ShortsPattern,
  ShotSpot,
  TeamKit,
  WeatherState,
} from '../types/game';

export const TOTAL_GAME_MINUTES = 720; // 12:00 PM -> 12:00 AM
export const IN_GAME_MINUTES_PER_REAL_SECOND = 2; // 2 minutes per real-time second
export const WIN_SCORE = 100;
export const DAILY_WIN_SCORE = 60;
export const PASS_PLAY_WIN_SCORE = 50;
export const POINTS_PER_BASKET = 3;
export const MONEY_BALL_POINTS = 6;
export const BULLSEYE_BONUS = 1;

export const KIT_SWATCHES: ColorSwatch[] = [
  { id: 'blaze-orange', name: 'Street Orange', primary: '#f97316', accent: '#fef08a' },
  { id: 'chicago-red', name: 'Bulls Crimson', primary: '#dc2626', accent: '#ffffff' },
  { id: 'celtics-green', name: 'Park Emerald', primary: '#16a34a', accent: '#f8fafc' },
  { id: 'royal-blue', name: 'Asphalt Royal', primary: '#2563eb', accent: '#fde047' },
  { id: 'gold-rush', name: 'Trophy Gold', primary: '#eab308', accent: '#1e1b4b' },
  { id: 'purple-reign', name: 'Metro Violet', primary: '#7c3aed', accent: '#facc15' },
  { id: 'teal-heat', name: 'Miami Teal', primary: '#0d9488', accent: '#fb7185' },
  { id: 'obsidian', name: 'Midnight Black', primary: '#1e293b', accent: '#f97316' },
  { id: 'chalk-white', name: 'Chalk White', primary: '#f1f5f9', accent: '#ef4444' },
  { id: 'sky-ice', name: 'Sky Cyan', primary: '#0284c7', accent: '#fef9c3' },
];

export const SKIN_TONES: { id: string; name: string; color: string }[] = [
  { id: 'tone-1', name: 'Light', color: '#f3c6a5' },
  { id: 'tone-2', name: 'Warm', color: '#d99b72' },
  { id: 'tone-3', name: 'Bronze', color: '#a86b43' },
  { id: 'tone-4', name: 'Deep', color: '#6b3e26' },
];

export const JERSEY_PATTERNS: { id: JerseyPattern; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'vertical_stripes', label: 'Pinstripes' },
  { id: 'chest_band', label: 'Chest Band' },
  { id: 'side_panels', label: 'Side Panels' },
  { id: 'diagonal_sash', label: 'Diagonal Sash' },
  { id: 'checker', label: 'Pixel Check' },
];

export const SHORTS_PATTERNS: { id: ShortsPattern; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'side_stripe', label: 'Side Stripe' },
  { id: 'hem_trim', label: 'Hem Trim' },
  { id: 'bolt_trim', label: 'Arcade Bolt' },
  { id: 'double_band', label: 'Double Band' },
];

export const DEFAULT_KIT: TeamKit = {
  teamName: 'METRO BALLERS',
  jerseyColor: '#f97316',
  jerseyAccent: '#fef08a',
  jerseyPattern: 'chest_band',
  shortsColor: '#1e293b',
  shortsAccent: '#f97316',
  shortsPattern: 'side_stripe',
  skinTone: '#a86b43',
  headbandColor: '#dc2626',
};

export const DEFAULT_P2_KIT: TeamKit = {
  teamName: 'BROOKLYN KINGS',
  jerseyColor: '#2563eb',
  jerseyAccent: '#fde047',
  jerseyPattern: 'vertical_stripes',
  shortsColor: '#1e293b',
  shortsAccent: '#fde047',
  shortsPattern: 'double_band',
  skinTone: '#d99b72',
  headbandColor: '#fde047',
};

export const COURT_THEMES: CourtThemeDef[] = [
  { id: 'park', name: 'North Tce', subtitle: 'City boulevard blacktop', unlockBadgesRequired: 0 },
  { id: 'beach', name: 'Glenelg', subtitle: 'Palms & ocean sunset', unlockBadgesRequired: 2 },
  { id: 'rooftop', name: 'Rundle Mall', subtitle: 'High-rise city cage', unlockBadgesRequired: 4 },
  { id: 'neon', name: 'Hindley St', subtitle: 'Electric midnight court', unlockBadgesRequired: 6 },
];

export const BALL_SKINS: BallSkinDef[] = [
  { id: 'classic', name: 'Street Leather', subtitle: 'Pro outdoor orange', unlockBadgesRequired: 0 },
  { id: 'money', name: 'All-Star Stripe', subtitle: 'Red-white-blue retro', unlockBadgesRequired: 1 },
  { id: 'gold', name: '24K Trophy', subtitle: 'Championship gold', unlockBadgesRequired: 3 },
  { id: 'flame', name: 'Inferno Core', subtitle: 'Blazing arcade ember', unlockBadgesRequired: 5 },
];

export const SHOT_SPOTS: ShotSpot[] = [
  { id: 0, name: 'Left Corner', shortName: 'L-CORNER', angleLabel: 'Side 0°', courtX: -6.7, courtZ: 1.5 },
  { id: 1, name: 'Left Wing', shortName: 'L-WING', angleLabel: '45° Left', courtX: -4.9, courtZ: 5.1 },
  { id: 2, name: 'Top of Key', shortName: 'FRONT', angleLabel: 'Front 90°', courtX: 0, courtZ: 7.25 },
  { id: 3, name: 'Right Wing', shortName: 'R-WING', angleLabel: '45° Right', courtX: 4.9, courtZ: 5.1 },
  { id: 4, name: 'Right Corner', shortName: 'R-CORNER', angleLabel: 'Side 180°', courtX: 6.7, courtZ: 1.5 },
];

export const LEVEL_CONFIGS: LevelConfig[] = [
  {
    level: 1,
    title: 'NOON WARMUP',
    pointsNeeded: 12,
    cumulativeTarget: 12,
    ballsPerSpot: 5,
    powerSpeed: 48,
    accuracySpeed: 53,
    targetZoneWidth: 30,
    maxWind: 7,
    rainWeights: { clear: 0.78, drizzle: 0.22, rain: 0, storm: 0 },
    weatherShiftIntervalSec: 16,
  },
  {
    level: 2,
    title: 'AFTERNOON BREEZE',
    pointsNeeded: 15,
    cumulativeTarget: 27,
    ballsPerSpot: 5,
    powerSpeed: 67,
    accuracySpeed: 74,
    targetZoneWidth: 24,
    maxWind: 12,
    rainWeights: { clear: 0.45, drizzle: 0.35, rain: 0.2, storm: 0 },
    weatherShiftIntervalSec: 13,
  },
  {
    level: 3,
    title: 'GOLDEN HOUR GUSTS',
    pointsNeeded: 21,
    cumulativeTarget: 48,
    ballsPerSpot: 5,
    powerSpeed: 86,
    accuracySpeed: 94,
    targetZoneWidth: 18,
    maxWind: 17,
    rainWeights: { clear: 0.25, drizzle: 0.35, rain: 0.32, storm: 0.08 },
    weatherShiftIntervalSec: 11,
  },
  {
    level: 4,
    title: 'DUSK DOWNPOUR',
    pointsNeeded: 24,
    cumulativeTarget: 72,
    ballsPerSpot: 5,
    powerSpeed: 106,
    accuracySpeed: 115,
    targetZoneWidth: 14,
    maxWind: 21,
    rainWeights: { clear: 0.12, drizzle: 0.25, rain: 0.4, storm: 0.23 },
    weatherShiftIntervalSec: 9,
  },
  {
    level: 5,
    title: 'MIDNIGHT STORM',
    pointsNeeded: 30,
    cumulativeTarget: 102,
    ballsPerSpot: 5,
    powerSpeed: 124,
    accuracySpeed: 132,
    targetZoneWidth: 10,
    maxWind: 25,
    rainWeights: { clear: 0.08, drizzle: 0.18, rain: 0.36, storm: 0.38 },
    weatherShiftIntervalSec: 8,
  },
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-splash',
    title: 'First Splash',
    description: 'Sink your first 3-pointer in the battle.',
    target: 1,
    badgeColor: '#f97316',
    badgeIcon: 'basketball',
  },
  {
    id: 'arc-tour',
    title: 'Around the Arc',
    description: 'Score from all 5 shooting spots around the 3-point line.',
    target: 5,
    badgeColor: '#38bdf8',
    badgeIcon: 'compass',
  },
  {
    id: 'rainmaker',
    title: 'Rainmaker',
    description: 'Drain 5 shots during rain or storm weather.',
    target: 5,
    badgeColor: '#60a5fa',
    badgeIcon: 'rain',
  },
  {
    id: 'wind-whisperer',
    title: 'Wind Whisperer',
    description: 'Sink 5 shots when wind speed is 12 mph or stronger.',
    target: 5,
    badgeColor: '#34d399',
    badgeIcon: 'wind',
  },
  {
    id: 'pure-swish',
    title: 'Nothing But Net',
    description: 'Hit 10 clean swishes without touching the rim.',
    target: 10,
    badgeColor: '#facc15',
    badgeIcon: 'swish',
  },
  {
    id: 'hot-hand',
    title: 'Heatin Up!',
    description: 'Make 4 shots in a row in a single run.',
    target: 4,
    badgeColor: '#ef4444',
    badgeIcon: 'flame',
  },
  {
    id: 'beat-the-clock',
    title: 'Daylight Hustler',
    description: 'Reach Level 3 before the clock passes 6:00 PM.',
    target: 1,
    badgeColor: '#fb923c',
    badgeIcon: 'clock',
  },
  {
    id: 'sharp-shooter',
    title: 'Deadeye Arc',
    description: 'Clear any level with 60% or higher shooting accuracy.',
    target: 1,
    badgeColor: '#a78bfa',
    badgeIcon: 'target',
  },
  {
    id: 'century-club',
    title: '100-Point Legend',
    description: 'Reach 100 total points before the clock strikes midnight.',
    target: 1,
    badgeColor: '#eab308',
    badgeIcon: 'trophy',
  },
  {
    id: 'iron-man',
    title: 'Park Regular',
    description: 'Launch 100 total 3-point attempts across all games.',
    target: 100,
    badgeColor: '#94a3b8',
    badgeIcon: 'iron',
  },
];

export function formatClockTime(elapsedMinutes: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_GAME_MINUTES, Math.floor(elapsedMinutes)));
  if (clamped >= TOTAL_GAME_MINUTES) {
    return '12:00 AM';
  }
  const totalFromNoon = 12 * 60 + clamped;
  const hour24 = Math.floor(totalFromNoon / 60) % 24;
  const minute = totalFromNoon % 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute.toString().padStart(2, '0')} ${period}`;
}

export function formatWindDirection(angleDeg: number): string {
  const normalized = ((angleDeg % 360) + 360) % 360;
  if (normalized < 22.5 || normalized >= 337.5) return 'RIGHT →';
  if (normalized < 67.5) return 'IN-RIGHT ↗';
  if (normalized < 112.5) return 'TAILWIND ↑';
  if (normalized < 157.5) return 'IN-LEFT ↖';
  if (normalized < 202.5) return 'LEFT ←';
  if (normalized < 247.5) return 'OUT-LEFT ↙';
  if (normalized < 292.5) return 'HEADWIND ↓';
  return 'OUT-RIGHT ↘';
}

export function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Deterministic seeded PRNG for Daily Challenge mode
export function createSeededRandom(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type DailyTwistId = 'DOUBLE_MONEY' | 'GALE_GAUNTLET' | 'SNIPER_NIGHT' | 'BLITZ_CLOCK';

export interface DailyChallengeBrief {
  dateKey: string;
  courtTheme: CourtThemeDef;
  startLevelIdx: number;
  startClockMinutes: number;
  targetScore: number;
  twistId: DailyTwistId;
  twistLabel: string;
  twistDescription: string;
}

const DAILY_TWISTS: {
  id: DailyTwistId;
  label: string;
  description: string;
}[] = [
  {
    id: 'DOUBLE_MONEY',
    label: 'DOUBLE MONEY',
    description: 'Last 2 balls on every rack are 6-PT Money Balls!',
  },
  {
    id: 'GALE_GAUNTLET',
    label: 'GALE GAUNTLET',
    description: '+6 MPH extra street wind on every shot!',
  },
  {
    id: 'SNIPER_NIGHT',
    label: 'SNIPER NIGHT',
    description: 'Tighter green zone (-4%) with high-stakes dusk winds!',
  },
  {
    id: 'BLITZ_CLOCK',
    label: 'BLITZ TEMPO',
    description: '15% faster shot meters in a 6 PM sprint to 60 PTS!',
  },
];

export function getDailyChallengeBrief(dateKey = getTodayDateKey()): DailyChallengeBrief {
  const rng = createSeededRandom(`DAILY-BRIEF-${dateKey}`);
  const courtIdx = Math.floor(rng() * COURT_THEMES.length);
  const twistIdx = Math.floor(rng() * DAILY_TWISTS.length);
  const twist = DAILY_TWISTS[twistIdx] ?? DAILY_TWISTS[0];
  return {
    dateKey,
    courtTheme: COURT_THEMES[courtIdx] ?? COURT_THEMES[0],
    startLevelIdx: 2, // Starts at Level 3 (6:00 PM Golden Hour Gusts)
    startClockMinutes: 360, // 6:00 PM -> 6 hours to Midnight
    targetScore: DAILY_WIN_SCORE,
    twistId: twist.id,
    twistLabel: twist.label,
    twistDescription: twist.description,
  };
}

export function pickWeatherFromWeights(
  levelIndex: number,
  rng: () => number = Math.random
): WeatherState {
  const cfg = LEVEL_CONFIGS[levelIndex] ?? LEVEL_CONFIGS[0];
  const r = rng();
  let acc = 0;
  let rain: RainIntensity = 'clear';
  for (const key of ['clear', 'drizzle', 'rain', 'storm'] as RainIntensity[]) {
    acc += cfg.rainWeights[key];
    if (r <= acc) {
      rain = key;
      break;
    }
  }
  const rainFactorMap: Record<RainIntensity, number> = {
    clear: 0,
    drizzle: 0.3,
    rain: 0.65,
    storm: 1.0,
  };
  return {
    windSpeed: Math.round(rng() * cfg.maxWind),
    windAngleDeg: Math.round(rng() * 360),
    rain,
    rainFactor: rainFactorMap[rain],
  };
}

export function computeShotLaunchVelocity(
  spotId: number,
  power: number,
  accuracy: number
): { startX: number; startY: number; startZ: number; vx: number; vy: number; vz: number; flightTime: number } {
  const spot = SHOT_SPOTS[spotId] ?? SHOT_SPOTS[2];
  const startX = spot.courtX;
  const startY = 2.22;
  const startZ = spot.courtZ;

  const dx = -startX;
  const dz = -startZ;
  const dist = Math.hypot(dx, dz);

  const flightTime = 0.86 + dist * 0.044;
  const g = 9.81;

  const idealVx = dx / flightTime;
  const idealVz = dz / flightTime;
  const idealVy = (3.05 - startY + 0.5 * g * flightTime * flightTime) / flightTime;

  const powerRatio = 0.82 + (power / 100) * 0.36;
  const aimOffsetRad = (((accuracy - 50) / 50) * 9 * Math.PI) / 180;
  const cosA = Math.cos(aimOffsetRad);
  const sinA = Math.sin(aimOffsetRad);

  const rotVx = idealVx * cosA - idealVz * sinA;
  const rotVz = idealVx * sinA + idealVz * cosA;

  return {
    startX,
    startY,
    startZ,
    vx: rotVx * powerRatio,
    vy: idealVy * (1 + (powerRatio - 1) * 0.72),
    vz: rotVz * powerRatio,
    flightTime,
  };
}

/**
 * Computes exact initial launch velocity (vx, vy, vz) so that under pure Newtonian
 * gravity + wind + rain drag, the ball naturally arcs smoothly into target (tx, ty, tz)
 * with ZERO mid-air artificial bending!
 */
export function solveNaturalBallisticVelocity(
  spotId: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  weather: WeatherState
): { startX: number; startY: number; startZ: number; vx: number; vy: number; vz: number } {
  const spot = SHOT_SPOTS[spotId] ?? SHOT_SPOTS[2];
  const startX = spot.courtX;
  const startY = 2.22;
  const startZ = spot.courtZ;

  const dist = Math.hypot(targetX - startX, targetZ - startZ);
  const T = 0.88 + dist * 0.045; // clean natural arc duration

  const windRad = (weather.windAngleDeg * Math.PI) / 180;
  const windAccelX = Math.cos(windRad) * weather.windSpeed * 0.135;
  const windAccelZ = -Math.sin(windRad) * weather.windSpeed * 0.135;
  const gravity = 9.81 * (1 + weather.rainFactor * 0.14);
  const airDrag = weather.rainFactor * 0.16;

  // Initial guess without drag
  let vx = (targetX - startX - 0.5 * windAccelX * T * T) / T;
  let vz = (targetZ - startZ - 0.5 * windAccelZ * T * T) / T;
  let vy = (targetY - startY + 0.5 * gravity * T * T) / T;

  // 7 iterative shooting-method passes with exact same sub-stepping as CourtCanvas
  const subDt = T / 60;
  for (let iter = 0; iter < 7; iter++) {
    let x = startX;
    let y = startY;
    let z = startZ;
    let cvx = vx;
    let cvy = vy;
    let cvz = vz;

    for (let s = 0; s < 60; s++) {
      cvx += (windAccelX - cvx * airDrag) * subDt;
      cvz += (windAccelZ - cvz * airDrag) * subDt;
      cvy -= gravity * subDt;
      x += cvx * subDt;
      y += cvy * subDt;
      z += cvz * subDt;
    }

    vx += (targetX - x) / T;
    vy += (targetY - y) / T;
    vz += (targetZ - z) / T;
  }

  return { startX, startY, startZ, vx, vy, vz };
}

function evaluateShotMissDistance(
  spotId: number,
  power: number,
  accuracy: number,
  weather: WeatherState
): number {
  const launch = computeShotLaunchVelocity(spotId, power, accuracy);
  let x = launch.startX;
  let y = launch.startY;
  let z = launch.startZ;
  let vx = launch.vx;
  let vy = launch.vy;
  let vz = launch.vz;

  const windRad = (weather.windAngleDeg * Math.PI) / 180;
  const windAccelX = Math.cos(windRad) * weather.windSpeed * 0.135;
  const windAccelZ = -Math.sin(windRad) * weather.windSpeed * 0.135;
  const gravity = 9.81 * (1 + weather.rainFactor * 0.14);
  const airDrag = weather.rainFactor * 0.16;
  const dt = 0.02;

  for (let step = 0; step < 120; step++) {
    const prevX = x;
    const prevY = y;
    const prevZ = z;

    vx += (windAccelX - vx * airDrag) * dt;
    vz += (windAccelZ - vz * airDrag) * dt;
    vy -= gravity * dt;

    x += vx * dt;
    y += vy * dt;
    z += vz * dt;

    if (prevY >= 3.05 && y < 3.05 && vy < 0) {
      const frac = (prevY - 3.05) / (prevY - y);
      const crossX = prevX + (x - prevX) * frac;
      const crossZ = prevZ + (z - prevZ) * frac;
      return Math.hypot(crossX, crossZ);
    }
    if (y < 0.2) {
      return 5 + Math.hypot(x, z);
    }
  }
  return 10;
}

export function computeOptimalShotTargets(
  spotId: number,
  weather: WeatherState
): { targetPower: number; targetAccuracy: number } {
  let bestP = 50;
  let bestA = 50;
  let bestErr = evaluateShotMissDistance(spotId, bestP, bestA, weather);

  for (const stepSize of [12, 6, 3, 1.5, 0.75]) {
    for (const dp of [-stepSize, 0, stepSize]) {
      for (const da of [-stepSize, 0, stepSize]) {
        if (dp === 0 && da === 0) continue;
        const candP = Math.max(8, Math.min(92, bestP + dp));
        const candA = Math.max(8, Math.min(92, bestA + da));
        const err = evaluateShotMissDistance(spotId, candP, candA, weather);
        if (err < bestErr) {
          bestErr = err;
          bestP = candP;
          bestA = candA;
        }
      }
    }
  }

  return {
    targetPower: Math.round(bestP),
    targetAccuracy: Math.round(bestA),
  };
}

export function computeEffectiveTargetZoneWidth(
  baseWidth: number,
  weather: WeatherState,
  onFire = false
): number {
  const rainMod =
    weather.rain === 'clear'
      ? 2
      : weather.rain === 'drizzle'
      ? 0
      : weather.rain === 'rain'
      ? -2
      : -3;
  const fireMod = onFire ? 5 : 0;
  return Math.max(8, Math.min(46, baseWidth + rainMod + fireMod));
}

export function computeMeterZone(
  targetCenter: number,
  zoneWidth: number
): { left: number; right: number; width: number; center: number } {
  const left = Math.max(0, Math.min(100 - zoneWidth, targetCenter - zoneWidth / 2));
  const right = left + zoneWidth;
  return { left, right, width: zoneWidth, center: targetCenter };
}

export function isInGreenZone(
  value: number,
  targetCenter: number,
  zoneWidth: number
): boolean {
  const { left, right } = computeMeterZone(targetCenter, zoneWidth);
  return value >= left - 0.5 && value <= right + 0.5;
}

export function isInBullseyeZone(
  value: number,
  targetCenter: number,
  zoneWidth: number
): boolean {
  const halfBull = Math.max(2.2, zoneWidth * 0.14);
  return Math.abs(value - targetCenter) <= halfBull;
}
