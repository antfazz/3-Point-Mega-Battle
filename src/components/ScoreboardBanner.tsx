import React from 'react';
import { Clock, Flame, Mic, Sparkles, Users, Wind } from 'lucide-react';
import {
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
  commentaryText,
  commentaryTone,
}) => {
  const isPassPlay = gameMode === 'PASS_AND_PLAY';
  const targetWin = isPassPlay ? PASS_PLAY_WIN_SCORE : WIN_SCORE;
  const isFinalHour = !isPassPlay && clockMinutes >= TOTAL_GAME_MINUTES - 60;
  const isUrgent = !isPassPlay && clockMinutes >= TOTAL_GAME_MINUTES - 90;

  const levelPct = Math.min(100, Math.round((levelScore / levelConfig.pointsNeeded) * 100));
  const totalPct = Math.min(100, Math.round((p1Score / targetWin) * 100));
  const fgPct = shotsTaken > 0 ? Math.round((shotsMade / shotsTaken) * 100) : 0;

  const modeLabel =
    gameMode === 'DAILY_CHALLENGE'
      ? 'DAILY CHALLENGE'
      : gameMode === 'PASS_AND_PLAY'
      ? '2P PASS & PLAY'
      : '1P MEGA BATTLE';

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
      className="pixel-box bg-[#0c1120] border-amber-400/90 p-2 sm:p-2.5 flex flex-col gap-1.5"
    >
      {/* Top Stadium LED Row */}
      {isPassPlay ? (
        <>
          {/* Unmistakable Turn Ownership Bar */}
          <div
            className={`px-3 py-1.5 border-2 flex flex-wrap items-center justify-between gap-2 ${
              activePlayer === 1
                ? 'bg-amber-400 text-slate-950 border-white'
                : 'bg-sky-400 text-slate-950 border-white'
            }`}
          >
            <div className="flex items-center gap-2 font-pixel text-[10px] sm:text-xs">
              <Users className="w-4 h-4 shrink-0" />
              <span>
                NOW SHOOTING: PLAYER {activePlayer} — {activeName}
              </span>
            </div>
            <span className="font-retro text-base sm:text-lg font-bold leading-none">
              FIRST TO {PASS_PLAY_WIN_SCORE} PTS · LVL {levelConfig.level}
            </span>
          </div>

          <div className="grid grid-cols-12 gap-2 items-stretch">
            {/* Player 1 Plaque */}
            <div
              className={`col-span-6 pixel-box-dark px-2.5 py-1.5 flex items-center justify-between gap-2 transition-all ${
                activePlayer === 1
                  ? 'border-amber-300 bg-[#1e2745] ring-2 ring-amber-300/60'
                  : 'opacity-45 bg-[#090d18]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-4 h-7 border border-white/70 flex flex-col shrink-0">
                  <div className="flex-1" style={{ backgroundColor: kit1.jerseyColor }} />
                  <div className="flex-1" style={{ backgroundColor: kit1.shortsColor }} />
                </div>
                <div className="min-w-0">
                  <div className="font-pixel text-[8px] sm:text-[9px] text-amber-300 flex items-center gap-1.5">
                    <span>P1</span>
                    {activePlayer === 1 ? (
                      <span className="text-emerald-300 animate-pulse">▶ ACTIVE</span>
                    ) : (
                      <span className="text-slate-500">WAITING</span>
                    )}
                  </div>
                  <div className="font-retro text-lg sm:text-xl text-white leading-none truncate mt-0.5">
                    {kit1.teamName.trim() || 'TEAM 1'}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-pixel text-xl sm:text-2xl text-amber-300 tabular-nums leading-none">
                  {String(p1Score).padStart(2, '0')}
                </div>
                <div className="font-retro text-sm text-slate-400 leading-none mt-0.5 tabular-nums">
                  / {PASS_PLAY_WIN_SCORE} PTS
                </div>
              </div>
            </div>

            {/* Player 2 Plaque */}
            <div
              className={`col-span-6 pixel-box-dark px-2.5 py-1.5 flex items-center justify-between gap-2 transition-all ${
                activePlayer === 2
                  ? 'border-sky-300 bg-[#192b49] ring-2 ring-sky-300/60'
                  : 'opacity-45 bg-[#090d18]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-4 h-7 border border-white/70 flex flex-col shrink-0">
                  <div className="flex-1" style={{ backgroundColor: kit2.jerseyColor }} />
                  <div className="flex-1" style={{ backgroundColor: kit2.shortsColor }} />
                </div>
                <div className="min-w-0">
                  <div className="font-pixel text-[8px] sm:text-[9px] text-sky-300 flex items-center gap-1.5">
                    <span>P2</span>
                    {activePlayer === 2 ? (
                      <span className="text-emerald-300 animate-pulse">▶ ACTIVE</span>
                    ) : (
                      <span className="text-slate-500">WAITING</span>
                    )}
                  </div>
                  <div className="font-retro text-lg sm:text-xl text-white leading-none truncate mt-0.5">
                    {kit2.teamName.trim() || 'TEAM 2'}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-pixel text-xl sm:text-2xl text-sky-300 tabular-nums leading-none">
                  {String(p2Score).padStart(2, '0')}
                </div>
                <div className="font-retro text-sm text-slate-400 leading-none mt-0.5 tabular-nums">
                  / {PASS_PLAY_WIN_SCORE} PTS
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-12 gap-2 items-stretch">
          {/* Giant LED Score Counter */}
          <div className="col-span-5 sm:col-span-4 pixel-box-dark px-2.5 py-1.5 flex items-center justify-between gap-2 bg-[#070b16] border-amber-400/70">
            <div className="min-w-0">
              <div className="font-pixel text-[8px] sm:text-[9px] text-amber-300 truncate">
                {kit1.teamName.trim() || 'METRO BALLERS'}
              </div>
              <div className="font-retro text-base text-slate-400 leading-none mt-0.5">
                SCORE · {fgPct}% FG
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="font-pixel text-2xl sm:text-3xl text-amber-300 tabular-nums leading-none drop-shadow-[2px_2px_0px_#7c2d12]">
                {String(p1Score).padStart(3, '0')}
              </span>
            </div>
          </div>

          {/* Center Level & Progress Info */}
          <div className="col-span-7 sm:col-span-4 pixel-box-dark px-2.5 py-1.5 flex flex-col justify-center">
            <div className="flex items-center justify-between gap-1 font-pixel text-[8px]">
              <span className="text-emerald-300 truncate">
                LVL {levelConfig.level}: {levelConfig.title}
              </span>
              <span className="text-sky-300 shrink-0 hidden md:inline">{modeLabel}</span>
            </div>

            {/* Dual Progress Bars */}
            <div className="grid grid-cols-2 gap-2 mt-1.5">
              <div>
                <div className="flex justify-between font-retro text-sm leading-none text-slate-300 mb-0.5 tabular-nums">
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
                <div className="flex justify-between font-retro text-sm leading-none text-slate-300 mb-0.5 tabular-nums">
                  <span>GOAL</span>
                  <span>
                    {p1Score}/{WIN_SCORE}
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

          {/* Right: Prominent Digital Clock + Streak / Heat */}
          <div className="col-span-12 sm:col-span-4 pixel-box-dark px-2.5 py-1.5 flex items-center justify-between gap-2 bg-[#070b16]">
            <div>
              <div className="flex items-center gap-1 font-pixel text-[8px] text-slate-400">
                <Clock className="w-3 h-3 shrink-0 text-amber-300" />
                <span>{isFinalHour ? 'FINAL HOUR!' : 'MIDNIGHT CLOCK'}</span>
              </div>
              <div
                className={`font-pixel text-sm tabular-nums mt-0.5 leading-none ${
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

            <div className="text-right">
              <div className="font-pixel text-[8px] text-slate-400">HEAT METER</div>
              {onFireShotsLeft > 0 ? (
                <div className="font-pixel text-[9px] text-orange-400 flex items-center justify-end gap-1 mt-0.5 animate-pulse">
                  <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>ON FIRE ({onFireShotsLeft})</span>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-1 mt-1">
                  {[0, 1, 2].map((idx) => (
                    <span
                      key={idx}
                      className={`w-3.5 h-2 border border-slate-600 ${
                        streak > idx ? 'bg-orange-400 border-amber-200' : 'bg-slate-900'
                      }`}
                    />
                  ))}
                  <span className="font-retro text-base leading-none text-slate-300 ml-1 tabular-nums">
                    x{streak}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live Arcade Announcer Commentary + Status Ticker */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1 bg-[#070b15] border border-slate-700/80 font-retro text-base sm:text-lg leading-none">
        <div className={`flex items-center gap-2 min-w-0 font-bold ${commentaryColorClass}`}>
          <Mic className="w-3.5 h-3.5 shrink-0 text-white" />
          <span className="truncate">&ldquo;{commentaryText}&rdquo;</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isMoneyBall && (
            <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>MONEY BALL (6 PTS)</span>
            </span>
          )}
          {onFireShotsLeft > 0 && (
            <span className="inline-flex items-center gap-1 text-orange-300 font-bold">
              <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>ON FIRE ({onFireShotsLeft})</span>
            </span>
          )}
          {gustWarning && (
            <span className="inline-flex items-center gap-1 text-sky-300 font-bold animate-pulse">
              <Wind className="w-3.5 h-3.5 shrink-0" />
              <span>{gustWarning}</span>
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
