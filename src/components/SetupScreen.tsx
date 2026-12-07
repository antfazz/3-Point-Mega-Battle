import React, { useState } from 'react';
import { Award, Calendar, Flame, Lock, Mic, Music, Play, Trophy, Users } from 'lucide-react';
import {
  ACHIEVEMENTS,
  BALL_SKINS,
  COURT_THEMES,
  DailyChallengeBrief,
  JERSEY_PATTERNS,
  KIT_SWATCHES,
  SHORTS_PATTERNS,
  SKIN_TONES,
} from '../data/gameData';
import { CommentaryGender, MusicStyle, soundEngine } from '../audio/soundEngine';
import {
  AchievementProgress,
  BallSkinId,
  CourtThemeId,
  GameMode,
  TeamKit,
} from '../types/game';
import { PixelPlayerPreview } from './PixelPlayerPreview';

interface SetupScreenProps {
  gameMode: GameMode;
  onChangeMode: (mode: GameMode) => void;
  kit: TeamKit;
  onChangeKit: (updated: TeamKit) => void;
  kit2: TeamKit;
  onChangeKit2: (updated: TeamKit) => void;
  courtTheme: CourtThemeId;
  onChangeCourtTheme: (theme: CourtThemeId) => void;
  ballSkin: BallSkinId;
  onChangeBallSkin: (skin: BallSkinId) => void;
  musicStyle: MusicStyle;
  onChangeMusicStyle: (style: MusicStyle) => void;
  voiceGender: CommentaryGender;
  onChangeVoiceGender: (gender: CommentaryGender) => void;
  dailyBrief: DailyChallengeBrief;
  onStartGame: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  achievementProgress: AchievementProgress;
  leaderboardCount: number;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  gameMode,
  onChangeMode,
  kit,
  onChangeKit,
  kit2,
  onChangeKit2,
  courtTheme,
  onChangeCourtTheme,
  ballSkin,
  onChangeBallSkin,
  musicStyle,
  onChangeMusicStyle,
  voiceGender,
  onChangeVoiceGender,
  dailyBrief,
  onStartGame,
  onOpenLeaderboard,
  onOpenAchievements,
  achievementProgress,
  leaderboardCount,
}) => {
  const [editingPlayer, setEditingPlayer] = useState<1 | 2>(1);
  const unlockedCount = Object.keys(achievementProgress.unlockedAt).length;

  const activeEditingPlayer = gameMode === 'PASS_AND_PLAY' ? editingPlayer : 1;
  const activeKit = activeEditingPlayer === 1 ? kit : kit2;
  const updateActiveKit = activeEditingPlayer === 1 ? onChangeKit : onChangeKit2;

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-5 py-2.5 sm:py-3 flex flex-col gap-3">
      {/* Arcade Marquee Title */}
      <div className="pixel-box p-3 sm:p-4 text-center bg-gradient-to-b from-[#1e2642] to-[#12172a]">
        <p className="font-retro text-base sm:text-lg text-amber-300 tracking-wider mb-0.5">
          OUTDOOR STREETBALL ARCADE
        </p>
        <h1 className="font-pixel text-base sm:text-2xl text-white leading-relaxed drop-shadow-[3px_3px_0px_#ea580c]">
          3-POINT MEGA BATTLE
        </h1>
        <p className="font-retro text-base sm:text-lg text-slate-300 mt-1">
          5 Arc Spots · 6-PT Money Balls · Bullseye Swishes · On-Fire Streaks
        </p>

        {/* Game Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => {
              soundEngine.playButtonClick(620);
              onChangeMode('SOLO');
            }}
            className={`min-h-[52px] px-3 py-2 border-2 flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              gameMode === 'SOLO'
                ? 'bg-amber-400 text-slate-950 border-white'
                : 'bg-[#0c1120] text-slate-200 border-slate-600 hover:border-slate-400'
            }`}
          >
            <Flame className="w-4 h-4 shrink-0" />
            <div className="text-left">
              <div className="font-pixel text-[9px] sm:text-[10px]">1P MEGA BATTLE</div>
              <div className="font-retro text-sm leading-none opacity-85">100 PTS before Midnight</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playButtonClick(660);
              onChangeMode('PASS_AND_PLAY');
            }}
            className={`min-h-[52px] px-3 py-2 border-2 flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              gameMode === 'PASS_AND_PLAY'
                ? 'bg-sky-400 text-slate-950 border-white'
                : 'bg-[#0c1120] text-slate-200 border-slate-600 hover:border-slate-400'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <div className="text-left">
              <div className="font-pixel text-[9px] sm:text-[10px]">2P PASS & PLAY</div>
              <div className="font-retro text-sm leading-none opacity-85">Alternate racks to 50 PTS</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playButtonClick(700);
              onChangeMode('DAILY_CHALLENGE');
            }}
            className={`min-h-[52px] px-3 py-2 border-2 flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              gameMode === 'DAILY_CHALLENGE'
                ? 'bg-emerald-400 text-slate-950 border-white'
                : 'bg-[#0c1120] text-slate-200 border-slate-600 hover:border-slate-400'
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <div className="text-left">
              <div className="font-pixel text-[9px] sm:text-[10px]">DAILY CHALLENGE</div>
              <div className="font-retro text-sm leading-none opacity-85">
                6 PM Sprint · {dailyBrief.targetScore} PTS · Twist
              </div>
            </div>
          </button>
        </div>

        {gameMode === 'DAILY_CHALLENGE' && (
          <div className="mt-3 pixel-box-dark p-2.5 border-emerald-400/80 text-left flex flex-wrap items-center justify-between gap-2">
            <div className="font-pixel text-[8px] sm:text-[9px] text-emerald-300">
              DAILY BRIEF ({dailyBrief.dateKey}): {dailyBrief.courtTheme.name.toUpperCase()} · 6:00 PM START · {dailyBrief.targetScore} PTS
            </div>
            <div className="font-retro text-base sm:text-lg text-amber-300 leading-none">
              TWIST [{dailyBrief.twistLabel}]: {dailyBrief.twistDescription}
            </div>
          </div>
        )}
      </div>

      {/* Main 2-Column Setup Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Live 16-Bit Player Preview + Team Name + Start */}
        <div className="lg:col-span-5 pixel-box p-4 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            {gameMode === 'PASS_AND_PLAY' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playButtonClick(600);
                    setEditingPlayer(1);
                  }}
                  className={`min-h-[42px] border-2 font-pixel text-[10px] cursor-pointer ${
                    editingPlayer === 1
                      ? 'bg-amber-400 text-slate-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}
                >
                  PLAYER 1 KIT
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playButtonClick(640);
                    setEditingPlayer(2);
                  }}
                  className={`min-h-[42px] border-2 font-pixel text-[10px] cursor-pointer ${
                    editingPlayer === 2
                      ? 'bg-sky-400 text-slate-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}
                >
                  PLAYER 2 KIT
                </button>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="team-name-input"
                className="font-pixel text-[10px] text-amber-300"
              >
                {gameMode === 'PASS_AND_PLAY' ? `PLAYER ${activeEditingPlayer} TEAM NAME` : 'TEAM NAME'}
              </label>
              <input
                id="team-name-input"
                type="text"
                inputMode="text"
                enterKeyHint="done"
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                maxLength={16}
                value={activeKit.teamName}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.currentTarget.focus()}
                onClick={(e) => e.currentTarget.focus()}
                onChange={(e) =>
                  updateActiveKit({ ...activeKit, teamName: e.target.value.toUpperCase() })
                }
                placeholder={activeEditingPlayer === 1 ? 'METRO BALLERS' : 'BROOKLYN KINGS'}
                className="w-full bg-[#090b12] border-2 border-slate-500 focus:border-amber-400 outline-none px-3 py-2 font-retro text-2xl leading-none text-white tracking-wider select-text"
              />
            </div>

            <div className="pixel-box-dark p-4 flex flex-col items-center justify-center relative">
              <span className="font-pixel text-[9px] text-slate-400 mb-2">
                {activeKit.teamName.trim() || (activeEditingPlayer === 1 ? 'METRO BALLERS' : 'BROOKLYN KINGS')}
              </span>
              <PixelPlayerPreview kit={activeKit} pose="idle" size={146} />
              <div className="mt-2 flex items-center gap-2 font-retro text-base text-slate-300">
                <span>Jersey: {JERSEY_PATTERNS.find((p) => p.id === activeKit.jerseyPattern)?.label}</span>
                <span aria-hidden="true">·</span>
                <span>Shorts: {SHORTS_PATTERNS.find((p) => p.id === activeKit.shortsPattern)?.label}</span>
              </div>
            </div>

            {/* Skin Tone & Headband */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="font-pixel text-[9px] text-slate-300">PLAYER TONE</span>
                <div className="flex items-center gap-1.5">
                  {SKIN_TONES.map((tone) => (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playButtonClick(540);
                        updateActiveKit({ ...activeKit, skinTone: tone.color });
                      }}
                      title={tone.name}
                      aria-label={`Skin tone ${tone.name}`}
                      className={`w-8 h-8 border-2 cursor-pointer transition-transform ${
                        activeKit.skinTone === tone.color
                          ? 'border-amber-300 scale-110'
                          : 'border-slate-700 hover:border-slate-400'
                      }`}
                      style={{ backgroundColor: tone.color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="font-pixel text-[9px] text-slate-300">HEADBAND</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {KIT_SWATCHES.slice(0, 5).map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playButtonClick(600);
                        updateActiveKit({ ...activeKit, headbandColor: sw.primary });
                      }}
                      title={sw.name}
                      aria-label={`Headband ${sw.name}`}
                      className={`w-6 h-6 border-2 cursor-pointer ${
                        activeKit.headbandColor === sw.primary
                          ? 'border-white scale-110'
                          : 'border-slate-700 hover:border-slate-400'
                      }`}
                      style={{ backgroundColor: sw.primary }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-2 border-t-2 border-slate-700">
            <button
              type="button"
              onClick={onStartGame}
              className="pixel-btn w-full min-h-[56px] bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-pixel text-sm flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>
                {gameMode === 'PASS_AND_PLAY'
                  ? 'START 2P BATTLE'
                  : gameMode === 'DAILY_CHALLENGE'
                  ? 'START DAILY RUN'
                  : 'START GAME'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playButtonClick(580);
                  onOpenLeaderboard();
                }}
                className="pixel-btn min-h-[46px] bg-slate-700 hover:bg-slate-600 text-white font-pixel text-[9px] sm:text-[10px] px-2 py-2 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                <span>LEADERS ({leaderboardCount})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playButtonClick(620);
                  onOpenAchievements();
                }}
                className="pixel-btn min-h-[46px] bg-slate-700 hover:bg-slate-600 text-white font-pixel text-[9px] sm:text-[10px] px-2 py-2 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Award className="w-4 h-4 text-sky-300 shrink-0" />
                <span>BADGES ({unlockedCount}/{ACHIEVEMENTS.length})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Separate Jersey & Shorts + Unlockable Court & Ball Skins */}
        <div className="lg:col-span-7 pixel-box p-4 flex flex-col justify-between gap-3.5">
          {/* Jersey Customization */}
          <div className="pixel-box-dark p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xs text-amber-300">JERSEY STYLE</h2>
              <span className="font-retro text-base text-slate-400">Colour & Pattern</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {KIT_SWATCHES.map((sw) => {
                const selected = activeKit.jerseyColor === sw.primary;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playButtonClick(640);
                      soundEngine.triggerHaptic('light');
                      updateActiveKit({
                        ...activeKit,
                        jerseyColor: sw.primary,
                        jerseyAccent: sw.accent,
                      });
                    }}
                    title={sw.name}
                    aria-label={`Jersey color ${sw.name}`}
                    className={`w-8 h-8 border-2 flex items-end justify-end p-0.5 cursor-pointer transition-transform ${
                      selected ? 'border-white scale-110' : 'border-slate-700 hover:border-slate-400'
                    }`}
                    style={{ backgroundColor: sw.primary }}
                  >
                    <span
                      className="w-2 h-2 block border border-black/40"
                      style={{ backgroundColor: sw.accent }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {JERSEY_PATTERNS.map((pat) => {
                const active = activeKit.jerseyPattern === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playButtonClick(680);
                      soundEngine.triggerHaptic('light');
                      updateActiveKit({ ...activeKit, jerseyPattern: pat.id });
                    }}
                    className={`min-h-[38px] px-2 py-1 border-2 font-retro text-lg leading-none cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-white font-bold'
                        : 'bg-[#161b2e] text-slate-200 border-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {pat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shorts Customization */}
          <div className="pixel-box-dark p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xs text-sky-300">SHORTS STYLE</h2>
              <span className="font-retro text-base text-slate-400">Colour & Pattern</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {KIT_SWATCHES.map((sw) => {
                const selected = activeKit.shortsColor === sw.primary;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playButtonClick(560);
                      soundEngine.triggerHaptic('light');
                      updateActiveKit({
                        ...activeKit,
                        shortsColor: sw.primary,
                        shortsAccent: sw.accent,
                      });
                    }}
                    title={sw.name}
                    aria-label={`Shorts color ${sw.name}`}
                    className={`w-8 h-8 border-2 flex items-end justify-end p-0.5 cursor-pointer transition-transform ${
                      selected ? 'border-white scale-110' : 'border-slate-700 hover:border-slate-400'
                    }`}
                    style={{ backgroundColor: sw.primary }}
                  >
                    <span
                      className="w-2 h-2 block border border-black/40"
                      style={{ backgroundColor: sw.accent }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SHORTS_PATTERNS.map((pat) => {
                const active = activeKit.shortsPattern === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playButtonClick(620);
                      soundEngine.triggerHaptic('light');
                      updateActiveKit({ ...activeKit, shortsPattern: pat.id });
                    }}
                    className={`min-h-[38px] px-2 py-1 border-2 font-retro text-lg leading-none cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-400 text-slate-950 border-white font-bold'
                        : 'bg-[#161b2e] text-slate-200 border-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {pat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unlockable Courts & Ball Skins */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="pixel-box-dark p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-pixel text-[10px] text-emerald-300">STREET COURT</h2>
                <span className="font-retro text-sm text-slate-400">{unlockedCount} Badges</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {COURT_THEMES.map((ct) => {
                  const locked = unlockedCount < ct.unlockBadgesRequired;
                  const active = courtTheme === ct.id;
                  return (
                    <button
                      key={ct.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        if (!locked) {
                          soundEngine.playButtonClick(660);
                          onChangeCourtTheme(ct.id);
                        }
                      }}
                      className={`min-h-[44px] px-2 py-1 border-2 text-left transition-colors ${
                        locked
                          ? 'bg-slate-900/80 border-slate-800 text-slate-500 cursor-not-allowed'
                          : active
                          ? 'bg-emerald-400 text-slate-950 border-white cursor-pointer'
                          : 'bg-[#161b2e] text-slate-200 border-slate-600 hover:border-slate-400 cursor-pointer'
                      }`}
                    >
                      <div className="font-pixel text-[8px] flex items-center justify-between gap-1">
                        <span className="truncate">{ct.name}</span>
                        {locked && <Lock className="w-3 h-3 shrink-0" />}
                      </div>
                      <div className="font-retro text-sm leading-none opacity-85 mt-0.5">
                        {locked ? `Need ${ct.unlockBadgesRequired} Badges` : ct.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pixel-box-dark p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-pixel text-[10px] text-orange-300">BALL SKIN</h2>
                <span className="font-retro text-sm text-slate-400">Unlockables</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BALL_SKINS.map((bs) => {
                  const locked = unlockedCount < bs.unlockBadgesRequired;
                  const active = ballSkin === bs.id;
                  return (
                    <button
                      key={bs.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        if (!locked) {
                          soundEngine.playButtonClick(700);
                          onChangeBallSkin(bs.id);
                        }
                      }}
                      className={`min-h-[44px] px-2 py-1 border-2 text-left transition-colors ${
                        locked
                          ? 'bg-slate-900/80 border-slate-800 text-slate-500 cursor-not-allowed'
                          : active
                          ? 'bg-orange-400 text-slate-950 border-white cursor-pointer'
                          : 'bg-[#161b2e] text-slate-200 border-slate-600 hover:border-slate-400 cursor-pointer'
                      }`}
                    >
                      <div className="font-pixel text-[8px] flex items-center justify-between gap-1">
                        <span className="truncate">{bs.name}</span>
                        {locked && <Lock className="w-3 h-3 shrink-0" />}
                      </div>
                      <div className="font-retro text-sm leading-none opacity-85 mt-0.5">
                        {locked ? `Need ${bs.unlockBadgesRequired} Badges` : bs.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Soundtrack & Commentary Voice Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="pixel-box-dark p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-pixel text-[10px] text-purple-300 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 shrink-0" />
                  <span>SOUNDTRACK</span>
                </h2>
                <span className="font-retro text-sm text-slate-400">Beats</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeMusicStyle('arcade')}
                  className={`min-h-[42px] px-2 py-1.5 border-2 text-left transition-colors cursor-pointer ${
                    musicStyle === 'arcade'
                      ? 'bg-amber-400 text-slate-950 border-white'
                      : 'bg-[#161b2e] text-slate-200 border-slate-600 hover:border-slate-400'
                  }`}
                >
                  <div className="font-pixel text-[8px]">ARCADE</div>
                  <div className="font-retro text-sm leading-none opacity-85 mt-0.5">
                    16-bit synth
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMusicStyle('hiphop')}
                  className={`min-h-[42px] px-2 py-1.5 border-2 text-left transition-colors cursor-pointer ${
                    musicStyle === 'hiphop'
                      ? 'bg-purple-400 text-slate-950 border-white'
                      : 'bg-[#161b2e] text-slate-200 border-slate-600 hover:border-slate-400'
                  }`}
                >
                  <div className="font-pixel text-[8px]">HIP HOP</div>
                  <div className="font-retro text-sm leading-none opacity-85 mt-0.5">
                    90s boom-bap
                  </div>
                </button>
              </div>
            </div>

            <div className="pixel-box-dark p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-pixel text-[10px] text-sky-300 flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 shrink-0" />
                  <span>COMMENTARY</span>
                </h2>
                <span className="font-retro text-sm text-slate-400">Announcer</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeVoiceGender('female')}
                  className={`min-h-[42px] px-2 py-1.5 border-2 text-left transition-colors cursor-pointer ${
                    voiceGender === 'female'
                      ? 'bg-sky-400 text-slate-950 border-white'
                      : 'bg-[#161b2e] text-slate-200 border-slate-600 hover:border-slate-400'
                  }`}
                >
                  <div className="font-pixel text-[8px]">FEMALE</div>
                  <div className="font-retro text-sm leading-none opacity-85 mt-0.5">
                    Clear US voice
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeVoiceGender('male')}
                  className={`min-h-[42px] px-2 py-1.5 border-2 text-left transition-colors cursor-pointer ${
                    voiceGender === 'male'
                      ? 'bg-emerald-400 text-slate-950 border-white'
                      : 'bg-[#161b2e] text-slate-200 border-slate-600 hover:border-slate-400'
                  }`}
                >
                  <div className="font-pixel text-[8px]">MALE</div>
                  <div className="font-retro text-sm leading-none opacity-85 mt-0.5">
                    Broadcast guy
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
