export type JerseyPattern =
  | 'solid'
  | 'vertical_stripes'
  | 'chest_band'
  | 'side_panels'
  | 'diagonal_sash'
  | 'checker';

export type ShortsPattern =
  | 'solid'
  | 'side_stripe'
  | 'hem_trim'
  | 'bolt_trim'
  | 'double_band';

export type GameMode = 'SOLO' | 'PASS_AND_PLAY' | 'DAILY_CHALLENGE';

export type CourtThemeId = 'park' | 'beach' | 'rooftop' | 'neon';

export type BallSkinId = 'classic' | 'money' | 'gold' | 'flame';

export interface ColorSwatch {
  id: string;
  name: string;
  primary: string;
  accent: string;
}

export interface TeamKit {
  teamName: string;
  jerseyColor: string;
  jerseyAccent: string;
  jerseyPattern: JerseyPattern;
  shortsColor: string;
  shortsAccent: string;
  shortsPattern: ShortsPattern;
  skinTone: string;
  headbandColor: string;
}

export type RainIntensity = 'clear' | 'drizzle' | 'rain' | 'storm';

export interface WeatherState {
  windSpeed: number; // 0 - 24 mph
  windAngleDeg: number; // 0 = right (+X), 90 = toward hoop (-Z), 180 = left (-X), 270 = away from hoop (+Z)
  rain: RainIntensity;
  rainFactor: number; // 0, 0.3, 0.65, 1.0
}

export interface ShotSpot {
  id: number;
  name: string;
  shortName: string;
  angleLabel: string;
  courtX: number; // meters relative to hoop center (negative = left, positive = right)
  courtZ: number; // meters out from hoop plane (positive = toward shooter)
}

export type ShotStage = 'IDLE' | 'POWER' | 'ACCURACY' | 'FLYING' | 'RESULT';

export type GamePhase =
  | 'SETUP'
  | 'PLAYING'
  | 'LEVEL_CLEAR'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export interface LevelConfig {
  level: number;
  title: string;
  pointsNeeded: number;
  cumulativeTarget: number;
  ballsPerSpot: number;
  powerSpeed: number; // units per second (0-100 scale)
  accuracySpeed: number;
  targetZoneWidth: number; // percentage width
  maxWind: number;
  rainWeights: Record<RainIntensity, number>;
  weatherShiftIntervalSec: number;
}

export interface ShotOutcome {
  made: boolean;
  swish: boolean;
  bank: boolean;
  bullseye: boolean;
  isMoneyBall: boolean;
  rimHits: number;
  pointsAwarded: number;
  label: string;
  callout?: string;
  spotId: number;
}

export interface LeaderboardEntry {
  id: string;
  teamName: string;
  mode: GameMode;
  score: number;
  won: boolean;
  levelReached: number;
  clockMinutesAtEnd: number; // 0..720
  shotsMade: number;
  shotsTaken: number;
  bestStreak: number;
  jerseyColor: string;
  shortsColor: string;
  createdAt: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  target: number;
  badgeColor: string;
  badgeIcon: 'basketball' | 'compass' | 'rain' | 'wind' | 'swish' | 'flame' | 'clock' | 'trophy' | 'target' | 'iron';
}

export interface AchievementProgress {
  progress: Record<string, number>;
  unlockedAt: Record<string, string>;
  spotsScoredAllTime: number[];
}

export interface CourtThemeDef {
  id: CourtThemeId;
  name: string;
  subtitle: string;
  unlockBadgesRequired: number;
}

export interface BallSkinDef {
  id: BallSkinId;
  name: string;
  subtitle: string;
  unlockBadgesRequired: number;
}
