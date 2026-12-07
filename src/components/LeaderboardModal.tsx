import React, { useState } from 'react';
import { Trash2, Trophy, X } from 'lucide-react';
import { formatClockTime } from '../data/gameData';
import { LeaderboardEntry } from '../types/game';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  onClose: () => void;
  onClear: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  entries,
  onClose,
  onClear,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6">
      <div className="pixel-box w-full max-w-2xl max-h-[88vh] flex flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between border-b-2 border-slate-700 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
            <h2 className="font-pixel text-xs sm:text-sm text-amber-300">
              LOCAL FRIENDS LEADERBOARD
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-slate-800 border-2 border-slate-600 hover:border-white text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {entries.length === 0 ? (
            <div className="pixel-box-dark p-8 text-center">
              <p className="font-pixel text-xs text-slate-300 mb-2">NO RUNS LOGGED YET</p>
              <p className="font-retro text-xl text-slate-400">
                Finish a battle and pass the iPad to challenge your friends!
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {entries.map((entry, idx) => {
                const pct =
                  entry.shotsTaken > 0
                    ? Math.round((entry.shotsMade / entry.shotsTaken) * 100)
                    : 0;
                return (
                  <div
                    key={entry.id}
                    className={`pixel-box-dark p-3 flex flex-wrap items-center justify-between gap-2 ${
                      idx === 0 ? 'border-amber-400' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-pixel text-xs w-7 text-center tabular-nums ${
                          idx === 0
                            ? 'text-amber-300'
                            : idx === 1
                            ? 'text-slate-200'
                            : idx === 2
                            ? 'text-orange-400'
                            : 'text-slate-500'
                        }`}
                      >
                        #{idx + 1}
                      </span>

                      {/* Mini kit swatch */}
                      <div className="flex flex-col w-4 h-6 border border-slate-500 shrink-0">
                        <div className="flex-1" style={{ backgroundColor: entry.jerseyColor }} />
                        <div className="flex-1" style={{ backgroundColor: entry.shortsColor }} />
                      </div>

                      <div className="min-w-0">
                        <div className="font-pixel text-[11px] text-white truncate">
                          {entry.teamName}
                        </div>
                        <div className="font-retro text-base text-slate-400 leading-tight">
                          {entry.mode === 'DAILY_CHALLENGE'
                            ? 'DAILY'
                            : entry.mode === 'PASS_AND_PLAY'
                            ? '2P'
                            : '1P'}{' '}
                          · LVL {entry.levelReached} · {pct}% FG · {entry.bestStreak} Streak
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-pixel text-xs text-amber-300 tabular-nums">
                        {entry.score} PTS
                      </div>
                      <div
                        className={`font-retro text-base leading-tight tabular-nums ${
                          entry.won ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {entry.won
                          ? `CHAMP @ ${formatClockTime(entry.clockMinutesAtEnd)}`
                          : 'MIDNIGHT OUT'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-3 mt-3 border-t-2 border-slate-700 flex items-center justify-between gap-2">
          {entries.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-2 bg-rose-600 hover:bg-rose-500 text-white font-pixel text-[9px] border-2 border-white cursor-pointer"
                >
                  CONFIRM CLEAR
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-2 bg-slate-700 text-slate-200 font-pixel text-[9px] border-2 border-slate-500 cursor-pointer"
                >
                  CANCEL
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-rose-300 hover:text-rose-200 font-retro text-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear Local Scores</span>
              </button>
            )
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-[10px] cursor-pointer"
          >
            DONE
          </button>
        </div>
      </div>
    </div>
  );
};
