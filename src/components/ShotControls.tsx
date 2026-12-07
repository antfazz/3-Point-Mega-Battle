import React, { useMemo } from 'react';
import { CloudRain, Crosshair, Flame, Sparkles, Sun, Wind } from 'lucide-react';
import {
  computeEffectiveTargetZoneWidth,
  computeMeterZone,
  computeOptimalShotTargets,
  formatWindDirection,
  isInBullseyeZone,
  isInGreenZone,
  SHOT_SPOTS,
} from '../data/gameData';
import { GameMode, ShotStage, WeatherState } from '../types/game';

interface ShotControlsProps {
  gameMode: GameMode;
  activePlayer: 1 | 2;
  activeTeamName: string;
  shotStage: ShotStage;
  powerValue: number;
  lockedPower: number | null;
  accuracyValue: number;
  lockedAccuracy: number | null;
  weather: WeatherState;
  currentSpotId: number;
  ballsLeftAtSpot: number;
  ballsPerSpot: number;
  targetZoneWidth: number;
  levelNumber: number;
  isMoneyBall: boolean;
  onFire: boolean;
  gustWarning: string | null;
  onLockPower: () => void;
  onLockAccuracy: () => void;
}

export const ShotControls: React.FC<ShotControlsProps> = ({
  gameMode,
  activePlayer,
  activeTeamName,
  shotStage,
  powerValue,
  lockedPower,
  accuracyValue,
  lockedAccuracy,
  weather,
  currentSpotId,
  ballsLeftAtSpot,
  ballsPerSpot,
  targetZoneWidth,
  levelNumber,
  isMoneyBall,
  onFire,
  gustWarning,
  onLockPower,
  onLockAccuracy,
}) => {
  const spot = SHOT_SPOTS[currentSpotId] ?? SHOT_SPOTS[2];
  const canLockPower = shotStage === 'POWER';
  const canLockAccuracy = shotStage === 'ACCURACY';

  const { targetPower, targetAccuracy } = useMemo(
    () => computeOptimalShotTargets(currentSpotId, weather),
    [currentSpotId, weather]
  );

  const effectiveWidth = computeEffectiveTargetZoneWidth(targetZoneWidth, weather, onFire);
  const powerZone = computeMeterZone(targetPower, effectiveWidth);
  const accZone = computeMeterZone(targetAccuracy, effectiveWidth);

  const bullseyeWidth = Math.max(4.4, effectiveWidth * 0.28);
  const powerBullLeft = Math.max(0, Math.min(100 - bullseyeWidth, targetPower - bullseyeWidth / 2));
  const accBullLeft = Math.max(0, Math.min(100 - bullseyeWidth, targetAccuracy - bullseyeWidth / 2));

  const powerInZone = isInGreenZone(powerValue, targetPower, effectiveWidth);
  const accInZone = isInGreenZone(accuracyValue, targetAccuracy, effectiveWidth);

  const lockedPowerGreen =
    lockedPower !== null && isInGreenZone(lockedPower, targetPower, effectiveWidth);
  const lockedAccGreen =
    lockedAccuracy !== null && isInGreenZone(lockedAccuracy, targetAccuracy, effectiveWidth);

  const lockedPowerBull =
    lockedPower !== null && isInBullseyeZone(lockedPower, targetPower, effectiveWidth);
  const lockedAccBull =
    lockedAccuracy !== null && isInBullseyeZone(lockedAccuracy, targetAccuracy, effectiveWidth);

  const difficultyTierLabel =
    levelNumber === 1
      ? 'EASY WIDE'
      : levelNumber === 2
      ? 'MEDIUM'
      : levelNumber === 3
      ? 'CHALLENGE'
      : levelNumber === 4
      ? 'HARD TIGHT'
      : 'PRO NARROW';

  const rainLabel =
    weather.rain === 'clear'
      ? 'Clear'
      : weather.rain === 'drizzle'
      ? 'Drizzle'
      : weather.rain === 'rain'
      ? 'Rain'
      : 'Storm';

  return (
    <div
      className={`shrink-0 pixel-box p-2 sm:p-2.5 flex flex-col gap-1.5 ${
        gameMode === 'PASS_AND_PLAY'
          ? activePlayer === 1
            ? 'border-amber-300'
            : 'border-sky-300'
          : ''
      }`}
    >
      {/* Fixed 2-Line Non-Wrapping Header (Zero Layout Jump!) */}
      <div className="flex flex-col gap-1 border-b-2 border-slate-700 pb-1.5">
        <div className="h-5 flex items-center justify-between gap-2 overflow-hidden whitespace-nowrap">
          <div className="flex items-center gap-2 min-w-0 truncate">
            {gameMode === 'PASS_AND_PLAY' && (
              <span
                className={`font-pixel text-[8px] px-1.5 py-0.5 border border-white shrink-0 ${
                  activePlayer === 1 ? 'bg-amber-400 text-slate-950' : 'bg-sky-400 text-slate-950'
                }`}
              >
                P{activePlayer}: {activeTeamName}
              </span>
            )}
            <span className="font-pixel text-[9px] sm:text-[10px] text-amber-300 shrink-0">
              SPOT {currentSpotId + 1}/5: {spot.shortName}
            </span>
            <span className="font-retro text-base sm:text-lg leading-none text-slate-300 truncate">
              {spot.angleLabel} · Ball {ballsPerSpot - ballsLeftAtSpot + 1}/{ballsPerSpot}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 font-pixel text-[8px] sm:text-[9px]">
            {isMoneyBall && (
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Sparkles className="w-3 h-3 text-rose-400 shrink-0" />
                <span>MONEY 6PT</span>
              </span>
            )}
            {onFire && (
              <span className="inline-flex items-center gap-1 text-orange-400">
                <Flame className="w-3 h-3 shrink-0" />
                <span>ON FIRE</span>
              </span>
            )}
            {!isMoneyBall && !onFire && (
              <span className="font-retro text-base leading-none text-slate-400">
                3 PT RACK
              </span>
            )}
          </div>
        </div>

        <div className="h-5 flex items-center justify-between gap-2 overflow-hidden whitespace-nowrap font-retro text-base sm:text-lg leading-none">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 text-sky-300 shrink-0">
              <Wind className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">{weather.windSpeed} MPH</span>
              <span className="text-slate-300">{formatWindDirection(weather.windAngleDeg)}</span>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-blue-300 shrink-0">
              {weather.rain === 'clear' ? (
                <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              ) : (
                <CloudRain className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              )}
              <span>{rainLabel}</span>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-emerald-300 truncate">
              {difficultyTierLabel} ({effectiveWidth}%)
            </span>
          </div>

          <span className="font-bold text-amber-300 shrink-0">
            {gustWarning ? gustWarning : ''}
          </span>
        </div>
      </div>

      {/* Meters Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Power Meter */}
        <div
          className={`pixel-box-dark p-2.5 flex flex-col gap-1.5 ${
            canLockPower ? 'border-amber-400' : lockedPowerGreen ? 'border-emerald-400' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[10px] text-amber-300">
              1. POWER {lockedPower !== null ? `(${Math.round(lockedPower)})` : ''}
            </span>
            <span
              className={`font-retro text-base leading-none inline-flex items-center gap-1 tabular-nums ${
                lockedPower !== null
                  ? lockedPowerBull
                    ? 'text-amber-300'
                    : lockedPowerGreen
                    ? 'text-emerald-300'
                    : 'text-rose-300'
                  : 'text-emerald-300'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5 shrink-0" />
              {lockedPower !== null
                ? lockedPowerBull
                  ? 'BULLSEYE LOCK!'
                  : lockedPowerGreen
                  ? 'IN GREEN!'
                  : 'OUTSIDE GREEN'
                : `AIM GREEN (${targetPower})`}
            </span>
          </div>

          <div className="relative h-3 select-none pointer-events-none">
            <div
              className="absolute bottom-0 -translate-x-1/2 font-pixel text-[8px] text-amber-300 leading-none"
              style={{ left: `${targetPower}%` }}
            >
              ▼
            </div>
          </div>

          <div className="relative h-7 bg-[#070910] border-2 border-slate-500 overflow-hidden">
            <div
              className="h-full bg-slate-800/70"
              style={{ width: `${Math.max(0, Math.min(100, powerValue))}%` }}
            />
            <div
              className={`absolute top-0 bottom-0 border-x-2 transition-colors ${
                canLockPower && powerInZone
                  ? 'bg-emerald-400/60 border-white'
                  : 'bg-emerald-500/35 border-emerald-300'
              }`}
              style={{ left: `${powerZone.left}%`, width: `${powerZone.width}%` }}
            />
            {/* Bullseye sweet spot inside green */}
            <div
              className="absolute top-0 bottom-0 bg-amber-300/30 border-x border-amber-300/70 pointer-events-none"
              style={{ left: `${powerBullLeft}%`, width: `${bullseyeWidth}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-amber-200 -translate-x-1/2"
              style={{ left: `${targetPower}%` }}
            />
            <div
              className={`absolute top-0 bottom-0 w-2.5 -translate-x-1/2 border border-black ${
                canLockPower
                  ? powerInZone
                    ? 'bg-emerald-300'
                    : 'bg-amber-300'
                  : lockedPowerGreen
                  ? 'bg-emerald-300'
                  : 'bg-white'
              }`}
              style={{ left: `${Math.max(1.5, Math.min(98.5, powerValue))}%` }}
            />
          </div>
        </div>

        {/* Accuracy Meter */}
        <div
          className={`pixel-box-dark p-2.5 flex flex-col gap-1.5 ${
            canLockAccuracy ? 'border-emerald-400' : lockedAccGreen ? 'border-emerald-400' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[10px] text-sky-300">
              2. ACCURACY {lockedAccuracy !== null ? `(${Math.round(lockedAccuracy)})` : ''}
            </span>
            <span
              className={`font-retro text-base leading-none inline-flex items-center gap-1 tabular-nums ${
                lockedAccuracy !== null
                  ? lockedAccBull
                    ? 'text-amber-300'
                    : lockedAccGreen
                    ? 'text-emerald-300'
                    : 'text-rose-300'
                  : 'text-emerald-300'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5 shrink-0" />
              {lockedAccuracy !== null
                ? lockedAccBull
                  ? 'BULLSEYE!'
                  : lockedAccGreen
                  ? 'IN GREEN!'
                  : 'OUTSIDE GREEN'
                : `AIM GREEN (${targetAccuracy})`}
            </span>
          </div>

          <div className="relative h-3 select-none pointer-events-none">
            <div
              className="absolute bottom-0 -translate-x-1/2 font-pixel text-[8px] text-amber-300 leading-none"
              style={{ left: `${targetAccuracy}%` }}
            >
              ▼
            </div>
          </div>

          <div className="relative h-7 bg-[#070910] border-2 border-slate-500 overflow-hidden">
            <div
              className={`absolute top-0 bottom-0 border-x-2 transition-colors ${
                canLockAccuracy && accInZone
                  ? 'bg-emerald-400/60 border-white'
                  : 'bg-emerald-500/35 border-emerald-300'
              }`}
              style={{ left: `${accZone.left}%`, width: `${accZone.width}%` }}
            />
            {/* Bullseye sweet spot inside green */}
            <div
              className="absolute top-0 bottom-0 bg-amber-300/30 border-x border-amber-300/70 pointer-events-none"
              style={{ left: `${accBullLeft}%`, width: `${bullseyeWidth}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-amber-200 -translate-x-1/2"
              style={{ left: `${targetAccuracy}%` }}
            />
            <div className="absolute inset-y-1 left-2 font-pixel text-[7px] text-slate-400 flex items-center pointer-events-none">
              L
            </div>
            <div className="absolute inset-y-1 right-2 font-pixel text-[7px] text-slate-400 flex items-center pointer-events-none">
              R
            </div>
            <div
              className={`absolute top-0 bottom-0 w-2.5 -translate-x-1/2 border border-black ${
                canLockAccuracy
                  ? accInZone
                    ? 'bg-emerald-300'
                    : 'bg-amber-300'
                  : lockedAccGreen
                  ? 'bg-emerald-300'
                  : lockedAccuracy !== null
                  ? 'bg-white'
                  : 'bg-slate-500'
              }`}
              style={{ left: `${Math.max(1.5, Math.min(98.5, accuracyValue))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tactile Arcade Shoot Buttons (iPad Thumb Zone) */}
      <div className="grid grid-cols-2 gap-3 pt-0.5">
        <button
          type="button"
          tabIndex={-1}
          onPointerDown={(e) => {
            e.preventDefault();
            if (canLockPower) onLockPower();
          }}
          disabled={!canLockPower}
          className={`pixel-btn min-h-[52px] sm:min-h-[56px] px-4 py-2 font-pixel text-xs sm:text-sm tracking-wide flex flex-col items-center justify-center gap-1 whitespace-nowrap ${
            canLockPower
              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
              : 'bg-slate-700 text-slate-400 opacity-65 cursor-not-allowed'
          }`}
        >
          <span>1. POWER</span>
          <span className="font-retro text-base leading-none opacity-85">
            {canLockPower
              ? 'TAP IN GREEN [SPACE]'
              : lockedPower !== null
              ? lockedPowerBull
                ? 'GOLD BULLSEYE!'
                : lockedPowerGreen
                ? 'GREEN LOCKED!'
                : `LOCKED ${Math.round(lockedPower)}`
              : 'WAIT...'}
          </span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onPointerDown={(e) => {
            e.preventDefault();
            if (canLockAccuracy) onLockAccuracy();
          }}
          disabled={!canLockAccuracy}
          className={`pixel-btn min-h-[52px] sm:min-h-[56px] px-4 py-2 font-pixel text-xs sm:text-sm tracking-wide flex flex-col items-center justify-center gap-1 whitespace-nowrap ${
            canLockAccuracy
              ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer'
              : 'bg-slate-700 text-slate-400 opacity-65 cursor-not-allowed'
          }`}
        >
          <span>2. ACCURACY</span>
          <span className="font-retro text-base leading-none opacity-85">
            {canLockAccuracy
              ? 'TAP IN GREEN [SPACE]'
              : lockedAccuracy !== null
              ? lockedAccBull
                ? 'BULLSEYE SHOT!'
                : lockedAccGreen
                ? 'GREEN SHOT!'
                : 'SHOT AWAY!'
              : 'LOCK POWER FIRST'}
          </span>
        </button>
      </div>
    </div>
  );
};
