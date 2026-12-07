import React from 'react';
import { Clock, Flame, Mic, Sparkles, Users, Wind } from 'lucide-react';
import {
  DAILY_WIN_SCORE,
  formatClockTime,
  PASS_PLAY_WIN_SCORE,
  TOTAL_GAME_MINUTES,
  WIN_SCORE,
} from '../data/gameData';
import { GameMode, LevelConfig, TeamKit } from '../types/game';

interface ScoreboardBannerProps {
  gameMode: GameMode;
  activePlayer: 1 | 2;
  kit1: TeamKit;
  kit2: TeamKit;
  p1Score: number;
  p2Score: number;
  levelScore: number;
  levelConfig: LevelConfig;
  clockMinutes: number;
  shotsMade: number;
  shotsTaken: number;
  streak: number;
  onFireShotsLeft: number;
  isMoneyBall: boolean;
  gustWarning: string | null;
  dailyTwistLabel?: string;
  commentaryText: string;
  commentaryTone: 'amber' | 'emerald' | 'rose' | 'sky';
}

export const ScoreboardBanner: React.FC<ScoreboardBannerProps> = ({
  gameMode,
  activePlayer,
  kit1,
  kit2,
  p1Score,
  p2Score,
  levelScore,
  levelConfig,
  clockMinutes,
  shotsMade,
  shotsTaken,
  streak,
  onFireShotsLeft,
  isMoneyBall,
  gustWarning,
  dailyTwistLabel,
  commentaryText,
  commentaryTone,
}) => {
  const isPassPlay = gameMode === 'PASS_AND_PLAY';
  const isDaily = gameMode === 'DAILY_CHALLENGE';
  const targetWin = isPassPlay
    ? PASS_PLAY_WIN_SCORE
    : isDaily
    ? DAILY_WIN_SCORE
    : WIN_SCORE;
  const isFinalHour = !isPassPlay && clockMinutes >= TOTAL_GAME_MINUTES - 60;
  const isUrgent = !isPassPlay && clockMinutes >= TOTAL_GAME_MINUTES - 90;

  const levelPct = Math.min(100, Math.round((levelScore / levelConfig.pointsNeeded) * 100));
  const totalPct = Math.min(100, Math.round((p1Score / targetWin) * 100));
  const fgPct = shotsTaken > 0 ? Math.round((shotsMade / shotsTaken) * 100) : 0;

  const modeLabel = isDaily ? 'DAILY' : isPassPlay ? '2P' : '1P';

  const commentaryColorClass =
    commentaryTone === 'emerald'
      ? 'text-emerald-300'
      : commentaryTone === 'rose'
      ? 'text-rose-300'
      : commentaryTone === 'sky'
      ? 'text-sky-300'
      : 'text-amber-300';

  const activeName =
    activePlayer === 1
      ? kit1.teamName.trim() || 'TEAM 1'
      : kit2.teamName.trim() || 'TEAM 2';

  return (
    <section
      aria-label="Arcade Scoreboard"
      className="shrink-0 pixel-box bg-[#0c1120] border-amber-400/90 p-2 flex flex-col gap-1.5"
    >
      {isPassPlay ? (
        <>
          <div
            className={`h-7 px-2.5 border-2 flex items-center justify-between gap-2 overflow-hidden whitespace-nowrap ${
              activePlayer === 1
                ? 'bg-amber-400 text-slate-950 border-white'
                : 'bg-sky-400 text-slate-950 border-white'
            }`}
          >
            <div className="flex items-center gap-1.5 font-pixel text-[9px] sm:text-[10px] min-w-0 truncate">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                NOW SHOOTING: P{activePlayer} · {activeName}
              </span>
            </div>
            <span className="font-retro text-base font-bold leading-none shrink-0">
              TO {PASS_PLAY_WIN_SCORE} PTS · LVL {levelConfig.level}
            </span>
          </div>

          <div className="grid grid-cols-12 gap-2 items-stretch h-[52px]">
            <div
              className={`col-span-6 pixel-box-dark px-2.5 py-1 flex items-center justify-between gap-2 overflow-hidden ${
                activePlayer === 1
                  ? 'border-amber-300 bg-[#1e2745] ring-2 ring-amber-300/60'
                  : 'opacity-45 bg-[#090d18]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-3.5 h-6 border border-white/70 flex flex-col shrink-0">
                  <div className="flex-1" style={{ backgroundColor: kit1.jerseyColor }} />
                  <div className="flex-1" style={{ backgroundColor: kit1.shortsColor }} />
                </div>
                <div className="min-w-0">
                  <div className="font-pixel text-[8px] text-amber-300 whitespace-nowrap">
                    P1 {activePlayer === 1 ? '▶ ACTIVE' : 'WAITING'}
                  </div>
                  <div className="font-retro text-lg text-white leading-none truncate">
                    {kit1.teamName.trim() || 'TEAM 1'}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-pixel text-xl text-amber-300 tabular-nums leading-none">
                  {String(p1Score).padStart(2, '0')}
                </div>
                <div className="font-retro text-xs text-slate-400 leading-none tabular-nums">
                  /{PASS_PLAY_WIN_SCORE}
                </div>
              </div>
            </div>

            <div
              className={`col-span-6 pixel-box-dark px-2.5 py-1 flex items-center justify-between gap-2 overflow-hidden ${
                activePlayer === 2
                  ? 'border-sky-300 bg-[#192b49] ring-2 ring-sky-300/60'
                  : 'opacity-45 bg-[#090d18]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-3.5 h-6 border border-white/70 flex flex-col shrink-0">
                  <div className="flex-1" style={{ backgroundColor: kit2.jerseyColor }} />
                  <div className="flex-1" style={{ backgroundColor: kit2.shortsColor }} />
                </div>
                <div className="min-w-0">
                  <div className="font-pixel text-[8px] text-sky-300 whitespace-nowrap">
                    P2 {activePlayer === 2 ? '▶ ACTIVE' : 'WAITING'}
                  </div>
                  <div className="font-retro text-lg text-white leading-none truncate">
                    {kit2.teamName.trim() || 'TEAM 2'}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-pixel text-xl text-sky-300 tabular-nums leading-none">
                  {String(p2Score).padStart(2, '0')}
                </div>
                <div className="font-retro text-xs text-slate-400 leading-none tabular-nums">
                  /{PASS_PLAY_WIN_SCORE}
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-12 gap-1.5 items-stretch h-[54px]">
          {/* Giant LED Score Counter */}
          <div className="col-span-4 pixel-box-dark px-2 sm:px-2.5 py-1 flex items-center justify-between gap-1.5 bg-[#070b16] border-amber-400/70 overflow-hidden">
            <div className="min-w-0">
              <div className="font-pixel text-[8px] text-amber-300 truncate">
                {kit1.teamName.trim() || 'METRO BALLERS'}
              </div>
              <div className="font-retro text-sm sm:text-base text-slate-400 leading-none mt-0.5 whitespace-nowrap">
                {fgPct}% FG · {modeLabel}
              </div>
            </div>
            <span className="font-pixel text-xl sm:text-2xl text-amber-300 tabular-nums leading-none shrink-0 drop-shadow-[2px_2px_0px_#7c2d12]">
              {String(p1Score).padStart(3, '0')}
            </span>
          </div>

          {/* Center Level & Progress Info */}
          <div className="col-span-4 pixel-box-dark px-2 sm:px-2.5 py-1 flex flex-col justify-center overflow-hidden">
            <div className="font-pixel text-[7px] sm:text-[8px] text-emerald-300 truncate">
              {isDaily && dailyTwistLabel
                ? `DAILY · ${dailyTwistLabel}`
                : `LVL ${levelConfig.level}: ${levelConfig.title}`}
            </div>

            <div className="grid grid-cols-2 gap-1.5 mt-1">
              <div>
                <div className="flex justify-between font-retro text-xs leading-none text-slate-300 mb-0.5 tabular-nums whitespace-nowrap">
                  <span>LVL</span>
                  <span>
                    {levelScore}/{levelConfig.pointsNeeded}
                  </span>
                </div>
                <div className="h-2 bg-[#05070e] border border-slate-600 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-200"
                    style={{ width: `${levelPct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-retro text-xs leading-none text-slate-300 mb-0.5 tabular-nums whitespace-nowrap">
                  <span>GOAL</span>
                  <span>
                    {p1Score}/{targetWin}
                  </span>
                </div>
                <div className="h-2 bg-[#05070e] border border-slate-600 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-200"
                    style={{ width: `${totalPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Digital Clock + Non-wrapping Heat Meter */}
          <div className="col-span-4 pixel-box-dark px-2 sm:px-2.5 py-1 flex items-center justify-between gap-2 bg-[#070b16] overflow-hidden">
            <div className="min-w-0">
              <div className="flex items-center gap-1 font-pixel text-[7px] sm:text-[8px] text-slate-400 whitespace-nowrap">
                <Clock className="w-3 h-3 shrink-0 text-amber-300" />
                <span>{isFinalHour ? 'FINAL HR!' : 'CLOCK'}</span>
              </div>
              <div
                className={`font-pixel text-[11px] sm:text-xs tabular-nums mt-0.5 leading-none whitespace-nowrap ${
                  isFinalHour
                    ? 'text-rose-400 animate-pulse'
                    : isUrgent
                    ? 'text-orange-400'
                    : 'text-amber-300'
                }`}
              >
                {formatClockTime(clockMinutes)}
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="font-pixel text-[7px] sm:text-[8px] text-slate-400 whitespace-nowrap">
                HEAT
              </div>
              {onFireShotsLeft > 0 ? (
                <div className="font-pixel text-[8px] sm:text-[9px] text-orange-400 flex items-center justify-end gap-1 mt-0.5 whitespace-nowrap">
                  <Flame className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>FIRE({onFireShotsLeft})</span>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-0.5 mt-1 whitespace-nowrap">
                  {[0, 1, 2].map((idx) => (
                    <span
                      key={idx}
                      className={`w-2.5 h-2 border border-slate-600 ${
                        streak > idx ? 'bg-orange-400 border-amber-200' : 'bg-slate-900'
                      }`}
                    />
                  ))}
                  <span className="font-retro text-sm leading-none text-slate-300 ml-0.5 tabular-nums">
                    x{streak}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fixed Single-Line Broadcast Commentary + Status Ticker (Never Wraps!) */}
      <div className="h-7 px-2 bg-[#070b15] border border-slate-700/80 flex items-center justify-between gap-2 overflow-hidden whitespace-nowrap font-retro text-base leading-none">
        <div className={`flex items-center gap-1.5 min-w-0 flex-1 font-bold ${commentaryColorClass}`}>
          <Mic className="w-3.5 h-3.5 shrink-0 text-white" />
          <span className="truncate">&ldquo;{commentaryText}&rdquo;</span>
        </div>

        <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
          {isMoneyBall && (
            <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
              <Sparkles className="w-3 h-3 text-rose-400 shrink-0" />
              <span>6PT MONEY</span>
            </span>
          )}
          {onFireShotsLeft > 0 && (
            <span className="inline-flex items-center gap-1 text-orange-300 font-bold">
              <Flame className="w-3 h-3 text-amber-400 shrink-0" />
              <span>FIRE({onFireShotsLeft})</span>
            </span>
          )}
          {gustWarning && (
            <span className="inline-flex items-center gap-1 text-sky-300 font-bold animate-pulse">
              <Wind className="w-3 h-3 shrink-0" />
              <span>{gustWarning}</span>
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
