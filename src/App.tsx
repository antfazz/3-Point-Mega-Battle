import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  Flame,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Smartphone,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CommentaryGender, MusicStyle, soundEngine } from './audio/soundEngine';
import { AchievementsModal } from './components/AchievementsModal';
import { CourtCanvas, PendingShotPayload } from './components/CourtCanvas';
import { LeaderboardModal } from './components/LeaderboardModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PixelPlayerPreview } from './components/PixelPlayerPreview';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScoreboardBanner } from './components/ScoreboardBanner';
import { SetupScreen } from './components/SetupScreen';
import { ShotControls } from './components/ShotControls';
import { PixelTrophy, VictoryConfettiCanvas } from './components/VictoryCelebration';
import {
  ACHIEVEMENTS,
  createSeededRandom,
  DAILY_WIN_SCORE,
  DEFAULT_KIT,
  DEFAULT_P2_KIT,
  formatClockTime,
  getDailyChallengeBrief,
  getTodayDateKey,
  IN_GAME_MINUTES_PER_REAL_SECOND,
  LEVEL_CONFIGS,
  PASS_PLAY_WIN_SCORE,
  pickWeatherFromWeights,
  POINTS_PER_BASKET,
  SHOT_SPOTS,
  TOTAL_GAME_MINUTES,
  WIN_SCORE,
} from './data/gameData';
import {
  AchievementDefinition,
  AchievementProgress,
  BallSkinId,
  CourtThemeId,
  GameMode,
  GamePhase,
  LeaderboardEntry,
  ShotOutcome,
  ShotStage,
  TeamKit,
  WeatherState,
} from './types/game';

const KIT_STORAGE_KEY = '3pmb_kit_v1';
const KIT2_STORAGE_KEY = '3pmb_kit2_v1';
const COURT_STORAGE_KEY = '3pmb_court_v1';
const BALL_STORAGE_KEY = '3pmb_ball_v1';
const LEADERBOARD_STORAGE_KEY = '3pmb_leaderboard_v1';
const ACHIEVEMENTS_STORAGE_KEY = '3pmb_achievements_v1';

function loadStoredKit(key: string, fallback: TeamKit): TeamKit {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return { ...fallback, ...JSON.parse(raw) };
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

function loadAchievements(): AchievementProgress {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        progress: parsed.progress ?? {},
        unlockedAt: parsed.unlockedAt ?? {},
        spotsScoredAllTime: parsed.spotsScoredAllTime ?? [],
      };
    }
  } catch {
    // ignore
  }
  return { progress: {}, unlockedAt: {}, spotsScoredAllTime: [] };
}

