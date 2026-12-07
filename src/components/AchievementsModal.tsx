import React from 'react';
import {
  Award,
  Clock,
  CloudRain,
  Compass,
  Flame,
  Shield,
  Sparkles,
  Target,
  Trophy,
  Wind,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../data/gameData';
import { AchievementDefinition, AchievementProgress } from '../types/game';

interface AchievementsModalProps {
  progressData: AchievementProgress;
  onClose: () => void;
}

function renderBadgeIcon(icon: AchievementDefinition['badgeIcon'], unlocked: boolean) {
  const cls = `w-6 h-6 ${unlocked ? 'text-slate-950' : 'text-slate-500'}`;
  switch (icon) {
    case 'basketball':
      return <Target className={cls} />;
    case 'compass':
      return <Compass className={cls} />;
    case 'rain':
      return <CloudRain className={cls} />;
    case 'wind':
      return <Wind className={cls} />;
    case 'swish':
      return <Sparkles className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'clock':
      return <Clock className={cls} />;
    case 'trophy':
      return <Trophy className={cls} />;
    case 'target':
      return <Award className={cls} />;
    case 'iron':
      return <Shield className={cls} />;
  }
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  progressData,
  onClose,
}) => {
  const unlockedCount = Object.keys(progressData.unlockedAt).length;
  const overallPct = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6">
      <div className="pixel-box w-full max-w-3xl max-h-[88vh] flex flex-col p-4 sm:p-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-slate-700 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-sky-300 shrink-0" />
            <div>
              <h2 className="font-pixel text-xs sm:text-sm text-sky-300">
                STREETBALL BADGES
              </h2>
              <p className="font-retro text-lg text-slate-300 leading-none mt-1">
                {unlockedCount} of {ACHIEVEMENTS.length} Badges Earned ({overallPct}%)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievements"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-slate-800 border-2 border-slate-600 hover:border-white text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Master Progress Bar */}
        <div className="mb-3">
          <div className="h-4 bg-[#070910] border-2 border-slate-600 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        {/* Badges Grid */}
        <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const current = Math.min(ach.target, progressData.progress[ach.id] ?? 0);
            const unlocked = Boolean(progressData.unlockedAt[ach.id]);
            const pct = Math.round((current / ach.target) * 100);

            return (
              <div
                key={ach.id}
                className={`pixel-box-dark p-3 flex items-start gap-3 ${
                  unlocked ? 'border-amber-300 bg-[#141d36]' : 'opacity-85'
                }`}
              >
                {/* Pixel Badge Medal */}
                <div
                  className={`w-12 h-12 shrink-0 border-2 flex items-center justify-center ${
                    unlocked ? 'border-white' : 'border-slate-700 bg-slate-900'
                  }`}
                  style={unlocked ? { backgroundColor: ach.badgeColor } : undefined}
                >
                  {renderBadgeIcon(ach.badgeIcon, unlocked)}
                </div>

                {/* Details + Progress Bar */}
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`font-pixel text-[10px] truncate ${
                        unlocked ? 'text-amber-300' : 'text-slate-300'
                      }`}
                    >
                      {ach.title}
                    </h3>
                    <span
                      className={`font-pixel text-[8px] shrink-0 ${
                        unlocked ? 'text-emerald-400' : 'text-slate-400 tabular-nums'
                      }`}
                    >
                      {unlocked ? 'EARNED' : `${current}/${ach.target}`}
                    </span>
                  </div>

                  <p className="font-retro text-base leading-tight text-slate-300">
                    {ach.description}
                  </p>

                  <div className="h-2.5 bg-[#070910] border border-slate-600 overflow-hidden mt-0.5">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${unlocked ? 100 : pct}%`,
                        backgroundColor: unlocked ? '#34d399' : ach.badgeColor,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 mt-3 border-t-2 border-slate-700 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn px-5 py-2.5 bg-sky-400 hover:bg-sky-300 text-slate-950 font-pixel text-[10px] cursor-pointer"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