export default function App() {
  const [gameMode, setGameMode] = useState<GameMode>('SOLO');
  const [kit, setKit] = useState<TeamKit>(() => loadStoredKit(KIT_STORAGE_KEY, DEFAULT_KIT));
  const [kit2, setKit2] = useState<TeamKit>(() => loadStoredKit(KIT2_STORAGE_KEY, DEFAULT_P2_KIT));
  const [courtTheme, setCourtTheme] = useState<CourtThemeId>(() => {
    try {
      const saved = localStorage.getItem(COURT_STORAGE_KEY) as CourtThemeId | null;
      if (saved) return saved;
    } catch {
      // ignore
    }
    return 'park';
  });
  const [ballSkin, setBallSkin] = useState<BallSkinId>(() => {
    try {
      const saved = localStorage.getItem(BALL_STORAGE_KEY) as BallSkinId | null;
      if (saved) return saved;
    } catch {
      // ignore
    }
    return 'classic';
  });

  const [phase, setPhase] = useState<GamePhase>('SETUP');

  // Progression state
  const [levelIdx, setLevelIdx] = useState(0); // 0..4
  const [totalScore, setTotalScore] = useState(0); // P1 score (or Solo/Daily score)
  const [p2Score, setP2Score] = useState(0);
  const [activePlayer, setActivePlayer] = useState<1 | 2>(1);
  const [levelScore, setLevelScore] = useState(0);
  const [clockMinutes, setClockMinutes] = useState(0); // 0 = 12:00 PM, 720 = 12:00 AM

  // Shooting state
  const [currentSpotId, setCurrentSpotId] = useState(0);
  const [ballsLeftAtSpot, setBallsLeftAtSpot] = useState(5);
  const [shotStage, setShotStage] = useState<ShotStage>('POWER');
  const [powerValue, setPowerValue] = useState(50);
  const [lockedPower, setLockedPower] = useState<number | null>(null);
  const [accuracyValue, setAccuracyValue] = useState(50);
  const [lockedAccuracy, setLockedAccuracy] = useState<number | null>(null);
  const [pendingShot, setPendingShot] = useState<PendingShotPayload | null>(null);

  // Run stats (P1 + P2)
  const [shotsMade, setShotsMade] = useState(0);
  const [shotsTaken, setShotsTaken] = useState(0);
  const [p2ShotsMade, setP2ShotsMade] = useState(0);
  const [p2ShotsTaken, setP2ShotsTaken] = useState(0);
  const [levelShotsMade, setLevelShotsMade] = useState(0);
  const [levelShotsTaken, setLevelShotsTaken] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [p2Streak, setP2Streak] = useState(0);
  const [p2BestStreak, setP2BestStreak] = useState(0);
  const [onFireShotsLeft, setOnFireShotsLeft] = useState(0);
  const [passPlayRacksDone, setPassPlayRacksDone] = useState(0);

  // Weather & Gust warnings
  const [weather, setWeather] = useState<WeatherState>(() => pickWeatherFromWeights(0));
  const [gustWarning, setGustWarning] = useState<string | null>(null);
  const weatherTimerRef = useRef(0);
  const nextWeatherRef = useRef<WeatherState | null>(null);
  const gustWarnedRef = useRef(false);
  const rngRef = useRef<() => number>(() => Math.random());

  // Audio / Haptics / Voice / Modals
  const [muted, setMuted] = useState(false);
  const [hapticsOn, setHapticsOn] = useState(true);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voiceGender, setVoiceGender] = useState<CommentaryGender>(() =>
    soundEngine.getVoiceGender()
  );
  const [musicStyle, setMusicStyle] = useState<MusicStyle>(() => soundEngine.getMusicStyle());
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);

  // Persistence & Live Commentary / 2P Handoff state
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(loadLeaderboard);
  const [achProgress, setAchProgress] = useState<AchievementProgress>(loadAchievements);
  const [toastAchievement, setToastAchievement] = useState<AchievementDefinition | null>(null);
  const [turnHandoff, setTurnHandoff] = useState<{
    nextPlayer: 1 | 2;
    teamName: string;
    spotIndex: number;
  } | null>(null);
  const [commentary, setCommentary] = useState<{
    text: string;
    tone: 'amber' | 'emerald' | 'rose' | 'sky';
  }>({
    text: 'STEP UP TO THE 3-POINT LINE!',
    tone: 'amber',
  });

  // Animation refs for meters & clock
  const powerDirRef = useRef(1);
  const accuracyDirRef = useRef(1);
  const powerValRef = useRef(50);
  const accuracyValRef = useRef(50);
  const shotCounterRef = useRef(0);
  const resultTimeoutRef = useRef<number | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const turnBannerTimeoutRef = useRef<number | null>(null);
  const runRecordedRef = useRef(false);
  const appRootRef = useRef<HTMLDivElement | null>(null);
  const handledKeyEventsRef = useRef<WeakSet<Event>>(new WeakSet());
  const lastClockTickMinRef = useRef(-1);

  const triggerCommentary = useCallback(
    (text: string, tone: 'amber' | 'emerald' | 'rose' | 'sky' = 'amber', spokenText?: string) => {
      setCommentary({ text, tone });
      soundEngine.speakCommentary(spokenText ?? text);
    },
    []
  );

  const focusGameSurface = useCallback(() => {
    try {
      window.focus();
      appRootRef.current?.focus({ preventScroll: true });
    } catch {
      // ignore focus errors
    }
  }, []);

  const dailyBrief = getDailyChallengeBrief();
  const isDailyChallenge = gameMode === 'DAILY_CHALLENGE';
  const currentLevelCfg = LEVEL_CONFIGS[levelIdx] ?? LEVEL_CONFIGS[0];
  const activeKit = gameMode === 'PASS_AND_PLAY' && activePlayer === 2 ? kit2 : kit;
  const activeCourtTheme = isDailyChallenge ? dailyBrief.courtTheme.id : courtTheme;
  const activeStreak = gameMode === 'PASS_AND_PLAY' && activePlayer === 2 ? p2Streak : streak;
  const isMoneyBall =
    isDailyChallenge && dailyBrief.twistId === 'DOUBLE_MONEY'
      ? ballsLeftAtSpot <= 2
      : ballsLeftAtSpot === 1;
  const isOnFire = onFireShotsLeft > 0;
  const effectiveTargetZoneWidth =
    isDailyChallenge && dailyBrief.twistId === 'SNIPER_NIGHT'
      ? Math.max(8, currentLevelCfg.targetZoneWidth - 4)
      : currentLevelCfg.targetZoneWidth;

  const applyDailyWeatherTwist = useCallback(
    (w: WeatherState): WeatherState => {
      if (gameMode === 'DAILY_CHALLENGE' && dailyBrief.twistId === 'GALE_GAUNTLET') {
        return {
          ...w,
          windSpeed: Math.min(26, w.windSpeed + 6),
        };
      }
      return w;
    },
    [gameMode, dailyBrief.twistId]
  );

  // Save customizations
  useEffect(() => {
    try {
      localStorage.setItem(KIT_STORAGE_KEY, JSON.stringify(kit));
    } catch {
      // ignore
    }
  }, [kit]);

  useEffect(() => {
    try {
      localStorage.setItem(KIT2_STORAGE_KEY, JSON.stringify(kit2));
    } catch {
      // ignore
    }
  }, [kit2]);

  useEffect(() => {
    try {
      localStorage.setItem(COURT_STORAGE_KEY, courtTheme);
    } catch {
      // ignore
    }
  }, [courtTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(BALL_STORAGE_KEY, ballSkin);
    } catch {
      // ignore
    }
  }, [ballSkin]);

  useEffect(() => {
    try {
      localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(leaderboard));
    } catch {
      // ignore
    }
  }, [leaderboard]);

  useEffect(() => {
    try {
      localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(achProgress));
    } catch {
      // ignore
    }
  }, [achProgress]);

  // Dynamic MIDI intensity, On Fire speed boost, Pause mute & Victory fanfare
  useEffect(() => {
    soundEngine.setPaused(phase === 'PAUSED');
    soundEngine.setVictoryMode(phase === 'VICTORY');
    soundEngine.setOnFire(isOnFire && phase === 'PLAYING');
    if (phase === 'SETUP') {
      soundEngine.setIntensity(0);
      return;
    }
    if (phase === 'GAME_OVER' || phase === 'VICTORY') {
      soundEngine.setIntensity(1);
      return;
    }
    let intensity = levelIdx <= 1 ? 1 : levelIdx <= 3 ? 2 : 3;
    if (clockMinutes >= 600 || activeStreak >= 4 || isOnFire) {
      intensity = 3;
    } else if (activeStreak >= 2 && intensity < 2) {
      intensity = 2;
    }
    soundEngine.setIntensity(intensity);
  }, [phase, levelIdx, clockMinutes, activeStreak, isOnFire]);

  // Pause active game clock when device is locked/closed or browser tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && phase === 'PLAYING') {
        setPhase('PAUSED');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [phase]);

  // Final-hour clock heartbeat tick SFX (11:00 PM -> 12:00 AM)
  useEffect(() => {
    if (phase !== 'PLAYING' || gameMode === 'PASS_AND_PLAY') return;
    if (clockMinutes >= TOTAL_GAME_MINUTES - 60 && clockMinutes < TOTAL_GAME_MINUTES) {
      const tickBucket = Math.floor(clockMinutes / 2);
      if (tickBucket !== lastClockTickMinRef.current) {
        lastClockTickMinRef.current = tickBucket;
        soundEngine.playClockTick(clockMinutes >= TOTAL_GAME_MINUTES - 20);
      }
    }
  }, [phase, gameMode, clockMinutes]);

  const recordRunToLeaderboard = useCallback(
    (
      won: boolean,
      winnerKit: TeamKit,
      finalScore: number,
      finalClock: number,
      finalLevel: number,
      made: number,
      taken: number,
      maxStreak: number
    ) => {
      if (runRecordedRef.current) return;
      runRecordedRef.current = true;

      const entry: LeaderboardEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        teamName: winnerKit.teamName.trim() || 'METRO BALLERS',
        mode: gameMode,
        score: finalScore,
        won,
        levelReached: finalLevel,
        clockMinutesAtEnd: Math.round(finalClock),
        shotsMade: made,
        shotsTaken: taken,
        bestStreak: maxStreak,
        jerseyColor: winnerKit.jerseyColor,
        shortsColor: winnerKit.shortsColor,
        createdAt: new Date().toISOString(),
      };

      setLeaderboard((prev) => {
        const next = [...prev, entry].sort((a, b) => {
          if (a.won !== b.won) return a.won ? -1 : 1;
          if (a.won && b.won && a.clockMinutesAtEnd !== b.clockMinutesAtEnd) {
            return a.clockMinutesAtEnd - b.clockMinutesAtEnd;
          }
          if (b.score !== a.score) return b.score - a.score;
          return b.bestStreak - a.bestStreak;
        });
        return next.slice(0, 25);
      });
    },
    [gameMode]
  );

  const updateAchievements = useCallback(
    (updater: (prev: AchievementProgress) => AchievementProgress) => {
      setAchProgress((prev) => {
        const next = updater(prev);
        for (const def of ACHIEVEMENTS) {
          const val = next.progress[def.id] ?? 0;
          if (val >= def.target && !next.unlockedAt[def.id]) {
            next.unlockedAt = {
              ...next.unlockedAt,
              [def.id]: new Date().toISOString(),
            };
            setToastAchievement(def);
            if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
            toastTimeoutRef.current = window.setTimeout(() => {
              setToastAchievement(null);
            }, 3400);
          }
        }
        return next;
      });
    },
    []
  );

  const startNewDay = useCallback(() => {
    soundEngine.unlock();
    soundEngine.setVictoryMode(false);
    soundEngine.setOnFire(false);
    soundEngine.playButtonClick(720);
    soundEngine.triggerHaptic('medium');
    soundEngine.startMusic();
    requestAnimationFrame(() => focusGameSurface());

    if (resultTimeoutRef.current) {
      clearTimeout(resultTimeoutRef.current);
      resultTimeoutRef.current = null;
    }

    rngRef.current =
      gameMode === 'DAILY_CHALLENGE'
        ? createSeededRandom(`3PMB-${getTodayDateKey()}`)
        : () => Math.random();

    const startIdx = gameMode === 'DAILY_CHALLENGE' ? dailyBrief.startLevelIdx : 0;
    const startClock = gameMode === 'DAILY_CHALLENGE' ? dailyBrief.startClockMinutes : 0;
    const startCfg = LEVEL_CONFIGS[startIdx] ?? LEVEL_CONFIGS[0];

    runRecordedRef.current = false;
    lastClockTickMinRef.current = -1;
    setLevelIdx(startIdx);
    setTotalScore(0);
    setP2Score(0);
    setActivePlayer(1);
    setLevelScore(0);
    setClockMinutes(startClock);
    setCurrentSpotId(0);
    setBallsLeftAtSpot(startCfg.ballsPerSpot);
    setShotsMade(0);
    setShotsTaken(0);
    setP2ShotsMade(0);
    setP2ShotsTaken(0);
    setLevelShotsMade(0);
    setLevelShotsTaken(0);
    setStreak(0);
    setBestStreak(0);
    setP2Streak(0);
    setP2BestStreak(0);
    setOnFireShotsLeft(0);
    setPassPlayRacksDone(0);
    setTurnHandoff(null);

    powerValRef.current = 50;
    accuracyValRef.current = 50;
    powerDirRef.current = 1;
    accuracyDirRef.current = 1;
    setPowerValue(50);
    setAccuracyValue(50);
    setLockedPower(null);
    setLockedAccuracy(null);
    setShotStage('POWER');
    setPendingShot(null);

    weatherTimerRef.current = 0;
    nextWeatherRef.current = null;
    gustWarnedRef.current = false;
    setGustWarning(null);
    setWeather(applyDailyWeatherTwist(pickWeatherFromWeights(startIdx, rngRef.current)));
    setPhase('PLAYING');

    if (gameMode === 'PASS_AND_PLAY') {
      const p1Name = kit.teamName.trim() || 'PLAYER 1';
      triggerCommentary(
        `TIP-OFF! PLAYER 1 (${p1Name}) IS UP FIRST!`,
        'amber',
        `Two player battle! Player one, ${p1Name}, is up first!`
      );
    } else if (gameMode === 'DAILY_CHALLENGE') {
      triggerCommentary(
        `DAILY CHALLENGE @ ${dailyBrief.courtTheme.name.toUpperCase()}! ${dailyBrief.twistLabel}!`,
        'emerald',
        `Welcome to today's daily challenge at ${dailyBrief.courtTheme.name}! Score sixty points from 6 PM before midnight!`
      );
    } else {
      triggerCommentary(
        'WELCOME TO THE BLACKTOP! BEAT 100 BEFORE MIDNIGHT!',
        'amber',
        'Welcome to three point mega battle! Beat one hundred before midnight!'
      );
    }
  }, [
    focusGameSurface,
    gameMode,
    kit.teamName,
    triggerCommentary,
    dailyBrief,
    applyDailyWeatherTwist,
  ]);

  const advanceToNextLevel = useCallback(() => {
    const nextIdx = Math.min(LEVEL_CONFIGS.length - 1, levelIdx + 1);
    const nextCfg = LEVEL_CONFIGS[nextIdx];
    soundEngine.playButtonClick(740);
    soundEngine.triggerHaptic('medium');
    requestAnimationFrame(() => focusGameSurface());

    setLevelIdx(nextIdx);
    setLevelScore(0);
    setLevelShotsMade(0);
    setLevelShotsTaken(0);
    setCurrentSpotId(0);
    setBallsLeftAtSpot(nextCfg.ballsPerSpot);
    setLockedPower(null);
    setLockedAccuracy(null);
    powerValRef.current = 50;
    accuracyValRef.current = 50;
    setPowerValue(50);
    setAccuracyValue(50);
    setShotStage('POWER');
    setPendingShot(null);
    weatherTimerRef.current = 0;
    nextWeatherRef.current = null;
    gustWarnedRef.current = false;
    setGustWarning(null);
    setWeather(applyDailyWeatherTwist(pickWeatherFromWeights(nextIdx, rngRef.current)));
    setPhase('PLAYING');
    triggerCommentary(
      `LEVEL ${nextCfg.level}: ${nextCfg.title}! WATCH THE WIND!`,
      'sky',
      `Level ${nextCfg.level}, ${nextCfg.title}!`
    );
  }, [levelIdx, focusGameSurface, triggerCommentary, applyDailyWeatherTwist]);

  // Main real-time loop: 2-minute-per-second clock, weather shifts + 2s gust warnings, and shot meters
  const isModalOpen = showLeaderboard || showAchievements;
  const isGameBlocked = isModalOpen || Boolean(turnHandoff);
  useEffect(() => {
    if (phase !== 'PLAYING' || isGameBlocked) return;

    let animId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // 1. Advance clock (2 in-game mins per real sec; paused/cosmetic in 2P Pass & Play)
      if (gameMode !== 'PASS_AND_PLAY') {
        setClockMinutes((prev) => {
          const next = prev + dt * IN_GAME_MINUTES_PER_REAL_SECOND;
          if (next >= TOTAL_GAME_MINUTES) {
            return TOTAL_GAME_MINUTES;
          }
          return next;
        });
      }

      // 2. Weather shift timer + 2-second Gust Warning
      weatherTimerRef.current += dt;
      const shiftInterval = currentLevelCfg.weatherShiftIntervalSec;
      if (!gustWarnedRef.current && weatherTimerRef.current >= Math.max(1, shiftInterval - 2.2)) {
        gustWarnedRef.current = true;
        const upcoming = applyDailyWeatherTwist(
          pickWeatherFromWeights(levelIdx, rngRef.current)
        );
        nextWeatherRef.current = upcoming;
        const label =
          upcoming.rain === 'storm'
            ? 'STORM SURGE INCOMING!'
            : upcoming.windSpeed >= 12
            ? `GALE SHIFT (${upcoming.windSpeed} MPH)!`
            : 'WEATHER SHIFTING!';
        setGustWarning(label);
        soundEngine.playGustWarning();
      }

      if (weatherTimerRef.current >= shiftInterval) {
        weatherTimerRef.current = 0;
        gustWarnedRef.current = false;
        const upcoming =
          nextWeatherRef.current ??
          applyDailyWeatherTwist(pickWeatherFromWeights(levelIdx, rngRef.current));
        nextWeatherRef.current = null;
        setGustWarning(null);
        setWeather(upcoming);
      }

      // 3. Oscillate active meter
      const dailyBlitzFactor =
        gameMode === 'DAILY_CHALLENGE' && dailyBrief.twistId === 'BLITZ_CLOCK' ? 1.15 : 1;
      const weatherSpeedFactor =
        (0.92 + weather.rainFactor * 0.12 + (weather.windSpeed / 24) * 0.1) * dailyBlitzFactor;

      if (shotStage === 'POWER') {
        let p =
          powerValRef.current +
          powerDirRef.current * currentLevelCfg.powerSpeed * weatherSpeedFactor * dt;
        if (p >= 100) {
          p = 100;
          powerDirRef.current = -1;
        } else if (p <= 0) {
          p = 0;
          powerDirRef.current = 1;
        }
        powerValRef.current = p;
        setPowerValue(p);
      } else if (shotStage === 'ACCURACY') {
        let a =
          accuracyValRef.current +
          accuracyDirRef.current * currentLevelCfg.accuracySpeed * weatherSpeedFactor * dt;
        if (a >= 100) {
          a = 100;
          accuracyDirRef.current = -1;
        } else if (a <= 0) {
          a = 0;
          accuracyDirRef.current = 1;
        }
        accuracyValRef.current = a;
        setAccuracyValue(a);
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [phase, isGameBlocked, gameMode, shotStage, currentLevelCfg, levelIdx, weather]);

  // Detect midnight buzzer in Solo & Daily Challenge
  useEffect(() => {
    if (gameMode !== 'PASS_AND_PLAY' && phase === 'PLAYING' && clockMinutes >= TOTAL_GAME_MINUTES) {
      if (resultTimeoutRef.current) {
        clearTimeout(resultTimeoutRef.current);
        resultTimeoutRef.current = null;
      }
      soundEngine.playBuzzer();
      soundEngine.triggerHaptic('error');
      recordRunToLeaderboard(
        false,
        kit,
        totalScore,
        TOTAL_GAME_MINUTES,
        currentLevelCfg.level,
        shotsMade,
        shotsTaken,
        bestStreak
      );
      setPhase('GAME_OVER');
    }
  }, [
    gameMode,
    phase,
    clockMinutes,
    kit,
    totalScore,
    currentLevelCfg.level,
    shotsMade,
    shotsTaken,
    bestStreak,
    recordRunToLeaderboard,
  ]);

  const handleLockPower = useCallback(() => {
    if (phase !== 'PLAYING' || shotStage !== 'POWER' || isModalOpen) return;
    focusGameSurface();
    soundEngine.unlock();
    soundEngine.playButtonClick(640);
    soundEngine.triggerHaptic('light');
    setLockedPower(powerValRef.current);
    accuracyValRef.current = 50;
    accuracyDirRef.current = Math.random() > 0.5 ? 1 : -1;
    setAccuracyValue(50);
    setShotStage('ACCURACY');
  }, [phase, shotStage, isModalOpen, focusGameSurface]);

  const handleLockAccuracy = useCallback(() => {
    if (phase !== 'PLAYING' || shotStage !== 'ACCURACY' || isModalOpen) return;
    focusGameSurface();
    const pwr = lockedPower ?? 50;
    const acc = accuracyValRef.current;

    soundEngine.playButtonClick(820);
    setLockedAccuracy(acc);
    setShotStage('FLYING');

    shotCounterRef.current += 1;
    setPendingShot({
      id: shotCounterRef.current,
      spotId: currentSpotId,
      power: pwr,
      accuracy: acc,
      targetZoneWidth: effectiveTargetZoneWidth,
      weather,
      isMoneyBall,
      onFire: isOnFire,
    });
  }, [
    phase,
    shotStage,
    isModalOpen,
    lockedPower,
    currentSpotId,
    effectiveTargetZoneWidth,
    weather,
    isMoneyBall,
    isOnFire,
    focusGameSurface,
  ]);

  const confirmTurnHandoff = useCallback(() => {
    if (!turnHandoff) return;
    soundEngine.playButtonClick(740);
    soundEngine.triggerHaptic('medium');
    const spotName = SHOT_SPOTS[turnHandoff.spotIndex]?.name ?? 'The Arc';
    triggerCommentary(
      `PLAYER ${turnHandoff.nextPlayer} (${turnHandoff.teamName}) TAKES THE ROCK AT ${spotName.toUpperCase()}!`,
      turnHandoff.nextPlayer === 1 ? 'amber' : 'sky',
      `Player ${turnHandoff.nextPlayer}, ${turnHandoff.teamName}, let's shoot!`
    );
    setTurnHandoff(null);
    requestAnimationFrame(() => focusGameSurface());
  }, [turnHandoff, triggerCommentary, focusGameSurface]);

  useEffect(() => {
    if (phase === 'PLAYING' && !isGameBlocked) {
      focusGameSurface();
    }
  }, [phase, isGameBlocked, focusGameSurface]);

  const keyboardRef = useRef({
    phase,
    isModalOpen,
    turnHandoff,
    shotStage,
    handleLockPower,
    handleLockAccuracy,
    confirmTurnHandoff,
  });
  keyboardRef.current = {
    phase,
    isModalOpen,
    turnHandoff,
    shotStage,
    handleLockPower,
    handleLockAccuracy,
    confirmTurnHandoff,
  };

  const processGameKeyDown = useCallback((nativeEvent: KeyboardEvent) => {
    const state = keyboardRef.current;
    if (state.phase !== 'PLAYING' || state.isModalOpen) return;

    const isSpace =
      nativeEvent.code === 'Space' ||
      nativeEvent.key === ' ' ||
      nativeEvent.key === 'Spacebar' ||
      nativeEvent.keyCode === 32;
    const isEnter =
      nativeEvent.code === 'Enter' ||
      nativeEvent.key === 'Enter' ||
      nativeEvent.keyCode === 13;

    if (isSpace || nativeEvent.key === '1' || isEnter || nativeEvent.key === '2') {
      nativeEvent.preventDefault();
      nativeEvent.stopPropagation();

      if (handledKeyEventsRef.current.has(nativeEvent)) return;
      handledKeyEventsRef.current.add(nativeEvent);

      if (nativeEvent.repeat) return;

      if (state.turnHandoff) {
        if (isSpace || isEnter) {
          state.confirmTurnHandoff();
        }
        return;
      }

      if (isSpace || nativeEvent.key === '1') {
        if (state.shotStage === 'POWER') {
          state.handleLockPower();
        } else if (state.shotStage === 'ACCURACY' && isSpace) {
          state.handleLockAccuracy();
        }
      } else if (isEnter || nativeEvent.key === '2') {
        if (state.shotStage === 'ACCURACY') {
          state.handleLockAccuracy();
        }
      }
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      processGameKeyDown(e);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const state = keyboardRef.current;
      if (state.phase !== 'PLAYING' || state.isModalOpen) return;
      if (
        e.code === 'Space' ||
        e.key === ' ' ||
        e.key === 'Spacebar' ||
        e.keyCode === 32 ||
        e.code === 'Enter' ||
        e.keyCode === 13
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener('keydown', onKeyDown, { capture: true });
    document.addEventListener('keyup', onKeyUp, { capture: true });
    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    return () => {
      document.removeEventListener('keydown', onKeyDown, { capture: true });
      document.removeEventListener('keyup', onKeyUp, { capture: true });
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
    };
  }, [processGameKeyDown]);

  const handleShotComplete = useCallback(
    (outcome: ShotOutcome) => {
      if (phase !== 'PLAYING') return;

      const isP2Turn = gameMode === 'PASS_AND_PLAY' && activePlayer === 2;

      const curTaken = isP2Turn ? p2ShotsTaken : shotsTaken;
      const curMade = isP2Turn ? p2ShotsMade : shotsMade;
      const curScore = isP2Turn ? p2Score : totalScore;
      const curStreak = isP2Turn ? p2Streak : streak;
      const curBest = isP2Turn ? p2BestStreak : bestStreak;

      const nextTaken = curTaken + 1;
      const nextMade = curMade + (outcome.made ? 1 : 0);
      const nextScore = curScore + outcome.pointsAwarded;
      const nextStreak = outcome.made ? curStreak + 1 : 0;
      const nextBestStreak = Math.max(curBest, nextStreak);

      if (isP2Turn) {
        setP2ShotsTaken(nextTaken);
        setP2ShotsMade(nextMade);
        setP2Score(nextScore);
        setP2Streak(nextStreak);
        setP2BestStreak(nextBestStreak);
      } else {
        setShotsTaken(nextTaken);
        setShotsMade(nextMade);
        setTotalScore(nextScore);
        setStreak(nextStreak);
        setBestStreak(nextBestStreak);
      }

      const nextLevelTaken = levelShotsTaken + 1;
      const nextLevelMade = levelShotsMade + (outcome.made ? 1 : 0);
      const nextLevelScore = levelScore + outcome.pointsAwarded;
      setLevelShotsTaken(nextLevelTaken);
      setLevelShotsMade(nextLevelMade);
      setLevelScore(nextLevelScore);

      // On Fire! Heat mode & Live Commentary callouts
      let firedUpNow = false;
      if (onFireShotsLeft > 0) {
        const remaining = onFireShotsLeft - 1;
        setOnFireShotsLeft(outcome.made && nextStreak >= 3 ? Math.max(remaining, 2) : remaining);
      } else if (outcome.made && nextStreak === 3) {
        setOnFireShotsLeft(3);
        soundEngine.playOnFireIgnite();
        firedUpNow = true;
      } else if (!outcome.made) {
        setOnFireShotsLeft(0);
      }

      if (outcome.made) {
        if (firedUpNow) {
          triggerCommentary(
            `HE'S ON FIRE!! THREE IN A ROW FOR ${outcome.pointsAwarded} PTS!`,
            'amber',
            "He's on fire! Three straight buckets!"
          );
        } else if (outcome.isMoneyBall) {
          triggerCommentary(
            `MONEY BALL SPLASH!! +${outcome.pointsAwarded} MASSIVE POINTS!`,
            'amber',
            `Money ball! Boom! Plus ${outcome.pointsAwarded}!`
          );
        } else if (outcome.bullseye) {
          triggerCommentary(
            `BULLSEYE FROM DOWNTOWN! PURE PERFECTION! +${outcome.pointsAwarded}`,
            'emerald',
            'Bullseye from downtown!'
          );
        } else if (outcome.swish) {
          const lines = [
            'SPLASH! NOTHING BUT NET!',
            'RAINING THREES ON THE BLACKTOP!',
            'BOTTOMS UP! CLEAN SWISH!',
          ];
          const pick = lines[nextMade % lines.length];
          triggerCommentary(pick, 'emerald', pick);
        } else if (outcome.bank) {
          triggerCommentary('OFF THE GLASS AND IN! COUNT IT!', 'emerald', 'Bank is open!');
        } else {
          triggerCommentary(`BUCKET! GOOD FOR ${outcome.pointsAwarded}!`, 'emerald', 'Bucket! Count it!');
        }
      } else if (outcome.rimHits > 0) {
        const misses = [
          'CLANG! RIMMED OUT — SO CLOSE!',
          'HEARTBREAKER OFF THE IRON!',
          'IN AND OUT! THE CROWD GROANS!',
        ];
        const pick = misses[nextTaken % misses.length];
        triggerCommentary(pick, 'rose', pick);
      } else if (outcome.label === 'OFF GLASS!') {
        triggerCommentary('TOO STRONG OFF THE BACKBOARD!', 'rose', 'Too strong off glass!');
      } else {
        triggerCommentary('AIRBALL! CHECK THAT CROSSWIND!', 'rose', 'Airball! Check the wind!');
      }

      // Achievements update
      updateAchievements((prev) => {
        const nextProgress = { ...prev.progress };
        const spots = new Set(prev.spotsScoredAllTime);

        nextProgress['iron-man'] = (nextProgress['iron-man'] ?? 0) + 1;
        if (outcome.made) {
          nextProgress['first-splash'] = Math.max(1, nextProgress['first-splash'] ?? 0);
          spots.add(outcome.spotId);
          nextProgress['arc-tour'] = spots.size;

          if (weather.rain === 'rain' || weather.rain === 'storm') {
            nextProgress['rainmaker'] = (nextProgress['rainmaker'] ?? 0) + 1;
          }
          if (weather.windSpeed >= 12) {
            nextProgress['wind-whisperer'] = (nextProgress['wind-whisperer'] ?? 0) + 1;
          }
          if (outcome.swish) {
            nextProgress['pure-swish'] = (nextProgress['pure-swish'] ?? 0) + 1;
          }
          nextProgress['hot-hand'] = Math.max(nextProgress['hot-hand'] ?? 0, nextStreak);
        }
        if (gameMode !== 'PASS_AND_PLAY' && nextScore >= WIN_SCORE) {
          nextProgress['century-club'] = 1;
        }

        return {
          ...prev,
          progress: nextProgress,
          spotsScoredAllTime: Array.from(spots),
        };
      });

      // Check Victory (50 PTS in 2P Pass & Play, 60 PTS in Daily Challenge, 100 PTS in Solo)
      const winGoal =
        gameMode === 'PASS_AND_PLAY'
          ? PASS_PLAY_WIN_SCORE
          : gameMode === 'DAILY_CHALLENGE'
          ? DAILY_WIN_SCORE
          : WIN_SCORE;
      if (nextScore >= winGoal) {
        const winnerKit = isP2Turn ? kit2 : kit;
        const winnerName =
          winnerKit.teamName.trim() || (isP2Turn ? 'Player 2' : 'Player 1');
        soundEngine.playLevelClear();
        recordRunToLeaderboard(
          true,
          winnerKit,
          nextScore,
          clockMinutes,
          currentLevelCfg.level,
          nextMade,
          nextTaken,
          nextBestStreak
        );
        setShotStage('RESULT');
        resultTimeoutRef.current = window.setTimeout(() => {
          soundEngine.playCrowdCheer(true);
          if (gameMode === 'PASS_AND_PLAY') {
            triggerCommentary(
              `CHAMPION! CONGRATULATIONS PLAYER ${isP2Turn ? 2 : 1} (${winnerName})!`,
              'amber',
              `Game over! Congratulations to Player ${isP2Turn ? 2 : 1}, ${winnerName}, you are the champion!`
            );
          } else if (gameMode === 'DAILY_CHALLENGE') {
            triggerCommentary(
              `DAILY CHAMPION! CONGRATULATIONS ${winnerName}!`,
              'emerald',
              `Congratulations ${winnerName}! You conquered today's daily challenge!`
            );
          } else {
            triggerCommentary(
              `MEGA BATTLE CHAMPION! CONGRATULATIONS ${winnerName}!`,
              'amber',
              `Congratulations ${winnerName}! You are the three point mega battle champion!`
            );
          }
          setPhase('VICTORY');
        }, 650);
        return;
      }

      // Check Level Clear (Solo & Daily modes)
      if (gameMode !== 'PASS_AND_PLAY' && nextLevelScore >= currentLevelCfg.pointsNeeded) {
        soundEngine.playLevelClear();
        soundEngine.playCrowdCheer(true);
        const levelAccPct = nextLevelTaken > 0 ? (nextLevelMade / nextLevelTaken) * 100 : 0;
        updateAchievements((prev) => {
          const nextP = { ...prev.progress };
          if (currentLevelCfg.level + 1 >= 3 && clockMinutes <= 360) {
            nextP['beat-the-clock'] = 1;
          }
          if (levelAccPct >= 60) {
            nextP['sharp-shooter'] = 1;
          }
          return { ...prev, progress: nextP };
        });

        setShotStage('RESULT');
        resultTimeoutRef.current = window.setTimeout(() => {
          setPhase('LEVEL_CLEAR');
        }, 650);
        return;
      }

      // Advance to next ball / spot / 2P player handoff
      setShotStage('RESULT');
      resultTimeoutRef.current = window.setTimeout(() => {
        if (ballsLeftAtSpot - 1 <= 0) {
          const nextSpot = (currentSpotId + 1) % 5;
          setCurrentSpotId(nextSpot);
          setBallsLeftAtSpot(currentLevelCfg.ballsPerSpot);

          if (gameMode === 'PASS_AND_PLAY') {
            const nextRackTotal = passPlayRacksDone + 1;
            setPassPlayRacksDone(nextRackTotal);
            const nextP: 1 | 2 = activePlayer === 1 ? 2 : 1;
            setActivePlayer(nextP);
            setOnFireShotsLeft(0);
            const nextLvl = Math.min(4, Math.floor(nextRackTotal / 2));
            if (nextLvl !== levelIdx) {
              setLevelIdx(nextLvl);
              setWeather(pickWeatherFromWeights(nextLvl, rngRef.current));
            }
            const nextTeamName = (nextP === 1 ? kit.teamName : kit2.teamName).trim() || `PLAYER ${nextP}`;
            soundEngine.playTurnSwap();
            triggerCommentary(
              `RACK COMPLETE! PASS THE IPAD TO PLAYER ${nextP} (${nextTeamName})!`,
              nextP === 1 ? 'amber' : 'sky',
              `Rack over! Pass the iPad to Player ${nextP}, ${nextTeamName}!`
            );
            setTurnHandoff({
              nextPlayer: nextP,
              teamName: nextTeamName,
              spotIndex: nextSpot,
            });
          }
        } else {
          setBallsLeftAtSpot(ballsLeftAtSpot - 1);
        }

        setLockedPower(null);
        setLockedAccuracy(null);
        powerValRef.current = 50;
        powerDirRef.current = Math.random() > 0.5 ? 1 : -1;
        setPowerValue(50);
        setAccuracyValue(50);
        setShotStage('POWER');
      }, 460);
    },
    [
      phase,
      gameMode,
      activePlayer,
      p2ShotsTaken,
      p2ShotsMade,
      p2Score,
      p2Streak,
      p2BestStreak,
      shotsTaken,
      shotsMade,
      totalScore,
      streak,
      bestStreak,
      levelShotsTaken,
      levelShotsMade,
      levelScore,
      onFireShotsLeft,
      weather,
      clockMinutes,
      currentLevelCfg,
      kit,
      kit2,
      ballsLeftAtSpot,
      currentSpotId,
      passPlayRacksDone,
      levelIdx,
      updateAchievements,
      recordRunToLeaderboard,
      triggerCommentary,
    ]
  );

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const toggleHaptics = () => {
    const next = !hapticsOn;
    setHapticsOn(next);
    soundEngine.setHapticsEnabled(next);
    if (next) soundEngine.triggerHaptic('light');
  };

  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    soundEngine.setVoiceEnabled(next);
  };

  const toggleVoiceGender = () => {
    const next: CommentaryGender = voiceGender === 'female' ? 'male' : 'female';
    soundEngine.playButtonClick(next === 'male' ? 520 : 660);
    setVoiceGender(next);
    soundEngine.setVoiceGender(next);
  };

  const handleChangeMusicStyle = (style: MusicStyle) => {
    soundEngine.unlock();
    soundEngine.playButtonClick(style === 'hiphop' ? 540 : 680);
    setMusicStyle(style);
    soundEngine.setMusicStyle(style);
  };

  const unlockedBadgesCount = Object.keys(achProgress.unlockedAt).length;

  // Victory details for either 1P or 2P
  const p2Won = gameMode === 'PASS_AND_PLAY' && p2Score >= PASS_PLAY_WIN_SCORE;
  const championKit = p2Won ? kit2 : kit;
  const championScore = p2Won ? p2Score : totalScore;
  const championMade = p2Won ? p2ShotsMade : shotsMade;
  const championTaken = p2Won ? p2ShotsTaken : shotsTaken;
  const championStreak = p2Won ? p2BestStreak : bestStreak;

  return (
    <div
      ref={appRootRef}
      tabIndex={phase === 'PLAYING' && !isGameBlocked ? 0 : undefined}
      onKeyDown={(e) => {
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        ) {
          return;
        }
        processGameKeyDown(e.nativeEvent);
      }}
      onPointerDown={() => {
        if (phase === 'PLAYING' && !isGameBlocked) {
          focusGameSurface();
        }
      }}
      className={`${
        phase === 'SETUP' ? 'min-h-screen' : 'h-dvh overflow-hidden'
      } bg-[#0e111b] text-[#f8f4e3] flex flex-col outline-none`}
    >
      {/* Compact Arcade Top Bar */}
      <header className="shrink-0 w-full border-b-2 border-slate-800 bg-[#121626] px-3 sm:px-5 py-1.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-pixel text-[10px] sm:text-xs text-amber-300 whitespace-nowrap shrink-0">
              3-POINT MEGA BATTLE
            </span>
            {phase !== 'SETUP' && (
              <span className="hidden sm:inline font-retro text-lg text-slate-300 truncate">
                · {activeKit.teamName.trim() || 'METRO BALLERS'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick(600);
                setShowLeaderboard(true);
              }}
              aria-label="Open Leaderboard"
              title="Leaderboard"
              className="min-w-[40px] min-h-[40px] px-2 bg-slate-800 border-2 border-slate-600 hover:border-amber-300 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-300" />
              <span className="hidden md:inline font-pixel text-[9px] text-white">RANK</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick(620);
                setShowAchievements(true);
              }}
              aria-label="Open Achievements"
              title="Achievements"
              className="min-w-[40px] min-h-[40px] px-2 bg-slate-800 border-2 border-slate-600 hover:border-sky-300 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Award className="w-4 h-4 text-sky-300" />
              <span className="hidden md:inline font-pixel text-[9px] text-white tabular-nums">
                {unlockedBadgesCount}/{ACHIEVEMENTS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleHaptics}
              aria-label={hapticsOn ? 'Disable Haptics' : 'Enable Haptics'}
              title={hapticsOn ? 'Haptics On' : 'Haptics Off'}
              className={`min-w-[40px] min-h-[40px] px-2 border-2 flex items-center justify-center cursor-pointer ${
                hapticsOn
                  ? 'bg-slate-800 border-emerald-500/70 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            >
              <Smartphone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                handleChangeMusicStyle(musicStyle === 'arcade' ? 'hiphop' : 'arcade')
              }
              aria-label={`Music style: ${musicStyle === 'hiphop' ? 'Hip Hop' : '16-Bit Arcade'}. Tap to switch`}
              title={`Music: ${musicStyle === 'hiphop' ? 'Hip Hop' : '16-Bit Arcade'} (Tap to switch)`}
              className={`min-w-[40px] min-h-[38px] px-2 border-2 flex items-center justify-center gap-1 cursor-pointer ${
                musicStyle === 'hiphop'
                  ? 'bg-purple-900/80 border-purple-400 text-purple-200'
                  : 'bg-slate-800 border-amber-400/70 text-amber-300'
              }`}
            >
              <Music className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline font-pixel text-[8px] whitespace-nowrap">
                {musicStyle === 'hiphop' ? 'HIP HOP' : 'ARCADE'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleVoice}
              aria-label={voiceOn ? 'Mute Announcer Voice' : 'Enable Announcer Voice'}
              title={voiceOn ? 'Announcer Voice On' : 'Announcer Voice Off'}
              className={`min-w-[40px] min-h-[38px] px-2 border-2 flex items-center justify-center cursor-pointer ${
                voiceOn
                  ? 'bg-slate-800 border-sky-400/70 text-sky-300'
                  : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            >
              {voiceOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={toggleVoiceGender}
              aria-label={`Commentary voice: ${voiceGender === 'male' ? 'Male' : 'Female'}. Tap to switch`}
              title={`Commentary Voice: ${voiceGender === 'male' ? 'Male' : 'Female'} (Tap to switch)`}
              className={`min-w-[36px] min-h-[38px] px-1.5 border-2 font-pixel text-[8px] flex items-center justify-center cursor-pointer ${
                voiceOn
                  ? voiceGender === 'male'
                    ? 'bg-emerald-950 border-emerald-400/70 text-emerald-300'
                    : 'bg-sky-950 border-sky-400/70 text-sky-300'
                  : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            >
              {voiceGender === 'male' ? 'M' : 'F'}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              title={muted ? 'Audio Muted' : 'Audio On'}
              className={`min-w-[40px] min-h-[38px] px-2 border-2 flex items-center justify-center cursor-pointer ${
                !muted
                  ? 'bg-slate-800 border-amber-400/70 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <PWAInstallButton />

            {phase === 'PLAYING' && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.setPaused(true);
                  setPhase('PAUSED');
                }}
                aria-label="Pause Game"
                className="min-w-[40px] min-h-[40px] px-2 bg-slate-800 border-2 border-slate-600 hover:border-white flex items-center justify-center cursor-pointer"
              >
                <Pause className="w-4 h-4 text-white" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 min-h-0 flex flex-col ${phase === 'SETUP' ? 'justify-center' : ''}`}>
        {phase === 'SETUP' ? (
          <SetupScreen
            gameMode={gameMode}
            onChangeMode={setGameMode}
            kit={kit}
            onChangeKit={setKit}
            kit2={kit2}
            onChangeKit2={setKit2}
            courtTheme={courtTheme}
            onChangeCourtTheme={setCourtTheme}
            ballSkin={ballSkin}
            onChangeBallSkin={setBallSkin}
            musicStyle={musicStyle}
            onChangeMusicStyle={handleChangeMusicStyle}
            voiceGender={voiceGender}
            onChangeVoiceGender={(g) => {
              soundEngine.playButtonClick(g === 'male' ? 520 : 660);
              setVoiceGender(g);
              soundEngine.setVoiceGender(g);
            }}
            dailyBrief={dailyBrief}
            onStartGame={startNewDay}
            onOpenLeaderboard={() => setShowLeaderboard(true)}
            onOpenAchievements={() => setShowAchievements(true)}
            achievementProgress={achProgress}
            leaderboardCount={leaderboard.length}
          />
        ) : (
          <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-2 sm:px-3 py-1.5 flex flex-col gap-1.5">
            {/* Prominent 16-Bit Arcade Scoreboard */}
            <ScoreboardBanner
              gameMode={gameMode}
              activePlayer={activePlayer}
              kit1={kit}
              kit2={kit2}
              p1Score={totalScore}
              p2Score={p2Score}
              levelScore={levelScore}
              levelConfig={currentLevelCfg}
              clockMinutes={clockMinutes}
              shotsMade={activePlayer === 2 && gameMode === 'PASS_AND_PLAY' ? p2ShotsMade : shotsMade}
              shotsTaken={activePlayer === 2 && gameMode === 'PASS_AND_PLAY' ? p2ShotsTaken : shotsTaken}
              streak={activeStreak}
              onFireShotsLeft={onFireShotsLeft}
              isMoneyBall={isMoneyBall}
              gustWarning={gustWarning}
              dailyTwistLabel={isDailyChallenge ? dailyBrief.twistLabel : undefined}
              commentaryText={commentary.text}
              commentaryTone={commentary.tone}
            />

            {/* 16-Bit Outdoor Streetball Court Canvas */}
            <CourtCanvas
              kit={activeKit}
              courtTheme={activeCourtTheme}
              ballSkin={ballSkin}
              clockMinutes={clockMinutes}
              currentSpotId={currentSpotId}
              ballsLeftAtSpot={ballsLeftAtSpot}
              ballsPerSpot={currentLevelCfg.ballsPerSpot}
              levelNumber={currentLevelCfg.level}
              shotStage={shotStage}
              weather={weather}
              pendingShot={pendingShot}
              onShotComplete={handleShotComplete}
              isPaused={phase !== 'PLAYING' || isGameBlocked}
              streak={activeStreak}
              onFire={isOnFire}
              isMoneyBall={isMoneyBall}
              gustWarning={gustWarning}
            />

            {/* Two-Stage Power & Accuracy Controls */}
            <ShotControls
              gameMode={gameMode}
              activePlayer={activePlayer}
              activeTeamName={activeKit.teamName.trim() || `PLAYER ${activePlayer}`}
              shotStage={shotStage}
              powerValue={powerValue}
              lockedPower={lockedPower}
              accuracyValue={accuracyValue}
              lockedAccuracy={lockedAccuracy}
              weather={weather}
              currentSpotId={currentSpotId}
              ballsLeftAtSpot={ballsLeftAtSpot}
              ballsPerSpot={currentLevelCfg.ballsPerSpot}
              targetZoneWidth={effectiveTargetZoneWidth}
              levelNumber={currentLevelCfg.level}
              isMoneyBall={isMoneyBall}
              onFire={isOnFire}
              gustWarning={gustWarning}
              onLockPower={handleLockPower}
              onLockAccuracy={handleLockAccuracy}
            />
          </div>
        )}
      </main>

      {/* Achievement Unlock Toast — Top-Center so it never blocks Accuracy or Power controls on iPad */}
      {toastAchievement && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 pointer-events-none pixel-box px-3 py-2 flex items-center gap-2.5 bg-[#15203b] border-amber-300 max-w-xs w-max shadow-2xl">
          <div
            className="w-10 h-10 border-2 border-white flex items-center justify-center shrink-0"
            style={{ backgroundColor: toastAchievement.badgeColor }}
          >
            <Award className="w-5 h-5 text-slate-950" />
          </div>
          <div className="min-w-0">
            <div className="font-pixel text-[9px] text-amber-300">BADGE UNLOCKED!</div>
            <div className="font-pixel text-[10px] text-white truncate mt-1">
              {toastAchievement.title}
            </div>
          </div>
        </div>
      )}

      {/* On Fire Floating Notification */}
      {phase === 'PLAYING' && !turnHandoff && onFireShotsLeft === 3 && shotStage === 'POWER' && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none pixel-box bg-[#431407] border-amber-300 px-4 py-2 flex items-center gap-2">
          <Flame className="w-5 h-5 text-amber-300 animate-bounce" />
          <span className="font-pixel text-xs text-amber-300">HE&apos;S ON FIRE! (+5% GREEN ZONE)</span>
        </div>
      )}

      {/* Unmistakable 2-Player Turn Swap Handoff Overlay */}
      {phase === 'PLAYING' && turnHandoff && (
        <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
          <div
            className={`pixel-box w-full max-w-md p-5 text-center flex flex-col gap-3.5 ${
              turnHandoff.nextPlayer === 1 ? 'border-amber-300' : 'border-sky-300'
            }`}
          >
            <div className="flex items-center justify-center gap-2 font-pixel text-xs text-emerald-300">
              <Users className="w-4 h-4 shrink-0" />
              <span>RACK COMPLETE · TURN SWAP!</span>
            </div>

            <div className="flex justify-center">
              <PixelPlayerPreview
                kit={turnHandoff.nextPlayer === 1 ? kit : kit2}
                pose="idle"
                size={96}
              />
            </div>

            <div>
              <p
                className={`font-pixel text-sm sm:text-base ${
                  turnHandoff.nextPlayer === 1 ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                PASS THE IPAD TO PLAYER {turnHandoff.nextPlayer}!
              </p>
              <h2 className="font-pixel text-lg sm:text-xl text-white mt-1.5">
                {turnHandoff.teamName}
              </h2>
              <p className="font-retro text-xl text-slate-300 mt-1">
                Next Spot: {SHOT_SPOTS[turnHandoff.spotIndex]?.name} ({SHOT_SPOTS[turnHandoff.spotIndex]?.angleLabel})
              </p>
            </div>

            <div className="pixel-box-dark p-3 grid grid-cols-2 gap-2 font-retro text-xl">
              <div className={turnHandoff.nextPlayer === 1 ? 'text-amber-300' : 'text-slate-400'}>
                <div className="text-sm">P1 · {kit.teamName.trim() || 'TEAM 1'}</div>
                <div className="font-bold text-2xl tabular-nums">{totalScore} PTS</div>
              </div>
              <div className={turnHandoff.nextPlayer === 2 ? 'text-sky-300' : 'text-slate-400'}>
                <div className="text-sm">P2 · {kit2.teamName.trim() || 'TEAM 2'}</div>
                <div className="font-bold text-2xl tabular-nums">{p2Score} PTS</div>
              </div>
            </div>

            <button
              type="button"
              onClick={confirmTurnHandoff}
              className={`pixel-btn w-full min-h-[54px] font-pixel text-xs flex items-center justify-center gap-2 cursor-pointer text-slate-950 ${
                turnHandoff.nextPlayer === 1
                  ? 'bg-amber-400 hover:bg-amber-300'
                  : 'bg-sky-400 hover:bg-sky-300'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>START PLAYER {turnHandoff.nextPlayer} TURN [SPACE]</span>
            </button>
          </div>
        </div>
      )}

      {/* Level Clear Intermission Overlay (Clock Paused) */}
      {phase === 'LEVEL_CLEAR' && (
        <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
          <div className="pixel-box w-full max-w-md p-5 text-center flex flex-col gap-3.5">
            <PixelPlayerPreview kit={kit} pose="celebrate" size={92} />
            <div>
              <p className="font-pixel text-xs text-emerald-400">LEVEL {currentLevelCfg.level} COMPLETE!</p>
              <h2 className="font-pixel text-lg text-white mt-2">
                {currentLevelCfg.title} CLEARED
              </h2>
              <p className="font-retro text-xl text-amber-300 mt-1">
                Clock Paused at {formatClockTime(clockMinutes)}
              </p>
            </div>

            <div className="pixel-box-dark p-3 grid grid-cols-2 gap-2 font-retro text-xl">
              <div>
                <div className="text-slate-400 text-base">TOTAL SCORE</div>
                <div className="text-amber-300 font-bold tabular-nums">
                  {totalScore} / {WIN_SCORE} PTS
                </div>
              </div>
              <div>
                <div className="text-slate-400 text-base">LEVEL FG%</div>
                <div className="text-sky-300 font-bold tabular-nums">
                  {levelShotsTaken > 0 ? Math.round((levelShotsMade / levelShotsTaken) * 100) : 0}%
                </div>
              </div>
            </div>

            <div className="text-left pixel-box-dark p-3 font-retro text-lg text-slate-200">
              <span className="text-amber-300">NEXT UP:</span> Level {levelIdx + 2} (
              {LEVEL_CONFIGS[levelIdx + 1]?.title}) — Need{' '}
              {LEVEL_CONFIGS[levelIdx + 1]?.pointsNeeded} PTS ({Math.ceil((LEVEL_CONFIGS[levelIdx + 1]?.pointsNeeded ?? 0) / POINTS_PER_BASKET)} baskets).
              {levelIdx + 2 >= 4
                ? ' Watch out for rival defenders closing out on your jumper!'
                : ' Expect stronger gusts and shifting rain!'}
            </div>

            <button
              type="button"
              onClick={advanceToNextLevel}
              className="pixel-btn w-full min-h-[54px] bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-pixel text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>START LEVEL {levelIdx + 2}</span>
            </button>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {phase === 'PAUSED' && (
        <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
          <div className="pixel-box w-full max-w-sm p-5 text-center flex flex-col gap-3">
            <h2 className="font-pixel text-base text-amber-300">GAME PAUSED</h2>
            <p className="font-retro text-xl text-slate-300">
              {gameMode === 'PASS_AND_PLAY'
                ? `${activeKit.teamName.trim() || 'TEAM'} Turn`
                : `Clock paused at ${formatClockTime(clockMinutes)}`}
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.setPaused(false);
                soundEngine.playButtonClick(680);
                setPhase('PLAYING');
              }}
              className="pixel-btn min-h-[50px] bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-pixel text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>RESUME</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.setPaused(false);
                startNewDay();
              }}
              className="pixel-btn min-h-[48px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>RESTART BATTLE</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.setPaused(false);
                soundEngine.playButtonClick(500);
                setPhase('SETUP');
              }}
              className="pixel-btn min-h-[48px] bg-slate-700 hover:bg-slate-600 text-white font-pixel text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>TEAM SETUP</span>
            </button>
          </div>
        </div>
      )}

      {/* Midnight Game Over Modal */}
      {phase === 'GAME_OVER' && (
        <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
          <div className="pixel-box w-full max-w-md p-5 text-center flex flex-col gap-3.5 border-rose-500">
            <PixelPlayerPreview kit={kit} pose="idle" size={92} />
            <div>
              <p className="font-pixel text-xs text-rose-400">12:00 AM BUZZER!</p>
              <h2 className="font-pixel text-lg text-white mt-2">MIDNIGHT STRUCK</h2>
              <p className="font-retro text-xl text-slate-300 mt-1">
                Time ran out before hitting 100 points. Start a new day at 12:00 PM!
              </p>
            </div>

            <div className="pixel-box-dark p-3 grid grid-cols-3 gap-2 font-retro text-xl">
              <div>
                <div className="text-slate-400 text-sm">SCORE</div>
                <div className="text-amber-300 font-bold tabular-nums">{totalScore}</div>
              </div>
              <div>
                <div className="text-slate-400 text-sm">LEVEL</div>
                <div className="text-white font-bold tabular-nums">{currentLevelCfg.level}/5</div>
              </div>
              <div>
                <div className="text-slate-400 text-sm">FG%</div>
                <div className="text-sky-300 font-bold tabular-nums">
                  {shotsTaken > 0 ? Math.round((shotsMade / shotsTaken) * 100) : 0}%
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={startNewDay}
                className="pixel-btn min-h-[54px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>START A NEW DAY (12:00 PM)</span>
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowLeaderboard(true)}
                  className="pixel-btn min-h-[46px] bg-slate-700 hover:bg-slate-600 text-white font-pixel text-[10px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>LEADERBOARD</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('SETUP')}
                  className="pixel-btn min-h-[46px] bg-slate-700 hover:bg-slate-600 text-white font-pixel text-[10px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>CHANGE KIT</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal with Confetti, Streamers, Trophy & Championship Music */}
      {phase === 'VICTORY' && (
        <>
          <VictoryConfettiCanvas />
          <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
            <div className="pixel-box w-full max-w-md p-5 text-center flex flex-col gap-3.5 border-amber-300 relative z-10">
              <div className="flex items-end justify-center gap-4">
                <PixelPlayerPreview kit={championKit} pose="celebrate" size={96} />
                <PixelTrophy size={92} />
              </div>
              <div>
                <p className="font-pixel text-xs text-amber-300">
                  {gameMode === 'PASS_AND_PLAY'
                    ? `${PASS_PLAY_WIN_SCORE}+ POINTS VICTORY!`
                    : gameMode === 'DAILY_CHALLENGE'
                    ? `${DAILY_WIN_SCORE}+ POINTS DAILY VICTORY!`
                    : '100+ POINTS REACHED!'}
                </p>
                <h2 className="font-pixel text-lg text-emerald-400 mt-2">
                  {gameMode === 'PASS_AND_PLAY'
                    ? `${championKit.teamName.trim() || (p2Won ? 'PLAYER 2' : 'PLAYER 1')} WINS!`
                    : gameMode === 'DAILY_CHALLENGE'
                    ? 'DAILY CHALLENGE CHAMPION!'
                    : 'MEGA BATTLE CHAMPION!'}
                </h2>
                <p className="font-retro text-xl text-slate-200 mt-1">
                  {gameMode === 'PASS_AND_PLAY'
                    ? `Final Score: ${totalScore} - ${p2Score}`
                    : `${championKit.teamName.trim() || 'METRO BALLERS'} beat the clock at ${formatClockTime(clockMinutes)}!`}
                </p>
              </div>

              <div className="pixel-box-dark p-3 grid grid-cols-3 gap-2 font-retro text-xl">
                <div>
                  <div className="text-slate-400 text-sm">SCORE</div>
                  <div className="text-amber-300 font-bold tabular-nums">{championScore}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-sm">STREAK</div>
                  <div className="text-orange-400 font-bold tabular-nums">{championStreak}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-sm">FG%</div>
                  <div className="text-sky-300 font-bold tabular-nums">
                    {championTaken > 0 ? Math.round((championMade / championTaken) * 100) : 0}%
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={startNewDay}
                  className="pixel-btn min-h-[54px] bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-pixel text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>PLAY AGAIN</span>
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowLeaderboard(true)}
                    className="pixel-btn min-h-[46px] bg-slate-700 hover:bg-slate-600 text-white font-pixel text-[10px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 text-amber-300" />
                    <span>LEADERBOARD</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase('SETUP')}
                    className="pixel-btn min-h-[46px] bg-slate-700 hover:bg-slate-600 text-white font-pixel text-[10px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Settings className="w-4 h-4" />
                    <span>CHANGE KIT</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modals */}
      {showLeaderboard && (
        <LeaderboardModal
          entries={leaderboard}
          onClose={() => setShowLeaderboard(false)}
          onClear={() => setLeaderboard([])}
        />
      )}

      {showAchievements && (
        <AchievementsModal
          progressData={achProgress}
          onClose={() => setShowAchievements(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
