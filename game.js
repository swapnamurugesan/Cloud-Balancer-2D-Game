const startButton = document.querySelector("#start-button");
const liveMessage = document.querySelector("#live-message");
const shell = document.querySelector(".shell");
const soundSettingsButton = document.querySelector("#sound-settings-button");
const soundButtonLabel = document.querySelector("#sound-button-label");
const soundPanel = document.querySelector("#sound-panel");
const soundCloseButton = document.querySelector("#sound-close-button");
const volumeSlider = document.querySelector("#volume-slider");
const volumeValue = document.querySelector("#volume-value");
const soundMuteButton = document.querySelector("#sound-mute-button");
const gameScreen = document.querySelector("#game-screen");
const gameTitle = document.querySelector("#game-screen-title");
const restartButton = document.querySelector("#restart-button");
const pauseButton = document.querySelector("#pause-button");
const pauseOverlay = document.querySelector("#pause-overlay");
const pauseOverlayEyebrow = document.querySelector("#pause-overlay-eyebrow");
const pauseOverlayStatus = document.querySelector("#pause-overlay-status");
const resumeButton = document.querySelector("#resume-button");
const pauseRestartButton = document.querySelector("#pause-restart-button");
const pauseMainMenuButton = document.querySelector("#pause-main-menu-button");
const levelOverlay = document.querySelector("#level-overlay");
const levelOverlayTitle = document.querySelector("#level-overlay-title");
const levelOverlayMessage = document.querySelector("#level-overlay-message");
const nextLevelButton = document.querySelector("#next-level-button");
const finishGameButton = document.querySelector("#finish-game-button");
const victoryCelebration = document.querySelector("#victory-celebration");
const victoryCelebrationBadge = document.querySelector("#victory-celebration-badge");
const retryLevelButton = document.querySelector("#retry-level-button");
const replayLevelButton = document.querySelector("#replay-level-button");
const overlayLevelSelectButton = document.querySelector("#overlay-level-select-button");
const returnHomeButton = document.querySelector("#return-home-button");
const stageGuide = document.querySelector("#stage-guide");
const challengeTitle = document.querySelector("#challenge-guide-title");
const levelOverlayEyebrow = document.querySelector(
  "#level-overlay .eyebrow",
);
const levelValue = document.querySelector(".hud__item:first-child .hud__value");
const levelOneSelectButton = document.querySelector("#level-one-select");
const levelTwoSelectButton = document.querySelector("#level-two-select");
const levelThreeSelectButton = document.querySelector("#level-three-select");
const levelFourSelectButton = document.querySelector("#level-four-select");
const levelFiveSelectButton = document.querySelector("#level-five-select");
const levelSelectHint = document.querySelector("#level-select-hint");
const levelSelectSummary = document.querySelector("#level-select-summary");
const openLevelSelectButton = document.querySelector("#open-level-select-button");
const levelSelectScreen = document.querySelector("#level-select-screen");
const levelSelectTitle = document.querySelector("#level-select-title");
const levelScreenProgress = document.querySelector("#level-screen-progress");
const levelSelectBackButton = document.querySelector("#level-select-back-button");
const resetProgressButton = document.querySelector("#reset-progress-button");
const openSettingsButton = document.querySelector("#open-settings-button");
const settingsScreen = document.querySelector("#settings-screen");
const settingsTitle = document.querySelector("#settings-title");
const settingsBackButton = document.querySelector("#settings-back-button");
const settingsLevelSelectButton = document.querySelector("#settings-level-select-button");
const settingsSoundToggle = document.querySelector("#settings-sound-toggle");
const settingsMusicVolume = document.querySelector("#settings-music-volume");
const settingsMusicValue = document.querySelector("#settings-music-value");
const settingsSfxToggle = document.querySelector("#settings-sfx-toggle");
const settingsSfxVolume = document.querySelector("#settings-sfx-volume");
const settingsSfxValue = document.querySelector("#settings-sfx-value");
const settingsAnimationsToggle = document.querySelector("#settings-animations-toggle");
const gameCanvas = document.querySelector("#game-canvas");
const canvasContext = gameCanvas.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const particles = Array.from({ length: 28 }, (_, index) => ({
  x: ((index * 73 + 19) % 101) / 101,
  y: ((index * 47 + 11) % 97) / 97,
  size: 0.7 + (index % 3) * 0.35,
  speed: 0.5 + (index % 5) * 0.18,
  phase: index * 1.7,
}));
let animationFrameId = null;
let hoveredServer = -1;
let selectedServer = -1;
let hoveredWorkload = -1;
let selectedWorkload = -1;
let score = 0;
let elapsedSeconds = 0;
let timerIntervalId = null;
let timerResumeTimeoutId = null;
let nextTimerTickAt = 0;
let pausedTickRemainingMs = 1000;
let isPaused = false;
let pausedAt = 0;
let totalPausedMs = 0;
let levelFinished = false;
let collisionFlashIndex = -1;
let collisionFlashUntil = 0;
let currentStageIndex = 0;
let currentLevel = 1;
let levelTwoUnlocked = false;
let levelThreeUnlocked = false;
let levelFourUnlocked = false;
let levelFiveUnlocked = false;
const PROGRESS_STORAGE_KEY = "cloudBalancerProgress_v1";
const AUDIO_STORAGE_KEY = "cloudBalancerAudio_v1";
const levelStars = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
const levelBestScores = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
const levelFourTimeLimit = 45;
const levelFiveTimeLimit = 50;

const audioState = {
  ctx: null,
  masterGain: null,
  musicGain: null,
  sfxGain: null,
  volume: 0.65,
  musicVolume: 0.65,
  sfxVolume: 0.75,
  sfxEnabled: true,
  animationsEnabled: true,
  muted: false,
  musicIntervalId: null,
  musicPlaying: false,
  stepIndex: 0,
  lastWarningAt: -1,
};

function isAnimationsEnabled() {
  return audioState.animationsEnabled && !reducedMotion.matches;
}

function applyAnimationSetting() {
  document.documentElement.classList.toggle("animations-disabled", !audioState.animationsEnabled);
  if (!isAnimationsEnabled()) {
    stopPlayfieldAnimation();
  } else if (!gameScreen.hidden && !isPaused && !levelFinished && animationFrameId === null) {
    animationFrameId = window.requestAnimationFrame(animatePlayfield);
  }
}

function loadAudioSettings() {
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.volume === "number" && Number.isFinite(parsed.volume)) {
      audioState.volume = Math.min(1, Math.max(0, parsed.volume));
    }
    if (typeof parsed?.musicVolume === "number" && Number.isFinite(parsed.musicVolume)) {
      audioState.musicVolume = Math.min(1, Math.max(0, parsed.musicVolume));
    }
    if (typeof parsed?.sfxVolume === "number" && Number.isFinite(parsed.sfxVolume)) {
      audioState.sfxVolume = Math.min(1, Math.max(0, parsed.sfxVolume));
    }
    if (typeof parsed?.sfxEnabled === "boolean") {
      audioState.sfxEnabled = parsed.sfxEnabled;
    }
    if (typeof parsed?.animationsEnabled === "boolean") {
      audioState.animationsEnabled = parsed.animationsEnabled;
    }
    if (typeof parsed?.muted === "boolean") {
      audioState.muted = parsed.muted;
    }
  } catch {
    // Ignore storage restrictions.
  }
}

function saveAudioSettings() {
  try {
    window.localStorage.setItem(
      AUDIO_STORAGE_KEY,
      JSON.stringify({
        volume: audioState.volume,
        musicVolume: audioState.musicVolume,
        sfxVolume: audioState.sfxVolume,
        sfxEnabled: audioState.sfxEnabled,
        animationsEnabled: audioState.animationsEnabled,
        muted: audioState.muted,
      }),
    );
  } catch {
    // Ignore storage restrictions.
  }
}

function applyAudioGain() {
  if (!audioState.ctx || !audioState.masterGain) {
    return;
  }
  const target = audioState.muted ? 0 : audioState.volume;
  audioState.masterGain.gain.setTargetAtTime(target, audioState.ctx.currentTime, 0.02);
  if (audioState.musicGain) {
    audioState.musicGain.gain.setTargetAtTime(
      audioState.musicVolume * 0.48,
      audioState.ctx.currentTime,
      0.02,
    );
  }
  if (audioState.sfxGain) {
    audioState.sfxGain.gain.setTargetAtTime(
      audioState.sfxEnabled ? audioState.sfxVolume : 0,
      audioState.ctx.currentTime,
      0.02,
    );
  }
}

function ensureAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  if (!audioState.ctx) {
    audioState.ctx = new AudioCtx();
    audioState.masterGain = audioState.ctx.createGain();
    audioState.musicGain = audioState.ctx.createGain();
    audioState.sfxGain = audioState.ctx.createGain();
    audioState.musicGain.gain.value = audioState.musicVolume * 0.48;
    audioState.sfxGain.gain.value = audioState.sfxEnabled ? audioState.sfxVolume : 0;
    audioState.musicGain.connect(audioState.masterGain);
    audioState.sfxGain.connect(audioState.masterGain);
    audioState.masterGain.connect(audioState.ctx.destination);
    applyAudioGain();
  }
  if (audioState.ctx.state === "suspended") {
    audioState.ctx.resume().catch(() => {});
  }
  return audioState.ctx;
}

function scheduleSynthTone(destination, freq, startTime, duration, type, peakGain, endFreq = null, filterCutoff = null) {
  const ctx = audioState.ctx;
  if (!ctx || !destination) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
  }
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.02, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  if (filterCutoff) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterCutoff, startTime);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }
  gain.connect(destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function playMusicStep() {
  if (!audioState.musicPlaying || isPaused || levelFinished || gameScreen.hidden) {
    return;
  }
  const ctx = ensureAudioContext();
  if (!ctx || !audioState.musicGain) {
    return;
  }
  const now = ctx.currentTime + 0.02;
  const step = audioState.stepIndex % 32;
  const bassRoots = [55, 43.65, 65.41, 49.0]; // A1, F1, C2, G1
  const barIndex = Math.floor(step / 8);
  const root = bassRoots[barIndex];

  // Driving futuristic synth bass pulse
  const bassFreq = step % 2 === 0 ? root : root * 1.5;
  scheduleSynthTone(audioState.musicGain, bassFreq, now, 0.22, "sawtooth", 0.22, null, 340);

  // Cyber arpeggio pluck
  const arpOffsets = [4, 4.8, 6, 7.2, 6, 4.8, 4, 8];
  const arpFreq = root * arpOffsets[step % 8];
  scheduleSynthTone(audioState.musicGain, arpFreq, now, 0.19, "triangle", 0.11, null, 1800);

  // Atmospheric shimmer pad on bar downbeat
  if (step % 8 === 0) {
    scheduleSynthTone(audioState.musicGain, root * 2, now, 1.85, "sine", 0.09, null, null);
    scheduleSynthTone(audioState.musicGain, root * 3, now, 1.85, "sine", 0.06, null, null);
  }

  // Crisp offbeat electronic tick
  if (step % 2 === 1) {
    scheduleSynthTone(audioState.musicGain, 2600, now, 0.035, "triangle", 0.03, 900, 3200);
  }

  audioState.stepIndex = (audioState.stepIndex + 1) % 32;
}

function startBackgroundMusic(resetStep = true) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  stopBackgroundMusic(false);
  if (resetStep) {
    audioState.stepIndex = 0;
  }
  audioState.musicPlaying = true;
  playMusicStep();
  audioState.musicIntervalId = window.setInterval(playMusicStep, 265);
}

function pauseBackgroundMusic() {
  audioState.musicPlaying = false;
  if (audioState.musicIntervalId !== null) {
    window.clearInterval(audioState.musicIntervalId);
    audioState.musicIntervalId = null;
  }
  if (audioState.ctx && audioState.ctx.state === "running") {
    audioState.ctx.suspend().catch(() => {});
  }
}

function resumeBackgroundMusic() {
  if (levelFinished || isPaused || gameScreen.hidden) {
    return;
  }
  const ctx = ensureAudioContext();
  if (!ctx) return;
  startBackgroundMusic(false);
}

function stopBackgroundMusic(resetStep = true) {
  audioState.musicPlaying = false;
  if (audioState.musicIntervalId !== null) {
    window.clearInterval(audioState.musicIntervalId);
    audioState.musicIntervalId = null;
  }
  if (resetStep) {
    audioState.stepIndex = 0;
  }
}

function playSfx(type) {
  if (audioState.muted || audioState.volume <= 0 || !audioState.sfxEnabled || audioState.sfxVolume <= 0) {
    return;
  }
  const ctx = ensureAudioContext();
  if (!ctx || !audioState.sfxGain) {
    return;
  }
  const now = ctx.currentTime + 0.01;
  if (type === "select") {
    scheduleSynthTone(audioState.sfxGain, 540, now, 0.09, "triangle", 0.24, 840, 2400);
  } else if (type === "assign") {
    scheduleSynthTone(audioState.sfxGain, 523.25, now, 0.12, "triangle", 0.26, null, 2800);
    scheduleSynthTone(audioState.sfxGain, 783.99, now + 0.06, 0.16, "sine", 0.24, null, null);
  } else if (type === "warning") {
    audioState.lastWarningAt = ctx.currentTime;
    scheduleSynthTone(audioState.sfxGain, 330, now, 0.13, "sawtooth", 0.26, 210, 950);
    scheduleSynthTone(audioState.sfxGain, 310, now + 0.15, 0.14, "sawtooth", 0.24, 190, 900);
  } else if (type === "complete") {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      scheduleSynthTone(audioState.sfxGain, freq, now + idx * 0.08, 0.28, "triangle", 0.24, null, 3200);
    });
  } else if (type === "fail") {
    const offset = ctx.currentTime - audioState.lastWarningAt < 0.25 ? 0.24 : 0;
    scheduleSynthTone(audioState.sfxGain, 340, now + offset, 0.18, "sawtooth", 0.26, 170, 820);
    scheduleSynthTone(audioState.sfxGain, 170, now + offset + 0.16, 0.26, "sawtooth", 0.24, 85, 600);
  }
}

function updateSoundUi() {
  const percent = Math.round(audioState.volume * 100);
  const musicPercent = Math.round(audioState.musicVolume * 100);
  const sfxPercent = Math.round(audioState.sfxVolume * 100);
  if (volumeSlider) {
    volumeSlider.value = String(percent);
  }
  if (volumeValue) {
    volumeValue.textContent = audioState.muted ? "MUTED" : `${percent}%`;
  }
  if (soundMuteButton) {
    soundMuteButton.textContent = audioState.muted ? "UNMUTE AUDIO" : "MUTE AUDIO";
    soundMuteButton.setAttribute("aria-pressed", String(audioState.muted));
  }
  if (soundSettingsButton) {
    soundSettingsButton.classList.toggle("is-muted", audioState.muted);
  }
  if (soundButtonLabel) {
    soundButtonLabel.textContent = audioState.muted ? "MUTED" : "SOUND";
  }
  if (settingsSoundToggle) {
    settingsSoundToggle.textContent = audioState.muted ? "OFF" : "ON";
    settingsSoundToggle.setAttribute("aria-pressed", String(!audioState.muted));
  }
  if (settingsMusicVolume) {
    settingsMusicVolume.value = String(musicPercent);
  }
  if (settingsMusicValue) {
    settingsMusicValue.textContent = audioState.muted ? "MUTED" : `${musicPercent}%`;
  }
  if (settingsSfxToggle) {
    settingsSfxToggle.textContent = audioState.sfxEnabled ? "ON" : "OFF";
    settingsSfxToggle.setAttribute("aria-pressed", String(audioState.sfxEnabled));
  }
  if (settingsSfxVolume) {
    settingsSfxVolume.value = String(sfxPercent);
  }
  if (settingsSfxValue) {
    settingsSfxValue.textContent = audioState.sfxEnabled ? `${sfxPercent}%` : "OFF";
  }
  if (settingsAnimationsToggle) {
    settingsAnimationsToggle.textContent = audioState.animationsEnabled ? "ON" : "OFF";
    settingsAnimationsToggle.setAttribute("aria-pressed", String(audioState.animationsEnabled));
  }
}

loadAudioSettings();
applyAnimationSetting();
updateSoundUi();

if (settingsSoundToggle) {
  settingsSoundToggle.addEventListener("click", () => {
    audioState.muted = !audioState.muted;
    applyAudioGain();
    updateSoundUi();
    saveAudioSettings();
    liveMessage.textContent = audioState.muted ? "Master sound muted." : "Master sound enabled.";
  });
}
if (settingsMusicVolume) {
  settingsMusicVolume.addEventListener("input", () => {
    const value = Number(settingsMusicVolume.value) / 100;
    audioState.musicVolume = Math.min(1, Math.max(0, value));
    if (audioState.musicVolume > 0 && audioState.muted) {
      audioState.muted = false;
    }
    applyAudioGain();
    updateSoundUi();
    saveAudioSettings();
  });
}
if (settingsSfxToggle) {
  settingsSfxToggle.addEventListener("click", () => {
    audioState.sfxEnabled = !audioState.sfxEnabled;
    applyAudioGain();
    updateSoundUi();
    saveAudioSettings();
    liveMessage.textContent = audioState.sfxEnabled ? "Sound effects enabled." : "Sound effects disabled.";
  });
}
if (settingsSfxVolume) {
  settingsSfxVolume.addEventListener("input", () => {
    const value = Number(settingsSfxVolume.value) / 100;
    audioState.sfxVolume = Math.min(1, Math.max(0, value));
    if (audioState.sfxVolume > 0 && !audioState.sfxEnabled) {
      audioState.sfxEnabled = true;
    }
    applyAudioGain();
    updateSoundUi();
    saveAudioSettings();
  });
}
if (settingsAnimationsToggle) {
  settingsAnimationsToggle.addEventListener("click", () => {
    audioState.animationsEnabled = !audioState.animationsEnabled;
    applyAnimationSetting();
    updateSoundUi();
    saveAudioSettings();
    liveMessage.textContent = audioState.animationsEnabled
      ? "Visual animations enabled."
      : "Visual animations reduced.";
  });
}

if (soundSettingsButton && soundPanel) {
  soundSettingsButton.addEventListener("click", (event) => {
    event.stopPropagation();
    const nextOpen = soundPanel.hidden;
    soundPanel.hidden = !nextOpen;
    soundSettingsButton.setAttribute("aria-expanded", String(nextOpen));
    if (nextOpen && volumeSlider) {
      volumeSlider.focus();
    }
  });
}
if (soundCloseButton && soundPanel && soundSettingsButton) {
  soundCloseButton.addEventListener("click", () => {
    soundPanel.hidden = true;
    soundSettingsButton.setAttribute("aria-expanded", "false");
    soundSettingsButton.focus();
  });
}
if (volumeSlider) {
  volumeSlider.addEventListener("input", () => {
    const value = Number(volumeSlider.value) / 100;
    audioState.volume = Math.min(1, Math.max(0, value));
    if (audioState.volume > 0 && audioState.muted) {
      audioState.muted = false;
    }
    applyAudioGain();
    updateSoundUi();
    saveAudioSettings();
  });
}
if (soundMuteButton) {
  soundMuteButton.addEventListener("click", () => {
    audioState.muted = !audioState.muted;
    applyAudioGain();
    updateSoundUi();
    saveAudioSettings();
  });
}
document.addEventListener("click", (event) => {
  if (
    soundPanel &&
    !soundPanel.hidden &&
    soundSettingsButton &&
    !soundPanel.contains(event.target) &&
    !soundSettingsButton.contains(event.target)
  ) {
    soundPanel.hidden = true;
    soundSettingsButton.setAttribute("aria-expanded", "false");
  }
});

function getTimeLimitForLevel(level) {
  if (level === 4) return levelFourTimeLimit;
  if (level === 5) return levelFiveTimeLimit;
  return 0;
}

function syncUnlockedFlags(unlockedLevel) {
  levelTwoUnlocked = unlockedLevel >= 2;
  levelThreeUnlocked = unlockedLevel >= 3;
  levelFourUnlocked = unlockedLevel >= 4;
  levelFiveUnlocked = unlockedLevel >= 5;
}

function getUnlockedLevelCount() {
  if (levelFiveUnlocked) return 5;
  if (levelFourUnlocked) return 4;
  if (levelThreeUnlocked) return 3;
  if (levelTwoUnlocked) return 2;
  return 1;
}

function loadProgress() {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) {
      syncUnlockedFlags(1);
      return;
    }
    const parsed = JSON.parse(raw);
    const unlocked = Math.min(5, Math.max(1, Number(parsed?.unlockedLevel) || 1));
    syncUnlockedFlags(unlocked);
    for (let lvl = 1; lvl <= 5; lvl += 1) {
      const stars = Number(parsed?.stars?.[lvl]);
      const best = Number(parsed?.bestScores?.[lvl]);
      levelStars[lvl] = Number.isFinite(stars) ? Math.min(3, Math.max(0, Math.floor(stars))) : 0;
      levelBestScores[lvl] = Number.isFinite(best) && best > 0 ? Math.floor(best) : 0;
    }
  } catch {
    syncUnlockedFlags(1);
  }
}

function saveProgress() {
  try {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        unlockedLevel: getUnlockedLevelCount(),
        stars: levelStars,
        bestScores: levelBestScores,
      }),
    );
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function resetSavedProgress() {
  for (let lvl = 1; lvl <= 5; lvl += 1) {
    levelStars[lvl] = 0;
    levelBestScores[lvl] = 0;
  }
  syncUnlockedFlags(1);
  try {
    window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions.
  }
  updateLevelSelectLock();
  liveMessage.textContent = "Saved level progress cleared. Level 1 is unlocked.";
}

loadProgress();
const levelOneStages = [
  {
    name: "STAGE 1 / SOURCE ROUTING",
    instruction: "Select each packet and send it to the marked server.",
    workloadIndices: [0, 1],
  },
  {
    name: "STAGE 2 / BALANCED DELIVERY",
    instruction: "Route the remaining packets to their marked destinations.",
    workloadIndices: [2, 3, 4],
  },
];
const levelTwoStages = [
  {
    name: "STAGE 1 / ADVANCED INTAKE",
    instruction:
      "Distribute the first three high-volume packets across the three servers without exceeding 100% capacity.",
    workloadIndices: [0, 1, 2],
  },
  {
    name: "STAGE 2 / CAPACITY LOCK",
    instruction:
      "Distribute the final two packets into servers with enough remaining capacity.",
    workloadIndices: [3, 4],
  },
];
const levelThreeStages = [
  {
    name: "WAVE 1 / SHIFTING INTAKE",
    instruction:
      "Dynamic packets switch arrival arcs each cycle. Distribute both across servers without exceeding 100%.",
    workloadIndices: [0, 1],
  },
  {
    name: "WAVE 2 / REVERSE SURGE",
    instruction:
      "Arrival patterns have reversed and accelerated. Watch remaining headroom before routing.",
    workloadIndices: [2, 3],
  },
  {
    name: "WAVE 3 / RAPID BURST",
    instruction:
      "Final burst incoming. Balance the last two workloads across the cluster without overload.",
    workloadIndices: [4, 5],
  },
];
const levelFourStages = [
  {
    name: "PHASE 1 / COUNTDOWN INTAKE",
    instruction:
      "Fast packets incoming! Distribute the first three workloads before the countdown runs low.",
    workloadIndices: [0, 1, 2],
  },
  {
    name: "PHASE 2 / FINAL SPRINT",
    instruction:
      "Route the final three packets before 00:00. Watch high-capacity warnings and balance load for bonus points.",
    workloadIndices: [3, 4, 5],
  },
];
const levelFiveStages = [
  {
    name: "WAVE 1 / SHIFTING BURST",
    instruction:
      "Rapid workloads shift arrival paths while the 00:50 clock ticks down. Distribute both safely.",
    workloadIndices: [0, 1],
  },
  {
    name: "WAVE 2 / CROSS-SURGE",
    instruction:
      "Mid-surge arrival patterns reversed. Guard server headroom and watch high-load warnings.",
    workloadIndices: [2, 3],
  },
  {
    name: "WAVE 3 / FINAL OVERDRIVE",
    instruction:
      "Final three payloads incoming! Balance all three across the cluster before time expires.",
    workloadIndices: [4, 5, 6],
  },
];
const serverStructures = [
  { id: "01", name: "EDGE", load: 38, capacity: 100, accent: "#54dfff", overloaded: false, warningUntil: 0 },
  { id: "02", name: "CORE", load: 62, capacity: 100, accent: "#7f91ff", overloaded: false, warningUntil: 0 },
  { id: "03", name: "BACKUP", load: 24, capacity: 100, accent: "#b16cff", overloaded: false, warningUntil: 0 },
];
const workloads = [
  { value: "128 KB", units: 8, accent: "#66eaff", shape: "hex", size: 16, destination: 0, targetServer: 0, phase: 0, assigned: false, assignmentStart: 0 },
  { value: "4.8 MB", units: 14, accent: "#7f91ff", shape: "box", size: 20, destination: 2, targetServer: 2, phase: 1.4, assigned: false, assignmentStart: 0 },
  { value: "256 KB", units: 10, accent: "#b16cff", shape: "diamond", size: 13, destination: 2, targetServer: 2, phase: 2.8, assigned: false, assignmentStart: 0 },
  { value: "12 MB", units: 18, accent: "#57e6bf", shape: "ring", size: 15, destination: 0, targetServer: 0, phase: 4.1, assigned: false, assignmentStart: 0 },
  { value: "640 KB", units: 12, accent: "#ff91d7", shape: "stack", size: 17, destination: 2, targetServer: 2, phase: 5.4, assigned: false, assignmentStart: 0 },
];
const workloadVisualTemplates = workloads.map(
  ({ accent, shape, size, phase }) => ({ accent, shape, size, phase }),
);
const levelOneStartingLoads = [38, 62, 24];
const levelOneWorkloadConfig = workloads.map(({ value, units, targetServer }) => ({
  value,
  units,
  targetServer,
}));
const levelTwoStartingLoads = [57, 48, 54];
const levelTwoWorkloadConfig = [
  { value: "1.2 MB", units: 32, targetServer: 0 },
  { value: "640 KB", units: 25, targetServer: 1 },
  { value: "8.5 MB", units: 24, targetServer: 2 },
  { value: "2.4 MB", units: 20, targetServer: 1 },
  { value: "16 MB", units: 18, targetServer: 2 },
];
const levelThreeStartingLoads = [44, 56, 48];
const levelThreeWorkloadConfig = [
  { value: "3.6 MB", units: 28, targetServer: 0, accent: "#66eaff", shape: "hex", size: 17, phase: 0, speed: 0.000105, sweep: 1 },
  { value: "920 KB", units: 22, targetServer: 2, accent: "#7f91ff", shape: "box", size: 19, phase: 1.3, speed: 0.000118, sweep: 1 },
  { value: "14 MB", units: 24, targetServer: 1, accent: "#b16cff", shape: "diamond", size: 15, phase: 2.5, speed: 0.000132, sweep: -1 },
  { value: "1.8 MB", units: 19, targetServer: 0, accent: "#57e6bf", shape: "ring", size: 16, phase: 3.8, speed: 0.000142, sweep: -1 },
  { value: "24 MB", units: 21, targetServer: 2, accent: "#ff91d7", shape: "stack", size: 17, phase: 4.9, speed: 0.000155, sweep: 2 },
  { value: "4.2 MB", units: 17, targetServer: 1, accent: "#ffd166", shape: "hex", size: 15, phase: 5.7, speed: 0.000168, sweep: -2 },
];
const levelFourStartingLoads = [36, 49, 41];
const levelFourWorkloadConfig = [
  { value: "5.4 MB", units: 31, targetServer: 0, accent: "#66eaff", shape: "hex", size: 17, phase: 0, speed: 0.000185, sweep: 1 },
  { value: "1.5 MB", units: 26, targetServer: 2, accent: "#7f91ff", shape: "box", size: 19, phase: 1.1, speed: 0.000198, sweep: 1 },
  { value: "780 KB", units: 22, targetServer: 1, accent: "#b16cff", shape: "diamond", size: 15, phase: 2.2, speed: 0.000210, sweep: 1 },
  { value: "18 MB", units: 27, targetServer: 0, accent: "#57e6bf", shape: "ring", size: 16, phase: 3.3, speed: 0.000205, sweep: 1 },
  { value: "3.1 MB", units: 24, targetServer: 1, accent: "#ff91d7", shape: "stack", size: 17, phase: 4.4, speed: 0.000218, sweep: 1 },
  { value: "960 KB", units: 19, targetServer: 2, accent: "#ffd166", shape: "hex", size: 15, phase: 5.5, speed: 0.000225, sweep: 1 },
];
const levelFiveStartingLoads = [34, 42, 38];
const levelFiveWorkloadConfig = [
  { value: "4.5 MB", units: 29, targetServer: 0, accent: "#66eaff", shape: "hex", size: 17, phase: 0, speed: 0.00017, sweep: 1 },
  { value: "860 KB", units: 23, targetServer: 2, accent: "#7f91ff", shape: "box", size: 19, phase: 1.0, speed: 0.000182, sweep: 1 },
  { value: "16 MB", units: 25, targetServer: 1, accent: "#b16cff", shape: "diamond", size: 15, phase: 2.0, speed: 0.000192, sweep: -1 },
  { value: "2.2 MB", units: 21, targetServer: 0, accent: "#57e6bf", shape: "ring", size: 16, phase: 3.1, speed: 0.000202, sweep: -1 },
  { value: "32 MB", units: 24, targetServer: 2, accent: "#ff91d7", shape: "stack", size: 17, phase: 4.1, speed: 0.00021, sweep: 2 },
  { value: "6.8 MB", units: 19, targetServer: 1, accent: "#ffd166", shape: "hex", size: 15, phase: 5.0, speed: 0.000218, sweep: -2 },
  { value: "1.1 MB", units: 16, targetServer: 0, accent: "#66eaff", shape: "diamond", size: 14, phase: 5.8, speed: 0.000225, sweep: 1 },
];
let currentStages = levelOneStages;
let serverHitAreas = [];
let workloadHitAreas = [];
let serverCollisionAreas = [];
const effectBursts = [];
const floatingFeedbacks = [];
let rejectShakeServer = -1;
let rejectShakeUntil = 0;

function spawnEffectBurst(x, y, color, kind = "assign") {
  if (!isAnimationsEnabled()) {
    return;
  }
  const now = getGameTime();
  const count = kind === "celebrate" ? 12 : kind === "select" ? 6 : 8;
  effectBursts.push({
    type: "ring",
    x,
    y,
    color,
    start: now,
    duration: kind === "celebrate" ? 900 : 520,
    maxRadius: kind === "celebrate" ? 72 : kind === "select" ? 36 : 48,
  });
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.18;
    const speed = (kind === "celebrate" ? 42 : 28) + (i % 3) * 12;
    effectBursts.push({
      type: "spark",
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      size: kind === "celebrate" ? 3 : 2.2,
      start: now,
      duration: kind === "celebrate" ? 850 : 540,
    });
  }
  while (effectBursts.length > 48) {
    effectBursts.shift();
  }
}

function spawnFloatingFeedback(x, y, text, color) {
  const now = getGameTime();
  floatingFeedbacks.push({
    x,
    y,
    text,
    color,
    start: now,
    duration: 900,
  });
  while (floatingFeedbacks.length > 8) {
    floatingFeedbacks.shift();
  }
}

function spawnCelebrationBursts() {
  if (!isAnimationsEnabled()) {
    return;
  }
  const bounds = gameCanvas.getBoundingClientRect();
  if (bounds.width === 0 || bounds.height === 0) {
    return;
  }
  const colors = ["#66eaff", "#57e6bf", "#b16cff", "#ffd166"];
  [0.24, 0.5, 0.76].forEach((rx, idx) => {
    spawnEffectBurst(bounds.width * rx, bounds.height * 0.36, colors[idx % colors.length], "celebrate");
  });
}

function getGameTime(rawTime = performance.now()) {
  if (isPaused) {
    return Math.max(0, pausedAt - totalPausedMs);
  }
  return Math.max(0, rawTime - totalPausedMs);
}

function drawPlayfield(rawTime = performance.now()) {
  const time = getGameTime(rawTime);
  const bounds = gameCanvas.getBoundingClientRect();
  if (!canvasContext || bounds.width === 0 || bounds.height === 0) {
    return;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const width = bounds.width;
  const height = bounds.height;
  const bitmapWidth = Math.round(width * pixelRatio);
  const bitmapHeight = Math.round(height * pixelRatio);
  if (gameCanvas.width !== bitmapWidth || gameCanvas.height !== bitmapHeight) {
    gameCanvas.width = bitmapWidth;
    gameCanvas.height = bitmapHeight;
  }
  canvasContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const background = canvasContext.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#081426");
  background.addColorStop(0.52, "#0b1630");
  background.addColorStop(1, "#11112b");
  canvasContext.fillStyle = background;
  canvasContext.fillRect(0, 0, width, height);

  const glow = canvasContext.createRadialGradient(
    width * 0.5,
    height * 0.43,
    0,
    width * 0.5,
    height * 0.43,
    Math.max(width, height) * 0.58,
  );
  glow.addColorStop(0, "rgba(37, 91, 166, 0.2)");
  glow.addColorStop(1, "rgba(7, 13, 30, 0)");
  canvasContext.fillStyle = glow;
  canvasContext.fillRect(0, 0, width, height);

  const horizon = height * 0.72;
  canvasContext.fillStyle = "rgba(5, 11, 25, 0.24)";
  canvasContext.fillRect(0, 0, width, horizon);
  canvasContext.strokeStyle = "rgba(112, 160, 224, 0.11)";
  canvasContext.lineWidth = 1;
  for (let x = 0.5; x < width; x += 36) {
    canvasContext.beginPath();
    canvasContext.moveTo(x, 0);
    canvasContext.lineTo(x, horizon);
    canvasContext.stroke();
  }
  for (let y = 0.5; y < height; y += 36) {
    if (y > horizon) {
      continue;
    }
    canvasContext.beginPath();
    canvasContext.moveTo(0, y);
    canvasContext.lineTo(width, y);
    canvasContext.stroke();
  }

  canvasContext.strokeStyle = "rgba(114, 157, 221, 0.12)";
  for (let x = width * 0.12; x < width; x += width * 0.19) {
    canvasContext.beginPath();
    canvasContext.moveTo(x, 0);
    canvasContext.lineTo(x, horizon);
    canvasContext.stroke();
  }
  canvasContext.beginPath();
  canvasContext.moveTo(0, height * 0.13);
  canvasContext.lineTo(width, height * 0.13);
  canvasContext.moveTo(0, height * 0.22);
  canvasContext.lineTo(width, height * 0.22);
  canvasContext.stroke();

  const floor = canvasContext.createLinearGradient(0, horizon, 0, height);
  floor.addColorStop(0, "rgba(15, 37, 70, 0.46)");
  floor.addColorStop(1, "rgba(5, 10, 25, 0.9)");
  canvasContext.fillStyle = floor;
  canvasContext.beginPath();
  canvasContext.moveTo(0, horizon);
  canvasContext.lineTo(width, horizon);
  canvasContext.lineTo(width, height);
  canvasContext.lineTo(0, height);
  canvasContext.closePath();
  canvasContext.fill();

  canvasContext.strokeStyle = "rgba(86, 145, 214, 0.16)";
  for (let index = -6; index <= 6; index += 1) {
    canvasContext.beginPath();
    canvasContext.moveTo(width * 0.5 + index * 2, horizon);
    canvasContext.lineTo((width * (index + 6)) / 12, height);
    canvasContext.stroke();
  }
  for (let index = 1; index <= 5; index += 1) {
    const progress = index / 5;
    const y = horizon + (height - horizon) * progress * progress;
    canvasContext.beginPath();
    canvasContext.moveTo(0, y);
    canvasContext.lineTo(width, y);
    canvasContext.stroke();
  }

  function drawPlatform(centerX, top, platformWidth, accent) {
    const depth = Math.max(5, height * 0.025);
    const halfWidth = platformWidth / 2;
    canvasContext.fillStyle = "rgba(10, 21, 43, 0.92)";
    canvasContext.strokeStyle = accent;
    canvasContext.lineWidth = 1;
    canvasContext.beginPath();
    canvasContext.moveTo(centerX - halfWidth, top);
    canvasContext.lineTo(centerX + halfWidth, top);
    canvasContext.lineTo(centerX + halfWidth + depth, top + depth);
    canvasContext.lineTo(centerX - halfWidth + depth, top + depth);
    canvasContext.closePath();
    canvasContext.fill();
    canvasContext.stroke();
    canvasContext.strokeStyle = "rgba(113, 162, 225, 0.2)";
    canvasContext.beginPath();
    canvasContext.moveTo(centerX - halfWidth + depth, top + depth);
    canvasContext.lineTo(centerX + halfWidth + depth, top + depth);
    canvasContext.stroke();
  }

  function drawRack(centerX, top, rackWidth, rackHeight, accent, phase) {
    const left = centerX - rackWidth / 2;
    const baseY = top + rackHeight;
    const casing = canvasContext.createLinearGradient(left, top, left + rackWidth, baseY);
    casing.addColorStop(0, "rgba(17, 35, 62, 0.98)");
    casing.addColorStop(0.5, "rgba(9, 20, 39, 0.98)");
    casing.addColorStop(1, "rgba(20, 22, 48, 0.98)");
    canvasContext.fillStyle = casing;
    canvasContext.strokeStyle = "rgba(111, 157, 218, 0.48)";
    canvasContext.lineWidth = 1;
    canvasContext.fillRect(left, top, rackWidth, rackHeight);
    canvasContext.strokeRect(left + 0.5, top + 0.5, rackWidth - 1, rackHeight - 1);

    canvasContext.fillStyle = accent;
    canvasContext.shadowColor = accent;
    canvasContext.shadowBlur = 9;
    canvasContext.fillRect(left + 3, top + 3, rackWidth - 6, 2);
    canvasContext.shadowBlur = 0;

    const inset = Math.max(4, rackWidth * 0.12);
    const slotGap = Math.max(3, rackHeight * 0.035);
    const slotHeight = (rackHeight * 0.78 - slotGap * 2) / 3;
    for (let slot = 0; slot < 3; slot += 1) {
      const slotTop = top + rackHeight * 0.12 + slot * (slotHeight + slotGap);
      canvasContext.fillStyle = "rgba(3, 10, 24, 0.82)";
      canvasContext.fillRect(left + inset, slotTop, rackWidth - inset * 2, slotHeight);
      canvasContext.strokeStyle = "rgba(116, 156, 210, 0.24)";
      canvasContext.strokeRect(left + inset + 0.5, slotTop + 0.5, rackWidth - inset * 2 - 1, slotHeight - 1);

      canvasContext.fillStyle = "rgba(100, 146, 207, 0.32)";
      const ventY = slotTop + slotHeight * 0.35;
      for (let vent = 0; vent < 3; vent += 1) {
        canvasContext.fillRect(left + inset + 4 + vent * 4, ventY, 2, Math.max(2, slotHeight * 0.3));
      }

      const led = 0.5 + Math.sin(time * 0.002 + phase + slot) * 0.22;
      canvasContext.fillStyle = `rgba(99, 231, 255, ${led})`;
      canvasContext.shadowColor = accent;
      canvasContext.shadowBlur = 5;
      canvasContext.beginPath();
      canvasContext.arc(left + rackWidth - inset - 5, slotTop + slotHeight / 2, 1.5, 0, Math.PI * 2);
      canvasContext.fill();
      canvasContext.shadowBlur = 0;
    }
    drawPlatform(centerX, baseY + 2, rackWidth * 1.32, accent);
  }

  function drawLink(startX, startY, endX, endY, bendY, phase, accent, emphasized = false) {
    const controlX = (startX + endX) / 2;
    function trace() {
      canvasContext.beginPath();
      canvasContext.moveTo(startX, startY);
      canvasContext.quadraticCurveTo(controlX, bendY, endX, endY);
    }

    trace();
    canvasContext.strokeStyle = accent;
    canvasContext.lineWidth = emphasized ? 2.6 : 2;
    canvasContext.shadowColor = accent;
    canvasContext.shadowBlur = emphasized ? 16 : 11;
    canvasContext.stroke();
    canvasContext.shadowBlur = 0;

    trace();
    canvasContext.strokeStyle = emphasized ? "rgba(210, 245, 255, 0.92)" : "rgba(167, 229, 255, 0.78)";
    canvasContext.lineWidth = 1;
    canvasContext.setLineDash([3, 13]);
    canvasContext.lineDashOffset = -(time * 0.022 + phase);
    canvasContext.stroke();
    canvasContext.setLineDash([]);

    const orbT = (time * 0.00042 + phase * 0.09) % 1;
    const inv = 1 - orbT;
    const orbX = inv * inv * startX + 2 * inv * orbT * controlX + orbT * orbT * endX;
    const orbY = inv * inv * startY + 2 * inv * orbT * bendY + orbT * orbT * endY;
    canvasContext.fillStyle = "#e6faff";
    canvasContext.shadowColor = accent;
    canvasContext.shadowBlur = 10;
    canvasContext.beginPath();
    canvasContext.arc(orbX, orbY, emphasized ? 2.6 : 1.9, 0, Math.PI * 2);
    canvasContext.fill();
    canvasContext.shadowBlur = 0;
  }

  function drawWorkloadPackets(time, hubX, hubY, radius, serverPositions, serverTop, serverHeight, isCompactCanvas) {
    canvasContext.save();
    canvasContext.textAlign = "center";
    canvasContext.fillStyle = "#8192b2";
    canvasContext.font = '500 8px "DM Mono", monospace';
    canvasContext.fillText("INCOMING DATA", hubX, Math.max(9, hubY - radius - 20));

    const targetY = serverTop - (isCompactCanvas ? 20 : 28);
    workloadHitAreas = [];

    const isVisibleInWave = (index) => {
      if (currentLevel !== 3 && currentLevel !== 4 && currentLevel !== 5) {
        return true;
      }
      const workloadStage = currentStages.findIndex((stage) =>
        stage.workloadIndices.includes(index),
      );
      return workloadStage <= currentStageIndex;
    };

    const getDynamicRawCycle = (workload, index) => {
      const elapsed = Math.max(0, time - (workload.spawnTime || 0));
      return elapsed * (workload.speed || 0.00011) + 0.24 + (index % 2) * 0.24;
    };

    if (currentLevel === 3 || currentLevel === 5) {
      workloads.forEach((workload, index) => {
        if (!isVisibleInWave(index) || workload.assigned || selectedWorkload === index) {
          return;
        }
        const cycleIndex = Math.floor(getDynamicRawCycle(workload, index));
        const sweep = workload.sweep || 1;
        workload.destination = ((workload.targetServer + cycleIndex * sweep) % 3 + 3) % 3;
      });
    }

    workloads.forEach((workload, index) => {
      if (!isVisibleInWave(index)) {
        return;
      }
      const destinationX = serverPositions[workload.destination];
      const controlX = hubX + (destinationX - hubX) * 0.5;
      const controlY = isCompactCanvas
        ? hubY + (targetY - hubY) * 0.16
        : hubY + (targetY - hubY) * 0.28;

      canvasContext.save();
      canvasContext.beginPath();
      canvasContext.moveTo(hubX, hubY);
      canvasContext.quadraticCurveTo(controlX, controlY, destinationX, targetY);
      canvasContext.strokeStyle = `${workload.accent}55`;
      canvasContext.lineWidth = isCompactCanvas ? 1 : 1.4;
      canvasContext.setLineDash([3, 8]);
      canvasContext.lineDashOffset = -(time * 0.026 + index * 9);
      canvasContext.shadowColor = workload.accent;
      canvasContext.shadowBlur = 5;
      canvasContext.stroke();
      canvasContext.restore();
      canvasContext.setLineDash([]);
    });

    workloads.forEach((workload, index) => {
      if (!isVisibleInWave(index)) {
        return;
      }
      const pulse = 0.5 + Math.sin(time * 0.0022 + workload.phase) * 0.5;
      const destinationX = serverPositions[workload.destination];
      const controlX = hubX + (destinationX - hubX) * 0.5;
      const controlY = isCompactCanvas
        ? hubY + (targetY - hubY) * 0.16
        : hubY + (targetY - hubY) * 0.28;
      let packetX;
      let packetY;
      let packetAlpha;

      if (workload.assigned) {
        const elapsed = Math.max(0, time - workload.assignmentStart);
        const travel = Math.min(elapsed / 900, 1);
        const eased = travel * travel * (3 - 2 * travel);
        const inverse = 1 - eased;
        packetX =
          inverse * inverse * hubX +
          2 * inverse * eased * controlX +
          eased * eased * destinationX;
        packetY =
          inverse * inverse * hubY +
          2 * inverse * eased * controlY +
          eased * eased * targetY;
        packetAlpha = elapsed < 1500 ? 1 : Math.max(0, 1 - (elapsed - 1500) / 500);
      } else {
        const cycle = currentLevel === 3 || currentLevel === 5
          ? getDynamicRawCycle(workload, index) % 1
          : currentLevel === 4
            ? (Math.max(0, time - (workload.spawnTime || 0)) * (workload.speed || 0.0002) + 0.18 + (index % 3) * 0.22) % 1
            : (time * 0.00008 + index * 0.19 + workload.phase * 0.012) % 1;
        const travel = Math.min(cycle / 0.76, 1);
        const eased = travel * travel * (3 - 2 * travel);
        const inverse = 1 - eased;
        packetX =
          inverse * inverse * hubX +
          2 * inverse * eased * controlX +
          eased * eased * destinationX;
        packetY =
          inverse * inverse * hubY +
          2 * inverse * eased * controlY +
          eased * eased * targetY;
        const arrivalFade = cycle > 0.76 ? Math.max(0, 1 - (cycle - 0.76) / 0.24) : 1;
        const launchFade = cycle < 0.08 ? cycle / 0.08 : 1;
        packetAlpha = arrivalFade * launchFade;
      }

      if (packetAlpha > 0.15) {
        for (let echo = 1; echo <= 2; echo += 1) {
          const echoT = Math.max(0, (workload.assigned
            ? Math.min(Math.max(0, time - workload.assignmentStart) / 900, 1)
            : Math.min(((currentLevel === 3 || currentLevel === 5
              ? getDynamicRawCycle(workload, index) % 1
              : currentLevel === 4
                ? (Math.max(0, time - (workload.spawnTime || 0)) * (workload.speed || 0.0002) + 0.18 + (index % 3) * 0.22) % 1
                : (time * 0.00008 + index * 0.19 + workload.phase * 0.012) % 1) / 0.76), 1)) - echo * 0.06);
          const eSmooth = echoT * echoT * (3 - 2 * echoT);
          const eInv = 1 - eSmooth;
          const echoX = eInv * eInv * hubX + 2 * eInv * eSmooth * controlX + eSmooth * eSmooth * destinationX;
          const echoY = eInv * eInv * hubY + 2 * eInv * eSmooth * controlY + eSmooth * eSmooth * targetY;
          canvasContext.save();
          canvasContext.globalAlpha = packetAlpha * (0.28 - echo * 0.09);
          canvasContext.fillStyle = workload.accent;
          canvasContext.beginPath();
          canvasContext.arc(echoX, echoY, Math.max(1.5, 4.2 - echo), 0, Math.PI * 2);
          canvasContext.fill();
          canvasContext.restore();
        }
      }
      const packetSize = radius < 40
        ? workload.size * 0.68 + pulse * 0.8
        : workload.size + pulse * 1.5;
      const hitSize = currentLevel >= 4
        ? (isCompactCanvas ? 22 : Math.max(25, packetSize + 12))
        : (isCompactCanvas ? 18 : Math.max(22, packetSize + 10));
      workloadHitAreas[index] = {
        left: packetX - hitSize,
        right: packetX + hitSize,
        top: packetY - hitSize,
        bottom: packetY + hitSize,
        visible: packetAlpha > 0.12,
      };

      if (workload.assigned) {
        const elapsed = time - workload.assignmentStart;
        if (elapsed >= 900 && elapsed <= 1050) {
          const packetBounds = {
            left: packetX - packetSize,
            right: packetX + packetSize,
            top: packetY - packetSize,
            bottom: packetY + packetSize,
          };
          const collidedServer = serverCollisionAreas.findIndex((area) =>
            rectanglesCollide(packetBounds, area),
          );
          if (collidedServer !== -1) {
            collisionFlashIndex = collidedServer;
            collisionFlashUntil = time + 900;
          }
        }
      }

      canvasContext.save();
      canvasContext.globalAlpha = packetAlpha;
      canvasContext.shadowColor = workload.accent;
      canvasContext.shadowBlur = 9 + pulse * 10;
      canvasContext.fillStyle = workload.accent;
      canvasContext.strokeStyle = workload.accent;
      canvasContext.lineWidth = 1.2;

      if (workload.shape === "hex") {
        canvasContext.beginPath();
        for (let side = 0; side < 6; side += 1) {
          const hexAngle = (Math.PI / 3) * side - Math.PI / 6;
          const x = packetX + Math.cos(hexAngle) * packetSize;
          const y = packetY + Math.sin(hexAngle) * packetSize;
          if (side === 0) canvasContext.moveTo(x, y);
          else canvasContext.lineTo(x, y);
        }
        canvasContext.closePath();
        canvasContext.fill();
      } else if (workload.shape === "diamond") {
        canvasContext.beginPath();
        canvasContext.moveTo(packetX, packetY - packetSize);
        canvasContext.lineTo(packetX + packetSize * 0.82, packetY);
        canvasContext.lineTo(packetX, packetY + packetSize);
        canvasContext.lineTo(packetX - packetSize * 0.82, packetY);
        canvasContext.closePath();
        canvasContext.fill();
      } else if (workload.shape === "ring") {
        canvasContext.beginPath();
        canvasContext.arc(packetX, packetY, packetSize, 0, Math.PI * 2);
        canvasContext.stroke();
        canvasContext.beginPath();
        canvasContext.arc(packetX, packetY, packetSize * 0.42, 0, Math.PI * 2);
        canvasContext.fill();
      } else if (workload.shape === "stack") {
        for (let layer = 0; layer < 3; layer += 1) {
          canvasContext.globalAlpha = 0.5 + layer * 0.18;
          canvasContext.fillRect(
            packetX - packetSize * 0.82,
            packetY - packetSize + layer * packetSize * 0.55,
            packetSize * 1.64,
            packetSize * 0.32,
          );
        }
        canvasContext.globalAlpha = 1;
      } else {
        canvasContext.beginPath();
        canvasContext.roundRect(
          packetX - packetSize,
          packetY - packetSize * 0.72,
          packetSize * 2,
          packetSize * 1.44,
          3,
        );
        canvasContext.fill();
        canvasContext.shadowBlur = 0;
        canvasContext.fillStyle = "rgba(7, 18, 40, 0.82)";
        canvasContext.fillRect(packetX - packetSize * 0.62, packetY - 1, packetSize * 1.24, 2);
      }

      if (selectedWorkload === index || hoveredWorkload === index) {
        const highlightPulse = 0.5 + Math.sin(time * 0.006 + index) * 0.5;
        const ringRadius = packetSize + 8 + highlightPulse * 3;
        canvasContext.shadowBlur = 0;
        canvasContext.strokeStyle = selectedWorkload === index
          ? "#ffffff"
          : workload.accent;
        canvasContext.lineWidth = selectedWorkload === index ? 2 : 1.5;
        canvasContext.globalAlpha = selectedWorkload === index ? 1 : 0.55 + highlightPulse * 0.35;
        canvasContext.beginPath();
        canvasContext.arc(packetX, packetY, ringRadius, 0, Math.PI * 2);
        canvasContext.stroke();
        if (selectedWorkload === index) {
          canvasContext.save();
          canvasContext.translate(packetX, packetY);
          canvasContext.rotate(time * 0.0022);
          canvasContext.strokeStyle = workload.accent;
          canvasContext.lineWidth = 1.4;
          canvasContext.setLineDash([5, 6]);
          canvasContext.beginPath();
          canvasContext.arc(0, 0, ringRadius + 5, 0, Math.PI * 2);
          canvasContext.stroke();
          canvasContext.setLineDash([]);
          canvasContext.restore();
        }
        canvasContext.globalAlpha = packetAlpha;
      }

      const badgeLabel = currentLevel >= 2
        ? `${workload.value} +${workload.units}%`
        : workload.value;
      const badgeWidth = currentLevel >= 2 ? 64 : 48;
      canvasContext.shadowBlur = 0;
      canvasContext.fillStyle = "rgba(8, 17, 36, 0.9)";
      canvasContext.beginPath();
      canvasContext.roundRect(packetX - badgeWidth / 2, packetY + packetSize + 7, badgeWidth, 13, 3);
      canvasContext.fill();
      canvasContext.strokeStyle = `${workload.accent}99`;
      canvasContext.stroke();
      canvasContext.fillStyle = "#dbe9ff";
      canvasContext.font = '700 7px "DM Mono", monospace';
      canvasContext.fillText(badgeLabel, packetX, packetY + packetSize + 16);
      canvasContext.restore();

      canvasContext.fillStyle = workload.accent;
      canvasContext.globalAlpha = 0.55 + pulse * 0.35;
      canvasContext.beginPath();
      canvasContext.arc(packetX, packetY, 1.2, 0, Math.PI * 2);
      canvasContext.fill();
      canvasContext.globalAlpha = 1;
    });

    canvasContext.restore();
  }

  const isCompactCanvas = width < 620;
  const hubX = width * 0.5;
  const hubY = isCompactCanvas ? height * 0.29 : height * 0.43;
  const serverPositions = isCompactCanvas
    ? [width * 0.18, width * 0.5, width * 0.82]
    : [width * 0.24, width * 0.5, width * 0.76];
  const serverWidth = isCompactCanvas
    ? Math.max(54, Math.min(width * 0.16, 64))
    : Math.max(42, Math.min(width * 0.13, 78));
  const serverHeight = isCompactCanvas ? height * 0.28 : height * 0.38;
  const serverTop = isCompactCanvas ? height * 0.52 : height * 0.26;
  serverHitAreas = [];
  serverCollisionAreas = [];

  serverStructures.forEach((server, index) => {
    const serverX = serverPositions[index];
    const isActive = selectedServer === index;
    const isHovered = hoveredServer === index;
    drawLink(
      hubX,
      hubY + height * (isCompactCanvas ? 0.03 : 0.05),
      serverX,
      serverTop + serverHeight * 0.82,
      height * (isCompactCanvas ? 0.38 : 0.63),
      index * 7,
      server.accent,
      isActive || isHovered || selectedWorkload >= 0,
    );
  });

  serverStructures.forEach((server, index) => {
    const shakeActive = rejectShakeServer === index && rejectShakeUntil > time;
    const shakeOffset = shakeActive
      ? Math.sin((rejectShakeUntil - time) * 0.06) * 4
      : 0;
    const serverX = serverPositions[index] + shakeOffset;
    const left = serverX - serverWidth / 2;
    const right = serverX + serverWidth / 2;
    const isActive = selectedServer === index;
    const isHovered = hoveredServer === index;
    serverHitAreas[index] = {
      left: left - 8,
      right: right + 8,
      top: serverTop - 12,
      bottom: serverTop + serverHeight + 44,
    };
    serverCollisionAreas[index] = {
      left: left - 14,
      right: right + 14,
      top: serverTop - 10,
      bottom: serverTop + serverHeight + 12,
    };

    const isCritical =
      server.overloaded ||
      server.load >= 100 ||
      server.warningUntil > time ||
      (collisionFlashIndex === index && collisionFlashUntil > time);
    const isHighLoad = !isCritical && server.load >= 85;
    const warningPulse = 0.5 + Math.sin(time * 0.008 + index) * 0.5;

    canvasContext.save();
    canvasContext.shadowColor = isCritical
      ? "#ff5f78"
      : isHighLoad
        ? "#ffd166"
        : isActive || isHovered
          ? server.accent
          : "rgba(0, 0, 0, 0)";
    canvasContext.shadowBlur = isCritical
      ? 14 + warningPulse * 10
      : isHighLoad
        ? 10 + warningPulse * 12
        : isActive || isHovered
          ? 18
          : 0;

    const casing = canvasContext.createLinearGradient(left, serverTop, right, serverTop + serverHeight);
    casing.addColorStop(0, "rgba(19, 38, 68, 0.98)");
    casing.addColorStop(0.52, "rgba(9, 20, 39, 0.98)");
    casing.addColorStop(1, "rgba(21, 22, 50, 0.98)");
    canvasContext.fillStyle = casing;
    canvasContext.strokeStyle = isCritical
      ? "#ff5f78"
      : isHighLoad
        ? "#ffd166"
        : isActive || isHovered
          ? server.accent
          : "rgba(111, 157, 218, 0.48)";
    canvasContext.lineWidth =
      server.overloaded || server.load >= 100 ? 3 : isHighLoad || isActive ? 2 : 1;
    canvasContext.fillRect(left, serverTop, serverWidth, serverHeight);
    canvasContext.strokeRect(left + 0.5, serverTop + 0.5, serverWidth - 1, serverHeight - 1);
    if (isHighLoad || isCritical) {
      canvasContext.fillStyle = isCritical
        ? `rgba(255, 95, 120, ${0.08 + warningPulse * 0.08})`
        : `rgba(255, 209, 102, ${0.07 + warningPulse * 0.08})`;
      canvasContext.fillRect(left + 1, serverTop + 1, serverWidth - 2, serverHeight - 2);
      const scanY = serverTop + 6 + (((time * 0.04 + index * 22) % Math.max(12, serverHeight - 14)));
      canvasContext.fillStyle = isCritical
        ? "rgba(255, 95, 120, 0.28)"
        : "rgba(255, 209, 102, 0.24)";
      canvasContext.fillRect(left + 3, scanY, serverWidth - 6, 2);
    }
    canvasContext.fillStyle = isCritical ? "#ff5f78" : isHighLoad ? "#ffd166" : server.accent;
    canvasContext.fillRect(left + 5, serverTop + 5, serverWidth - 10, 2);
    canvasContext.shadowBlur = 0;

    const slotCount = 4;
    const slotGap = Math.max(4, serverHeight * 0.035);
    const slotHeight = (serverHeight * 0.78 - slotGap * 3) / slotCount;
    for (let slot = 0; slot < slotCount; slot += 1) {
      const slotTop = serverTop + serverHeight * 0.12 + slot * (slotHeight + slotGap);
      canvasContext.fillStyle = "rgba(3, 10, 24, 0.84)";
      canvasContext.fillRect(left + 10, slotTop, serverWidth - 20, slotHeight);
      canvasContext.strokeStyle = "rgba(116, 156, 210, 0.24)";
      canvasContext.strokeRect(left + 10.5, slotTop + 0.5, serverWidth - 21, slotHeight - 1);
      canvasContext.fillStyle = "rgba(100, 146, 207, 0.38)";
      for (let vent = 0; vent < 3; vent += 1) {
        canvasContext.fillRect(left + 16 + vent * 4, slotTop + slotHeight * 0.42, 2, slotHeight * 0.28);
      }
      const ledSpeed = isCritical ? 0.01 : isHighLoad ? 0.006 : 0.0025;
      const led = 0.48 + Math.sin(time * ledSpeed + index * 1.4 + slot * 0.9) * 0.35;
      const ledRgb = isCritical
        ? `rgba(255, 95, 120, ${led})`
        : isHighLoad
          ? `rgba(255, 209, 102, ${led})`
          : `rgba(99, 231, 255, ${led})`;
      canvasContext.fillStyle = ledRgb;
      canvasContext.shadowColor = isCritical ? "#ff5f78" : isHighLoad ? "#ffd166" : server.accent;
      canvasContext.shadowBlur = isCritical || isHighLoad ? 8 : 5;
      canvasContext.beginPath();
      canvasContext.arc(right - 15, slotTop + slotHeight / 2, 1.8, 0, Math.PI * 2);
      canvasContext.fill();
      canvasContext.fillStyle = `rgba(177, 108, 255, ${0.3 + Math.cos(time * 0.003 + slot) * 0.25})`;
      canvasContext.beginPath();
      canvasContext.arc(right - 21, slotTop + slotHeight / 2, 1.2, 0, Math.PI * 2);
      canvasContext.fill();
      canvasContext.shadowBlur = 0;
    }

    canvasContext.fillStyle = "rgba(14, 25, 48, 0.96)";
    canvasContext.strokeStyle = "rgba(113, 162, 225, 0.24)";
    canvasContext.beginPath();
    canvasContext.moveTo(left - 8, serverTop + serverHeight + 2);
    canvasContext.lineTo(right + 8, serverTop + serverHeight + 2);
    canvasContext.lineTo(right + 14, serverTop + serverHeight + 9);
    canvasContext.lineTo(left - 14, serverTop + serverHeight + 9);
    canvasContext.closePath();
    canvasContext.fill();
    canvasContext.stroke();

    canvasContext.textAlign = "center";
    canvasContext.fillStyle = "#aebed9";
    canvasContext.font = '500 9px "DM Mono", monospace';
    canvasContext.fillText(`SERVER ${server.id}`, serverX, serverTop + serverHeight + 22);
    const loadState =
      server.overloaded || server.load >= 100
        ? "MAX"
        : server.load >= 85
          ? "WARN"
          : "NORMAL";
    const loadColor =
      server.overloaded || server.load >= 100
        ? "#ff5f78"
        : server.load >= 85 || server.warningUntil > time
          ? "#ffd166"
          : "#57e6bf";
    canvasContext.fillStyle = loadColor;
    canvasContext.font = '700 9px "DM Mono", monospace';
    canvasContext.fillText(`${server.load}%  ${server.name}  ${loadState}`, serverX, serverTop + serverHeight + 34);

    canvasContext.fillStyle = "rgba(4, 10, 24, 0.92)";
    canvasContext.fillRect(left - 2, serverTop + serverHeight + 38, serverWidth + 4, 4);
    canvasContext.fillStyle = loadColor;
    canvasContext.shadowColor = loadColor;
    canvasContext.shadowBlur = 5;
    canvasContext.fillRect(left - 2, serverTop + serverHeight + 38, (serverWidth + 4) * (server.load / 100), 4);
    canvasContext.restore();
  });

  const radius = isCompactCanvas
    ? Math.min(width * 0.09, height * 0.15, 34)
    : Math.min(width * 0.12, height * 0.18, 82);
  canvasContext.strokeStyle = "rgba(104, 195, 255, 0.42)";
  canvasContext.shadowColor = "#54dfff";
  canvasContext.shadowBlur = 12;
  canvasContext.beginPath();
  canvasContext.arc(hubX, hubY, radius, 0, Math.PI * 2);
  canvasContext.stroke();
  canvasContext.shadowBlur = 0;
  canvasContext.strokeStyle = "rgba(177, 108, 255, 0.35)";
  canvasContext.beginPath();
  canvasContext.arc(hubX, hubY, radius * 0.7, 0, Math.PI * 2);
  canvasContext.stroke();

  serverStructures.forEach((server, index) => {
    const nodeX = serverPositions[index];
    const nodeY = serverTop + serverHeight * 0.82;
    canvasContext.fillStyle = server.accent;
    canvasContext.shadowColor = server.accent;
    canvasContext.shadowBlur = 9;
    canvasContext.beginPath();
    canvasContext.arc(nodeX, nodeY, 2.2, 0, Math.PI * 2);
    canvasContext.fill();
    canvasContext.shadowBlur = 0;
  });

  canvasContext.fillStyle = "#69e6ff";
  canvasContext.shadowColor = "#69e6ff";
  canvasContext.shadowBlur = 14;
  canvasContext.beginPath();
  canvasContext.arc(hubX, hubY, 3, 0, Math.PI * 2);
  canvasContext.fill();
  canvasContext.shadowBlur = 0;
  drawWorkloadPackets(
    time,
    hubX,
    hubY,
    radius,
    serverPositions,
    serverTop,
    serverHeight,
    isCompactCanvas,
  );

  for (let i = 0; i < particles.length; i += 1) {
    const particle = particles[i];
    const drift = (time * 0.000014 * particle.speed) % 1;
    const particleX = ((particle.x + Math.sin(time * 0.0004 + particle.phase) * 0.012) % 1) * width;
    const particleY = ((particle.y + drift) % 1) * height;
    const alpha = 0.18 + (Math.sin(time * 0.001 + particle.phase) + 1) * 0.18;
    canvasContext.fillStyle = i % 3 === 0
      ? `rgba(177, 108, 255, ${alpha})`
      : `rgba(133, 220, 255, ${alpha})`;
    if (i % 4 === 0) {
      canvasContext.fillRect(particleX - particle.size, particleY - particle.size, particle.size * 2, particle.size * 2);
    } else {
      canvasContext.beginPath();
      canvasContext.arc(particleX, particleY, particle.size, 0, Math.PI * 2);
      canvasContext.fill();
    }
  }

  for (let i = effectBursts.length - 1; i >= 0; i -= 1) {
    const fx = effectBursts[i];
    const age = time - fx.start;
    if (age < 0 || age >= fx.duration) {
      if (age >= fx.duration) {
        effectBursts.splice(i, 1);
      }
      continue;
    }
    const progress = age / fx.duration;
    const alpha = 1 - progress;
    canvasContext.save();
    canvasContext.globalAlpha = alpha;
    if (fx.type === "ring") {
      canvasContext.strokeStyle = fx.color;
      canvasContext.lineWidth = 2 * (1 - progress * 0.6);
      canvasContext.shadowColor = fx.color;
      canvasContext.shadowBlur = 10;
      canvasContext.beginPath();
      canvasContext.arc(fx.x, fx.y, 6 + fx.maxRadius * progress, 0, Math.PI * 2);
      canvasContext.stroke();
    } else {
      const px = fx.x + fx.vx * progress;
      const py = fx.y + fx.vy * progress;
      canvasContext.fillStyle = fx.color;
      canvasContext.shadowColor = fx.color;
      canvasContext.shadowBlur = 8;
      canvasContext.fillRect(px - fx.size / 2, py - fx.size / 2, fx.size, fx.size);
    }
    canvasContext.restore();
  }

  for (let i = floatingFeedbacks.length - 1; i >= 0; i -= 1) {
    const fb = floatingFeedbacks[i];
    const age = time - fb.start;
    if (age < 0 || age >= fb.duration) {
      if (age >= fb.duration) {
        floatingFeedbacks.splice(i, 1);
      }
      continue;
    }
    const progress = age / fb.duration;
    canvasContext.save();
    canvasContext.globalAlpha = 1 - progress * progress;
    canvasContext.textAlign = "center";
    canvasContext.font = '700 9px "DM Mono", monospace';
    canvasContext.fillStyle = fb.color;
    canvasContext.shadowColor = "rgba(5, 11, 25, 0.95)";
    canvasContext.shadowBlur = 6;
    canvasContext.fillText(fb.text, fb.x, fb.y - progress * 22);
    canvasContext.restore();
  }

  canvasContext.textAlign = "center";
  if (!isCompactCanvas) {
    canvasContext.shadowColor = "rgba(5, 11, 25, 0.95)";
    canvasContext.shadowBlur = 8;
    canvasContext.fillStyle = "#b8c8e5";
    canvasContext.font = '500 10px "DM Mono", monospace';
    canvasContext.fillText(
      currentLevel === 3
        ? `DYNAMIC WAVE ${Math.min(currentStageIndex + 1, currentStages.length)} / ${currentStages.length}`
        : currentLevel === 4
          ? `TIME CHALLENGE · ${formatElapsedTime(Math.max(0, levelFourTimeLimit - elapsedSeconds))} LEFT`
          : currentLevel === 5
            ? `MASTER WAVE ${Math.min(currentStageIndex + 1, currentStages.length)} / ${currentStages.length} · ${formatElapsedTime(Math.max(0, levelFiveTimeLimit - elapsedSeconds))} LEFT`
            : "THREE-SERVER CLUSTER ACTIVE",
      hubX,
      hubY - radius - 16,
    );
    canvasContext.fillStyle = "#647492";
    canvasContext.font = '9px "DM Mono", monospace';
    canvasContext.fillText(
      currentLevel === 3
        ? "MONITOR CAPACITY · AVOID OVERLOAD"
        : currentLevel === 4
          ? "HIGH-SPEED SURGE · ROUTE BEFORE TIME EXPIRES"
          : currentLevel === 5
            ? "FINAL MASTER · DYNAMIC ARCS & COUNTDOWN"
            : "SELECT A SERVER TO INSPECT",
      hubX,
      hubY - radius - 3,
    );
  }
  canvasContext.shadowBlur = 0;
}

function animatePlayfield(time) {
  if (isPaused || levelFinished) {
    animationFrameId = null;
    return;
  }
  drawPlayfield(time);
  if (!gameScreen.hidden && isAnimationsEnabled()) {
    animationFrameId = window.requestAnimationFrame(animatePlayfield);
  } else {
    animationFrameId = null;
  }
}

function stopPlayfieldAnimation() {
  if (animationFrameId !== null) {
    window.cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

const LOCK_ICON_SVG =
  '<svg class="lock-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1Zm1.5 0h4V5a2 2 0 1 0-4 0v2Z" /></svg>';

function updateLevelSelectLock() {
  const unlockMap = {
    1: true,
    2: levelTwoUnlocked,
    3: levelThreeUnlocked,
    4: levelFourUnlocked,
    5: levelFiveUnlocked,
  };
  const selectButtons = {
    1: levelOneSelectButton,
    2: levelTwoSelectButton,
    3: levelThreeSelectButton,
    4: levelFourSelectButton,
    5: levelFiveSelectButton,
  };
  const levelNames = {
    1: "Level 1 Basic",
    2: "Level 2 Advanced Balancing",
    3: "Level 3 Dynamic Workload",
    4: "Level 4 Time Challenge",
    5: "Level 5 Final Master",
  };
  let totalStars = 0;

  for (let level = 1; level <= 5; level += 1) {
    const unlocked = unlockMap[level];
    const stars = levelStars[level] || 0;
    const completed = stars > 0;
    totalStars += stars;
    const card = document.querySelector(`.level-card[data-level="${level}"]`);
    const statusEl = document.querySelector(`#level-status-${level}`);
    const starsEl = document.querySelector(`#level-stars-${level}`);
    const metaEl = document.querySelector(`#level-meta-${level}`);
    const btn = selectButtons[level];

    if (card) {
      card.classList.toggle("is-locked", !unlocked);
      card.classList.toggle("is-completed", completed);
    }
    if (statusEl) {
      statusEl.innerHTML = !unlocked
        ? `${LOCK_ICON_SVG} LOCKED`
        : completed
          ? "COMPLETED"
          : "UNLOCKED";
    }
    if (starsEl) {
      starsEl.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
      starsEl.classList.toggle("has-stars", stars > 0);
      starsEl.setAttribute("aria-label", `${stars} of 3 completion stars`);
    }
    if (metaEl) {
      metaEl.textContent = !unlocked
        ? `Complete Level ${String(level - 1).padStart(2, "0")} to unlock`
        : completed
          ? `Best: ${String(levelBestScores[level]).padStart(6, "0")} · ${stars}/3 ★`
          : "Ready for deployment";
    }
    if (btn) {
      btn.disabled = !unlocked;
      btn.textContent = !unlocked
        ? "LOCKED"
        : completed
          ? `REPLAY LEVEL ${String(level).padStart(2, "0")}`
          : `PLAY LEVEL ${String(level).padStart(2, "0")}`;
      btn.setAttribute(
        "aria-label",
        unlocked
          ? `${completed ? "Replay" : "Start"} ${levelNames[level]} Challenge`
          : `Level ${level} locked. Complete Level ${level - 1} to unlock.`,
      );
    }
  }

  const unlockedCount = getUnlockedLevelCount();
  if (levelSelectSummary) {
    levelSelectSummary.textContent = `${unlockedCount}/5 UNLOCKED`;
  }
  if (levelScreenProgress) {
    levelScreenProgress.textContent =
      `${unlockedCount} OF 5 LEVELS UNLOCKED · ${totalStars} / 15 ★ EARNED`;
  }
  if (levelSelectHint) {
    levelSelectHint.textContent = levelFiveUnlocked
      ? "All 5 levels unlocked! Open Level Select to replay any challenge or chase 3★."
      : `Level ${unlockedCount} is unlocked (${unlockedCount}/5). Complete Level ${unlockedCount} to unlock Level ${unlockedCount + 1}.`;
  }
}

function openLevelSelectScreen() {
  stopPlayfieldAnimation();
  stopLevelTimer();
  stopBackgroundMusic();
  isPaused = false;
  pausedAt = 0;
  totalPausedMs = 0;
  levelFinished = true;
  if (pauseOverlay) {
    pauseOverlay.hidden = true;
  }
  if (pauseButton) {
    pauseButton.disabled = true;
    pauseButton.setAttribute("aria-pressed", "false");
  }
  if (levelOverlay) {
    levelOverlay.hidden = true;
    levelOverlay.dataset.state = "";
  }
  gameScreen.hidden = true;
  if (settingsScreen) {
    settingsScreen.hidden = true;
  }
  shell.classList.remove("is-playing", "is-settings");
  shell.classList.add("is-selecting");
  if (levelSelectScreen) {
    levelSelectScreen.hidden = false;
  }
  updateLevelSelectLock();
  if (levelSelectTitle) {
    levelSelectTitle.focus();
  }
  liveMessage.textContent = `Level selection screen opened. ${getUnlockedLevelCount()} of 5 levels unlocked.`;
}

function closeLevelSelectScreen() {
  shell.classList.remove("is-selecting");
  if (levelSelectScreen) {
    levelSelectScreen.hidden = true;
  }
  if (openLevelSelectButton) {
    openLevelSelectButton.focus();
  }
}

function openSettingsScreen() {
  stopPlayfieldAnimation();
  stopLevelTimer();
  stopBackgroundMusic();
  isPaused = false;
  levelFinished = true;
  gameScreen.hidden = true;
  if (levelSelectScreen) {
    levelSelectScreen.hidden = true;
  }
  shell.classList.remove("is-playing", "is-selecting");
  shell.classList.add("is-settings");
  if (settingsScreen) {
    settingsScreen.hidden = false;
  }
  updateSoundUi();
  if (settingsTitle) {
    settingsTitle.focus();
  }
  liveMessage.textContent = "Settings and How to Play screen opened.";
}

function closeSettingsScreen() {
  shell.classList.remove("is-settings");
  if (settingsScreen) {
    settingsScreen.hidden = true;
  }
  if (openSettingsButton) {
    openSettingsButton.focus();
  }
  liveMessage.textContent = "Returned to the Cloud Balancer main menu.";
}

function resetLevelState(level) {
  currentLevel = level;
  currentStages =
    level === 5
      ? levelFiveStages
      : level === 4
        ? levelFourStages
        : level === 3
          ? levelThreeStages
          : level === 2
            ? levelTwoStages
            : levelOneStages;
  const startingLoads =
    level === 5
      ? levelFiveStartingLoads
      : level === 4
        ? levelFourStartingLoads
        : level === 3
          ? levelThreeStartingLoads
          : level === 2
            ? levelTwoStartingLoads
            : levelOneStartingLoads;
  const workloadConfig =
    level === 5
      ? levelFiveWorkloadConfig
      : level === 4
        ? levelFourWorkloadConfig
        : level === 3
          ? levelThreeWorkloadConfig
          : level === 2
            ? levelTwoWorkloadConfig
            : levelOneWorkloadConfig;
  isPaused = false;
  pausedAt = 0;
  totalPausedMs = 0;
  pausedTickRemainingMs = 1000;
  const now = getGameTime();
  score = 0;
  elapsedSeconds = 0;
  levelFinished = false;
  currentStageIndex = 0;
  selectedWorkload = -1;
  selectedServer = -1;
  hoveredWorkload = -1;
  hoveredServer = -1;
  collisionFlashIndex = -1;
  collisionFlashUntil = 0;
  effectBursts.length = 0;
  floatingFeedbacks.length = 0;
  rejectShakeServer = -1;
  rejectShakeUntil = 0;
  serverStructures.forEach((server, index) => {
    server.load = startingLoads[index];
    server.bonusAwarded = false;
    server.overloaded = false;
    server.warningUntil = 0;
  });
  workloads.length = 0;
  workloadConfig.forEach((config, index) => {
    const template = workloadVisualTemplates[index % workloadVisualTemplates.length];
    workloads.push({
      value: config.value,
      units: config.units,
      accent: config.accent || template.accent,
      shape: config.shape || template.shape,
      size: config.size || template.size,
      destination: config.targetServer,
      targetServer: config.targetServer,
      phase: config.phase ?? template.phase,
      speed: config.speed || 0.00008,
      sweep: config.sweep || 1,
      spawnTime: now,
      assigned: false,
      scoreAwarded: false,
      assignmentStart: 0,
    });
  });
  if (pauseOverlay) {
    pauseOverlay.hidden = true;
  }
  if (pauseButton) {
    pauseButton.disabled = false;
    pauseButton.setAttribute("aria-pressed", "false");
  }
  if (levelOverlay) {
    levelOverlay.hidden = true;
    levelOverlay.dataset.state = "";
  }
  if (victoryCelebration) victoryCelebration.hidden = true;
  if (nextLevelButton) nextLevelButton.hidden = false;
  if (finishGameButton) finishGameButton.hidden = true;
  if (retryLevelButton) retryLevelButton.hidden = true;
  if (replayLevelButton) replayLevelButton.hidden = true;
  if (levelValue) levelValue.textContent = String(level).padStart(2, "0");
  if (challengeTitle) challengeTitle.textContent = `LEVEL ${level} BRIEFING`;
  if (levelOverlayEyebrow) {
    levelOverlayEyebrow.innerHTML =
      `<span>LEVEL ${level}</span> &nbsp; ${level === 5 ? "FINAL MASTER" : level === 4 ? "TIME CHALLENGE" : level === 3 ? "DYNAMIC CHALLENGE" : "BALANCING CHALLENGE"}`;
  }
  if (replayLevelButton) {
    replayLevelButton.textContent = `PLAY LEVEL ${level} AGAIN`;
  }
  renderStageGuide();
  updateSelectionFeedback();
  updateServerStatus();
  updateHudScoreAndTimer();
}

function beginLevel(level) {
  if (level === 2 && !levelTwoUnlocked) {
    liveMessage.textContent = "Complete Level 1 to unlock Level 2.";
    return;
  }
  if (level === 3 && !levelThreeUnlocked) {
    liveMessage.textContent = "Complete Level 2 to unlock Level 3.";
    return;
  }
  if (level === 4 && !levelFourUnlocked) {
    liveMessage.textContent = "Complete Level 3 to unlock Level 4.";
    return;
  }
  if (level === 5 && !levelFiveUnlocked) {
    liveMessage.textContent = "Complete Level 4 to unlock Level 5.";
    return;
  }
  resetLevelState(level);
  shell.classList.remove("is-selecting", "is-settings");
  if (levelSelectScreen) {
    levelSelectScreen.hidden = true;
  }
  if (settingsScreen) {
    settingsScreen.hidden = true;
  }
  gameScreen.hidden = false;
  shell.classList.add("is-playing");
  const sessionStatus = document.querySelector(".game-screen__session");
  if (sessionStatus) {
    sessionStatus.innerHTML = '<i class="tiny-dot"></i> SESSION ACTIVE';
  }
  startLevelTimer();
  startBackgroundMusic(true);
  drawPlayfield(getGameTime());
  if (isAnimationsEnabled() && animationFrameId === null) {
    animationFrameId = window.requestAnimationFrame(animatePlayfield);
  }
  updateServerStatus();
  gameTitle.focus();
  liveMessage.textContent = level === 1
    ? "Level 1 started. Stage 1 of 2: select 128 KB for Server 01 EDGE, then 4.8 MB for Server 03 BACKUP."
    : level === 2
      ? "Level 2 started. Stage 1 of 2: distribute 1.2 MB (+32%), 640 KB (+25%), and 8.5 MB (+24%) across the three servers without exceeding 100% capacity."
      : level === 3
        ? "Level 3 started. Wave 1 of 3: route dynamic packets 3.6 MB (+28%) and 920 KB (+22%) across the three servers without exceeding 100% capacity."
        : level === 4
          ? `Level 4 Time Challenge started! You have ${levelFourTimeLimit} seconds to distribute all six rapid workloads across the three servers without exceeding 100% capacity.`
          : `Level 5 Final Master Challenge started! You have ${levelFiveTimeLimit} seconds to balance seven shifting workloads across three overdrive waves.`;
}

function beginLevelOne() {
  beginLevel(1);
}

function beginLevelTwo() {
  beginLevel(2);
}

function beginLevelThree() {
  beginLevel(3);
}

function beginLevelFour() {
  beginLevel(4);
}

function beginLevelFive() {
  beginLevel(5);
}

startButton.addEventListener("click", beginLevelOne);
if (openLevelSelectButton) {
  openLevelSelectButton.addEventListener("click", openLevelSelectScreen);
}
if (openSettingsButton) {
  openSettingsButton.addEventListener("click", openSettingsScreen);
}
if (settingsBackButton) {
  settingsBackButton.addEventListener("click", closeSettingsScreen);
}
if (settingsLevelSelectButton) {
  settingsLevelSelectButton.addEventListener("click", openLevelSelectScreen);
}
if (levelSelectBackButton) {
  levelSelectBackButton.addEventListener("click", closeLevelSelectScreen);
}
if (resetProgressButton) {
  resetProgressButton.addEventListener("click", resetSavedProgress);
}
if (levelOneSelectButton) levelOneSelectButton.addEventListener("click", beginLevelOne);
if (levelTwoSelectButton) levelTwoSelectButton.addEventListener("click", beginLevelTwo);
if (levelThreeSelectButton) levelThreeSelectButton.addEventListener("click", beginLevelThree);
if (levelFourSelectButton) levelFourSelectButton.addEventListener("click", beginLevelFour);
if (levelFiveSelectButton) levelFiveSelectButton.addEventListener("click", beginLevelFive);
updateLevelSelectLock();

restartButton.addEventListener("click", () => {
  stopPlayfieldAnimation();
  stopLevelTimer();
  stopBackgroundMusic();
  resetLevelState(currentLevel);
  gameScreen.hidden = true;
  if (levelSelectScreen) {
    levelSelectScreen.hidden = true;
  }
  if (settingsScreen) {
    settingsScreen.hidden = true;
  }
  shell.classList.remove("is-playing", "is-selecting", "is-settings");
  levelFinished = true;
  if (pauseButton) {
    pauseButton.disabled = true;
  }
  const sessionStatus = document.querySelector(".game-screen__session");
  if (sessionStatus) {
    sessionStatus.innerHTML = '<i class="tiny-dot"></i> SESSION READY';
  }
  startButton.focus();
  liveMessage.textContent = "Returned to the Cloud Balancer start screen.";
});

window.addEventListener("resize", () => {
  if (!gameScreen.hidden) {
    drawPlayfield(getGameTime());
  }
});

function getCanvasPoint(event) {
  const bounds = gameCanvas.getBoundingClientRect();
  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top,
  };
}

function rectanglesCollide(first, second) {
  return (
    first.left <= second.right &&
    first.right >= second.left &&
    first.top <= second.bottom &&
    first.bottom >= second.top
  );
}

function updateSelectionFeedback() {
  const packetStatus = document.querySelector("#packet-status");
  if (!packetStatus) {
    return;
  }
  if (selectedWorkload >= 0) {
    packetStatus.innerHTML = currentLevel === 1
      ? `${workloads[selectedWorkload].value} SELECTED · SERVER ${String(workloads[selectedWorkload].targetServer + 1).padStart(2, "0")} TARGET <i class="playfield__signal"></i>`
      : `${workloads[selectedWorkload].value} (+${workloads[selectedWorkload].units}%) SELECTED · CHOOSE SERVER <i class="playfield__signal"></i>`;
  } else if (selectedServer >= 0) {
    packetStatus.innerHTML =
      `SERVER ${serverStructures[selectedServer].id} SELECTED ` +
      '<i class="playfield__signal"></i>';
  } else {
    const stage = currentStages[currentStageIndex];
    const remaining = stage
      ? stage.workloadIndices.filter((index) => !workloads[index].assigned).length
      : 0;
    const phaseLabel = currentLevel === 3 || currentLevel === 5 ? "WAVE" : "STAGE";
    packetStatus.innerHTML =
      `${phaseLabel} ${currentStageIndex + 1} · ${remaining} PACKETS LEFT ` +
      '<i class="playfield__signal"></i>';
  }
}

function renderStageGuide() {
  if (!stageGuide) {
    return;
  }
  const stage = currentStages[currentStageIndex];
  if (!stage) {
    stageGuide.innerHTML =
      '<p class="challenge-guide__eyebrow">ALL STAGES COMPLETE</p>' +
      (currentLevel === 1
        ? "<p>All five workloads are correctly routed. Every server remains at or below 100% capacity.</p>"
        : currentLevel === 2
          ? "<p>Level 2: all five advanced workloads are correctly routed. Every server remains at or below 100% capacity.</p>"
          : currentLevel === 3
            ? "<p>Level 3: all six dynamic workloads were balanced across all three waves without server overload.</p>"
            : currentLevel === 4
              ? "<p>Level 4: all six high-speed workloads were balanced before the countdown expired.</p>"
              : "<p>Level 5 Final Master: all seven dynamic workloads were mastered before the countdown expired.</p>");
    return;
  }
  const tasks = stage.workloadIndices
    .map((workloadIndex, taskIndex) => {
      const workload = workloads[workloadIndex];
      const server = serverStructures[workload.targetServer];
      const state = workload.assigned ? "task-item--complete" : "";
      const check = workload.assigned ? "✓" : String(taskIndex + 1).padStart(2, "0");
      const route = currentLevel === 1
        ? `Target: Server ${server.id} · ${server.name} · max ${server.capacity}%`
        : currentLevel === 2
          ? `Requires +${workload.units}% load · Any server ≤ ${server.capacity}%`
          : currentLevel === 3
            ? `Requires +${workload.units}% load · Dynamic arrival ≤ ${server.capacity}%`
            : currentLevel === 4
              ? `Requires +${workload.units}% load · Beat timer & ≤ ${server.capacity}%`
              : `Requires +${workload.units}% load · Shifting wave & ≤ ${server.capacity}%`;
      return `<li class="${state}"><span>${check}</span><strong>${workload.value} (+${workload.units}%)</strong><small>${route}</small></li>`;
    })
    .join("");
  const phasePrefix = currentLevel === 3 || currentLevel === 5 ? "WAVE" : "STAGE";
  stageGuide.innerHTML =
    `<p class="challenge-guide__eyebrow">${phasePrefix} ${currentStageIndex + 1} OF ${currentStages.length} · ${stage.name}</p>` +
    `<p>${stage.instruction}</p>` +
    (currentLevel === 1
      ? '<p class="challenge-guide__steps">1. Tap a packet. 2. Tap its target server.</p>'
      : currentLevel === 2
        ? '<p class="challenge-guide__steps">1. Tap a packet. 2. Choose a server with enough headroom.</p>'
        : currentLevel === 3
          ? '<p class="challenge-guide__steps">1. Tap a shifting packet. 2. Route to a server with enough headroom.</p>'
          : currentLevel === 4
            ? '<p class="challenge-guide__steps">1. Tap a rapid packet. 2. Balance across servers before 00:00.</p>'
            : '<p class="challenge-guide__steps">1. Tap each shifting payload. 2. Balance all waves before 00:00.</p>') +
    `<ol class="challenge-guide__tasks">${tasks}</ol>` +
    (currentLevel === 1
      ? '<p class="challenge-guide__limit">Capacity limit: 100% per server. Wrong targets do not receive the workload.</p>'
      : currentLevel === 2
        ? '<p class="challenge-guide__limit">Use all three servers. Stay at or below 100% capacity; an overload attempt fails the challenge.</p>'
        : currentLevel === 3
          ? '<p class="challenge-guide__limit">Waves shift speed and arrival paths. Stay at or below 100% capacity across all three servers.</p>'
          : currentLevel === 4
            ? '<p class="challenge-guide__limit">Countdown: 45s. Earn extra bonus points for balanced load (spread ≤ 15%) and remaining time.</p>'
            : '<p class="challenge-guide__limit">Master Countdown: 50s across 3 shifting waves. Balance load for maximum stars & bonuses.</p>');
}

function formatElapsedTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateHudScoreAndTimer() {
  const scoreValue = document.querySelector(
    ".hud__item:nth-child(2) .hud__value",
  );
  const timerLabel = document.querySelector(
    ".hud__item:nth-child(3) .hud__label",
  );
  const timerValue = document.querySelector(
    ".hud__item:nth-child(3) .hud__value",
  );
  if (scoreValue) {
    scoreValue.textContent = String(score).padStart(6, "0");
  }
  const timeLimit = getTimeLimitForLevel(currentLevel);
  if (timerLabel) {
    timerLabel.textContent = timeLimit > 0 ? "TIME LEFT" : "TIMER";
  }
  if (timerValue) {
    if (timeLimit > 0) {
      const remaining = Math.max(0, timeLimit - elapsedSeconds);
      timerValue.textContent = formatElapsedTime(remaining);
      timerValue.classList.toggle("is-critical", remaining <= 10);
      timerValue.classList.toggle("is-warning", remaining > 10 && remaining <= 15);
    } else {
      timerValue.textContent = formatElapsedTime(elapsedSeconds);
      timerValue.classList.remove("is-critical", "is-warning");
    }
  }
}

function advanceTimerSecond() {
  if (levelFinished || isPaused) {
    return;
  }
  elapsedSeconds += 1;
  nextTimerTickAt = performance.now() + 1000;
  updateHudScoreAndTimer();
  const timeLimit = getTimeLimitForLevel(currentLevel);
  if (timeLimit > 0 && elapsedSeconds >= timeLimit) {
    failLevel(
      `Time expired! The ${formatElapsedTime(timeLimit)} countdown reached zero before all workloads were distributed.`,
    );
  }
}

function startLevelTimer(resetElapsed = true) {
  stopLevelTimer();
  if (resetElapsed) {
    elapsedSeconds = 0;
    pausedTickRemainingMs = 1000;
  }
  levelFinished = false;
  updateHudScoreAndTimer();
  const delay = resetElapsed ? 1000 : Math.max(50, Math.min(1000, pausedTickRemainingMs));
  nextTimerTickAt = performance.now() + delay;
  if (delay < 1000) {
    timerResumeTimeoutId = window.setTimeout(() => {
      timerResumeTimeoutId = null;
      advanceTimerSecond();
      if (!levelFinished && !isPaused) {
        timerIntervalId = window.setInterval(advanceTimerSecond, 1000);
      }
    }, delay);
  } else {
    timerIntervalId = window.setInterval(advanceTimerSecond, 1000);
  }
}

function stopLevelTimer() {
  if (timerResumeTimeoutId !== null) {
    window.clearTimeout(timerResumeTimeoutId);
    timerResumeTimeoutId = null;
  }
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function pauseGame() {
  if (isPaused || levelFinished || gameScreen.hidden) {
    return;
  }
  isPaused = true;
  pausedAt = performance.now();
  pausedTickRemainingMs = Math.max(50, Math.min(1000, nextTimerTickAt - pausedAt));
  stopPlayfieldAnimation();
  stopLevelTimer();
  pauseBackgroundMusic();
  drawPlayfield(pausedAt);

  const sessionStatus = document.querySelector(".game-screen__session");
  if (sessionStatus) {
    sessionStatus.innerHTML = '<i class="tiny-dot"></i> PAUSED';
  }
  if (pauseButton) {
    pauseButton.setAttribute("aria-pressed", "true");
  }
  if (pauseOverlayEyebrow) {
    pauseOverlayEyebrow.innerHTML =
      `<span>LEVEL ${String(currentLevel).padStart(2, "0")}</span> &nbsp; SYSTEM PAUSED`;
  }
  if (pauseOverlayStatus) {
    const timeLimit = getTimeLimitForLevel(currentLevel);
    const timeLabel = timeLimit > 0
      ? `Time Left: ${formatElapsedTime(Math.max(0, timeLimit - elapsedSeconds))}`
      : `Time: ${formatElapsedTime(elapsedSeconds)}`;
    pauseOverlayStatus.textContent =
      `Score: ${String(score).padStart(6, "0")} · ${timeLabel}. Resume to continue from your exact cluster state.`;
  }
  if (pauseOverlay) {
    pauseOverlay.hidden = false;
  }
  if (resumeButton) {
    resumeButton.focus();
  }
  liveMessage.textContent = `Level ${currentLevel} paused. Choose Resume, Restart Level, or Main Menu.`;
}

function resumeGame() {
  if (!isPaused || levelFinished || gameScreen.hidden) {
    return;
  }
  const now = performance.now();
  totalPausedMs += Math.max(0, now - pausedAt);
  isPaused = false;
  pausedAt = 0;

  if (pauseOverlay) {
    pauseOverlay.hidden = true;
  }
  if (pauseButton) {
    pauseButton.setAttribute("aria-pressed", "false");
  }
  const sessionStatus = document.querySelector(".game-screen__session");
  if (sessionStatus) {
    sessionStatus.innerHTML = '<i class="tiny-dot"></i> SESSION ACTIVE';
  }
  startLevelTimer(false);
  resumeBackgroundMusic();
  drawPlayfield(now);
  if (isAnimationsEnabled() && animationFrameId === null) {
    animationFrameId = window.requestAnimationFrame(animatePlayfield);
  }
  if (pauseButton) {
    pauseButton.focus();
  }
  liveMessage.textContent = `Level ${currentLevel} resumed.`;
}

if (pauseButton) {
  pauseButton.addEventListener("click", () => {
    if (isPaused) {
      resumeGame();
    } else {
      pauseGame();
    }
  });
}
if (resumeButton) {
  resumeButton.addEventListener("click", resumeGame);
}
if (pauseRestartButton) {
  pauseRestartButton.addEventListener("click", () => beginLevel(currentLevel));
}
if (pauseMainMenuButton) {
  pauseMainMenuButton.addEventListener("click", openLevelSelectScreen);
}
window.addEventListener("keydown", (event) => {
  if (gameScreen.hidden || levelFinished) {
    return;
  }
  if (event.key === "Escape" || event.key === "p" || event.key === "P") {
    event.preventDefault();
    if (isPaused) {
      resumeGame();
    } else {
      pauseGame();
    }
  }
});

function updateServerStatus() {
  const statusItem = document.querySelector(".hud__item--server");
  const statusValue = document.querySelector(".hud__item--server .hud__value");
  const topStatus = document.querySelector(".topbar__status strong");
  if (!statusValue) {
    return;
  }
  const overloaded = serverStructures.some(
    (server) => server.load >= 100 || server.overloaded,
  );
  const currentTime = getGameTime();
  const warning = serverStructures.some(
    (server) =>
      (server.load >= 85 && server.load < 100) ||
      server.warningUntil > currentTime,
  );
  const label = overloaded ? "CRITICAL" : warning ? "HIGH LOAD" : "STABLE";
  statusValue.innerHTML =
    '<i class="tiny-dot"></i> ' +
    label;
  if (statusItem) {
    statusItem.classList.toggle("is-critical", overloaded);
    statusItem.classList.toggle("is-warning", !overloaded && warning);
  }
  if (topStatus) {
    topStatus.textContent = overloaded || warning ? "ELEVATED" : "STABLE";
  }
  const dot = statusValue.querySelector(".tiny-dot");
  if (dot) {
    dot.style.background =
      overloaded ? "#ff6b7a" : warning ? "#ffc66b" : "#57e6bf";
  }
}

function getBalancedBonus() {
  const loads = serverStructures.map((server) => server.load);
  const spread = Math.max(...loads) - Math.min(...loads);
  return spread <= 15 ? 250 : 0;
}

function showLevelOverlay(state, message) {
  if (!levelOverlay || !levelOverlayTitle || !levelOverlayMessage) {
    return;
  }
  levelOverlay.hidden = false;
  levelOverlay.dataset.state = state;
  const isFinalComplete = state === "complete" && currentLevel === 5;
  const isVictory = state === "victory";
  levelOverlayTitle.textContent =
    state === "victory"
      ? "CLOUD MASTER VICTORY"
      : state === "complete"
        ? currentLevel === 1
          ? "LEVEL COMPLETE"
          : `LEVEL ${currentLevel} COMPLETE`
        : state === "failed"
          ? "LEVEL FAILED"
          : currentLevel === 1
            ? "LEVEL 2 UNLOCKED"
            : currentLevel === 2
              ? "LEVEL 3 UNLOCKED"
              : currentLevel === 3
                ? "LEVEL 4 UNLOCKED"
                : "ALL CHALLENGES COMPLETE";
  levelOverlayMessage.textContent = message;
  if (victoryCelebration) {
    victoryCelebration.hidden = state !== "complete" && !isVictory;
  }
  if (victoryCelebrationBadge) {
    victoryCelebrationBadge.textContent =
      currentLevel === 5 || isVictory
        ? "✦ CLOUD MASTER ACHIEVED ✦"
        : `✦ LEVEL ${String(currentLevel).padStart(2, "0")} CLEARED ✦`;
  }
  if (nextLevelButton) {
    nextLevelButton.hidden = state !== "complete" || currentLevel === 5;
  }
  if (finishGameButton) {
    finishGameButton.hidden = !isFinalComplete;
  }
  if (retryLevelButton) {
    retryLevelButton.hidden = state !== "failed" && state !== "complete";
  }
  if (replayLevelButton) {
    replayLevelButton.hidden = state !== "next" && !isVictory;
  }
  if (levelOverlayEyebrow) {
    levelOverlayEyebrow.innerHTML = isVictory
      ? "<span>ALL 5 LEVELS CONQUERED</span> &nbsp; FINAL CELEBRATION"
      : `<span>LEVEL ${currentLevel}</span> &nbsp; ${currentLevel === 5 ? "FINAL MASTER" : currentLevel === 4 ? "TIME CHALLENGE" : currentLevel === 3 ? "DYNAMIC CHALLENGE" : "BALANCING CHALLENGE"}`;
  }
  const focusTarget =
    state === "failed"
      ? retryLevelButton
      : isVictory || state === "next"
        ? replayLevelButton
        : isFinalComplete
          ? finishGameButton
          : nextLevelButton;
  if (focusTarget) {
    focusTarget.focus();
  }
}

function failLevel(message) {
  if (levelFinished) {
    return;
  }
  levelFinished = true;
  isPaused = false;
  if (pauseOverlay) {
    pauseOverlay.hidden = true;
  }
  if (pauseButton) {
    pauseButton.disabled = true;
    pauseButton.setAttribute("aria-pressed", "false");
  }
  stopPlayfieldAnimation();
  stopLevelTimer();
  stopBackgroundMusic();
  playSfx("fail");
  selectedWorkload = -1;
  selectedServer = -1;
  const sessionStatus = document.querySelector(".game-screen__session");
  if (sessionStatus) {
    sessionStatus.innerHTML = '<i class="tiny-dot"></i> LEVEL FAILED';
  }
  updateSelectionFeedback();
  updateHudScoreAndTimer();
  liveMessage.textContent = message;
  showLevelOverlay(
    "failed",
    `${message} Retry Level ${currentLevel} to restore the initial server loads.`,
  );
}

function checkDynamicCapacityDeadlock() {
  if (currentLevel < 3 || levelFinished) {
    return false;
  }
  const stage = currentStages[currentStageIndex];
  if (!stage) {
    return false;
  }
  const blockedWorkload = stage.workloadIndices
    .map((index) => workloads[index])
    .find(
      (workload) =>
        !workload.assigned &&
        serverStructures.every((server) => server.load + workload.units > server.capacity),
    );
  if (!blockedWorkload) {
    return false;
  }
  serverStructures.forEach((server) => {
    server.warningUntil = getGameTime() + 1800;
  });
  updateServerStatus();
  drawPlayfield(getGameTime());
  failLevel(
    `Capacity deadlock: ${blockedWorkload.value} (+${blockedWorkload.units}%) cannot fit on any server without exceeding 100% capacity.`,
  );
  return true;
}

function calculateEarnedStars(balanceBonus, speedBonus, remainingSeconds) {
  let stars = 1;
  if (balanceBonus > 0 || speedBonus >= 150) {
    stars = 2;
  }
  if (
    balanceBonus > 0 &&
    (getTimeLimitForLevel(currentLevel) > 0 ? remainingSeconds >= 10 : speedBonus >= 150)
  ) {
    stars = 3;
  }
  return stars;
}

function checkLevelOutcome() {
  const stage = currentStages[currentStageIndex];
  if (!stage || !stage.workloadIndices.every((index) => workloads[index].assigned)) {
    return false;
  }

  if (currentStageIndex < currentStages.length - 1) {
    currentStageIndex += 1;
    if (currentLevel >= 3) {
      const now = getGameTime();
      currentStages[currentStageIndex].workloadIndices.forEach((index) => {
        workloads[index].spawnTime = now;
      });
    }
    renderStageGuide();
    updateSelectionFeedback();
    liveMessage.textContent = currentLevel === 1
      ? "Stage 1 complete. Stage 2 unlocked: route 256 KB and 640 KB to Server 03 BACKUP, and 12 MB to Server 01 EDGE."
      : currentLevel === 2
        ? "Stage 1 complete. Stage 2 unlocked: distribute 2.4 MB (+20%) and 16 MB (+18%) across servers without exceeding 100% capacity."
        : currentLevel === 3
          ? currentStageIndex === 1
            ? "Wave 1 cleared. Wave 2 Reverse Surge incoming: distribute 14 MB (+24%) and 1.8 MB (+19%)."
            : "Wave 2 cleared. Wave 3 Rapid Burst incoming: distribute 24 MB (+21%) and 4.2 MB (+17%)."
          : currentLevel === 4
            ? "Phase 1 cleared! Phase 2 Final Sprint unlocked: route 18 MB (+27%), 3.1 MB (+24%), and 960 KB (+19%) before time expires."
            : currentStageIndex === 1
              ? "Master Wave 1 cleared! Wave 2 Cross-Surge incoming: route 16 MB (+25%) and 2.2 MB (+21%)."
              : "Master Wave 2 cleared! Wave 3 Final Overdrive incoming: balance 32 MB (+24%), 6.8 MB (+19%), and 1.1 MB (+16%) before 00:00.";
    if (checkDynamicCapacityDeadlock()) {
      return true;
    }
    return true;
  }

  if (!workloads.every((workload) => workload.assigned)) {
    return false;
  }
  levelFinished = true;
  isPaused = false;
  if (pauseOverlay) {
    pauseOverlay.hidden = true;
  }
  if (pauseButton) {
    pauseButton.disabled = true;
    pauseButton.setAttribute("aria-pressed", "false");
  }
  stopPlayfieldAnimation();
  stopLevelTimer();
  stopBackgroundMusic();
  playSfx("complete");

  const timeLimit = getTimeLimitForLevel(currentLevel);
  const remainingSeconds = timeLimit > 0 ? Math.max(0, timeLimit - elapsedSeconds) : 0;
  const balanceBonus = getBalancedBonus();
  const speedBonus = currentLevel === 5
    ? remainingSeconds * 20
    : currentLevel === 4
      ? remainingSeconds * 15
      : Math.max(0, 300 - elapsedSeconds * 2);
  const dynamicBonus = currentLevel === 3 ? 350 : 0;
  const masterBonus = currentLevel === 5 ? 500 : 0;
  const loads = serverStructures.map((server) => server.load);
  const spread = Math.max(...loads) - Math.min(...loads);
  const precisionBonus = currentLevel === 5 && spread <= 10
    ? 200
    : currentLevel === 4 && spread <= 10
      ? 150
      : 0;
  const completionBonus =
    balanceBonus + speedBonus + dynamicBonus + masterBonus + precisionBonus;
  score += completionBonus;
  updateHudScoreAndTimer();

  const earnedStars = calculateEarnedStars(balanceBonus, speedBonus, remainingSeconds);
  levelStars[currentLevel] = Math.max(levelStars[currentLevel] || 0, earnedStars);
  levelBestScores[currentLevel] = Math.max(levelBestScores[currentLevel] || 0, score);
  if (currentLevel === 1) {
    levelTwoUnlocked = true;
  } else if (currentLevel === 2) {
    levelThreeUnlocked = true;
  } else if (currentLevel === 3) {
    levelFourUnlocked = true;
  } else if (currentLevel === 4) {
    levelFiveUnlocked = true;
  }
  saveProgress();
  updateLevelSelectLock();

  const sessionStatus = document.querySelector(".game-screen__session");
  if (sessionStatus) {
    sessionStatus.innerHTML = currentLevel === 1
      ? '<i class="tiny-dot"></i> LEVEL COMPLETE'
      : `<i class="tiny-dot"></i> LEVEL ${currentLevel} COMPLETE`;
  }
  renderStageGuide();
  updateSelectionFeedback();
  const totalBalanceBonus = balanceBonus + precisionBonus;
  const completionMessage = currentLevel === 1
    ? `All five workloads are correctly distributed without overload. You earned ${completionBonus} bonus points (${earnedStars}/3 ★). Level 2 is now unlocked!`
    : currentLevel === 2
      ? `Level 2 complete. All five advanced workloads were distributed across the cluster without exceeding 100% capacity. Final score: ${score} (+${completionBonus} bonus points, ${earnedStars}/3 ★). Level 3 is now unlocked!`
      : currentLevel === 3
        ? `Level 3 complete! All six dynamic workloads were balanced across three shifting waves without overload. Final score: ${score} (+${dynamicBonus} surge, +${balanceBonus} balance, +${speedBonus} speed bonus, ${earnedStars}/3 ★). Level 4 Time Challenge is now unlocked!`
        : currentLevel === 4
          ? `Level 4 Time Challenge complete with ${formatElapsedTime(remainingSeconds)} remaining! Final score: ${score} (+${totalBalanceBonus} balanced distribution, +${speedBonus} time bonus, ${earnedStars}/3 ★). Level 5 Final Master is now unlocked!`
          : `Final Master Challenge complete with ${formatElapsedTime(remainingSeconds)} remaining! Final score: ${score} (+${masterBonus} master, +${totalBalanceBonus} balance, +${speedBonus} time bonus, ${earnedStars}/3 ★).`;
  liveMessage.textContent = `Level complete. ${completionMessage}`;
  spawnCelebrationBursts();
  drawPlayfield(getGameTime());
  showLevelOverlay("complete", completionMessage);
  return true;
}

retryLevelButton.addEventListener("click", () => beginLevel(currentLevel));
replayLevelButton.addEventListener("click", () => beginLevel(currentLevel));
if (overlayLevelSelectButton) {
  overlayLevelSelectButton.addEventListener("click", openLevelSelectScreen);
}
returnHomeButton.addEventListener("click", () => restartButton.click());
if (finishGameButton) {
  finishGameButton.addEventListener("click", () => {
    const totalStars = Object.values(levelStars).reduce((sum, s) => sum + s, 0);
    showLevelOverlay(
      "victory",
      `Congratulations, Cloud Architect! You conquered all five Cloud Balancer levels, earned ${totalStars}/15 ★ across the cluster, and mastered the final overdrive surge with a score of ${score}.`,
    );
  });
}
nextLevelButton.addEventListener("click", () => {
  if (currentLevel === 1) {
    beginLevelTwo();
    return;
  }
  if (currentLevel === 2) {
    beginLevelThree();
    return;
  }
  if (currentLevel === 3) {
    beginLevelFour();
    return;
  }
  if (currentLevel === 4) {
    beginLevelFive();
    return;
  }
  showLevelOverlay(
    "victory",
    "Congratulations! You completed all five Cloud Balancer challenges.",
  );
});

gameCanvas.addEventListener("pointermove", (event) => {
  if (isPaused || levelFinished) {
    return;
  }
  const point = getCanvasPoint(event);
  const nextHoveredServer = serverHitAreas.findIndex(
    (area) =>
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );
  const nextHoveredWorkload = workloadHitAreas.findIndex(
    (area) =>
      area &&
      area.visible &&
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );
  if (nextHoveredServer !== hoveredServer || nextHoveredWorkload !== hoveredWorkload) {
    hoveredServer = nextHoveredServer;
    hoveredWorkload = nextHoveredWorkload;
    gameCanvas.style.cursor =
      nextHoveredServer !== -1 || nextHoveredWorkload !== -1 ? "pointer" : "default";
    drawPlayfield(getGameTime());
  }
});

gameCanvas.addEventListener("pointerleave", () => {
  if (isPaused) {
    return;
  }
  if (hoveredServer !== -1 || hoveredWorkload !== -1) {
    hoveredServer = -1;
    hoveredWorkload = -1;
    gameCanvas.style.cursor = "default";
    drawPlayfield(getGameTime());
  }
});

gameCanvas.addEventListener("click", (event) => {
  if (levelFinished || isPaused) {
    return;
  }
  const point = getCanvasPoint(event);
  const serverIndex = serverHitAreas.findIndex(
    (area) =>
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );
  const workloadIndex = workloadHitAreas.findIndex(
    (area) =>
      area &&
      area.visible &&
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );

  const prioritizeWorkload =
    selectedWorkload === -1 &&
    workloadIndex !== -1 &&
    !workloads[workloadIndex].assigned &&
    currentStages[currentStageIndex]?.workloadIndices.includes(workloadIndex);

  if (serverIndex !== -1 && !prioritizeWorkload) {
    selectedServer = serverIndex;
    const server = serverStructures[serverIndex];
    if (selectedWorkload >= 0) {
      const workload = workloads[selectedWorkload];
      if (workload.assigned) {
        liveMessage.textContent =
          `Assignment error: ${workload.value} is already assigned.`;
        return;
      }
      if (currentLevel === 1 && workload.targetServer !== serverIndex) {
        const hitArea = serverHitAreas[serverIndex];
        const centerX = hitArea ? (hitArea.left + hitArea.right) / 2 : point.x;
        const topY = hitArea ? hitArea.top + 18 : point.y;
        rejectShakeServer = serverIndex;
        rejectShakeUntil = getGameTime() + 420;
        spawnEffectBurst(centerX, topY, "#ff5f78", "reject");
        spawnFloatingFeedback(centerX, topY - 10, "WRONG SERVER", "#ff5f78");
        liveMessage.textContent =
          `Incorrect target. ${workload.value} belongs on Server ${serverStructures[workload.targetServer].id}, ${serverStructures[workload.targetServer].name}. Try again.`;
        playSfx("warning");
        updateSelectionFeedback();
        drawPlayfield(getGameTime());
        return;
      }
      if (server.load >= server.capacity) {
        const hitArea = serverHitAreas[serverIndex];
        const centerX = hitArea ? (hitArea.left + hitArea.right) / 2 : point.x;
        const topY = hitArea ? hitArea.top + 18 : point.y;
        rejectShakeServer = serverIndex;
        rejectShakeUntil = getGameTime() + 520;
        spawnEffectBurst(centerX, topY, "#ff5f78", "reject");
        spawnFloatingFeedback(centerX, topY - 10, "OVERLOAD!", "#ff5f78");
        server.overloaded = true;
        server.warningUntil = getGameTime() + 1800;
        collisionFlashIndex = serverIndex;
        collisionFlashUntil = server.warningUntil;
        const warning =
          `Overload warning: Server ${server.id}, ${server.name} is full.`;
        playSfx("warning");
        updateServerStatus();
        updateSelectionFeedback();
        drawPlayfield(getGameTime());
        failLevel(`${warning} The workload cannot be assigned without exceeding capacity.`);
        return;
      }
      if (server.load + workload.units > server.capacity) {
        const attemptedLoad = server.load + workload.units;
        const hitArea = serverHitAreas[serverIndex];
        const centerX = hitArea ? (hitArea.left + hitArea.right) / 2 : point.x;
        const topY = hitArea ? hitArea.top + 18 : point.y;
        rejectShakeServer = serverIndex;
        rejectShakeUntil = getGameTime() + 520;
        spawnEffectBurst(centerX, topY, "#ff5f78", "reject");
        spawnFloatingFeedback(centerX, topY - 10, "EXCEEDS 100%", "#ff5f78");
        server.overloaded = true;
        server.warningUntil = getGameTime() + 1800;
        collisionFlashIndex = serverIndex;
        collisionFlashUntil = server.warningUntil;
        playSfx("warning");
        updateServerStatus();
        updateSelectionFeedback();
        drawPlayfield(getGameTime());
        failLevel(
          `Overload warning: ${workload.value} would exceed Server ${server.id}, ${server.name} capacity (${attemptedLoad}% needed).`,
        );
        return;
      }
      server.load = Math.min(server.capacity, server.load + workload.units);
      workload.destination = serverIndex;
      workload.assigned = true;
      workload.assignmentStart = getGameTime();
      server.overloaded = server.load >= 100;
      collisionFlashIndex = serverIndex;
      collisionFlashUntil = getGameTime() + (server.overloaded ? 1800 : 700);
      selectedWorkload = -1;
      selectedServer = -1;
      const state =
        server.load >= 100
          ? "MAXIMUM"
          : server.load >= 85
            ? "HIGH LOAD"
            : "NORMAL";
      const earnedPoints = !workload.scoreAwarded ? 100 + workload.units * 5 : 0;
      if (!workload.scoreAwarded) {
        workload.scoreAwarded = true;
        score += earnedPoints;
      }
      const hitArea = serverHitAreas[serverIndex];
      const centerX = hitArea ? (hitArea.left + hitArea.right) / 2 : point.x;
      const topY = hitArea ? hitArea.top + 16 : point.y;
      spawnEffectBurst(centerX, topY, server.load >= 85 ? "#ffd166" : server.accent, "assign");
      spawnFloatingFeedback(
        centerX,
        topY - 8,
        `+${earnedPoints} PTS · +${workload.units}%`,
        server.load >= 85 ? "#ffd166" : "#57e6bf",
      );
      updateHudScoreAndTimer();
      liveMessage.textContent =
        `Success: ${workload.value} assigned to Server ${server.id}, ${server.name}. Capacity is ${server.load} percent (${state}).`;
      updateServerStatus();
      renderStageGuide();
      const outcomeHandled = checkLevelOutcome();
      if (!outcomeHandled) {
        if (server.load >= 85) {
          playSfx("warning");
        } else {
          playSfx("assign");
        }
        checkDynamicCapacityDeadlock();
      }
    } else {
      liveMessage.textContent =
        `Server ${server.id}, ${server.name}, selected. Current load ${server.load} percent.`;
    }
    updateSelectionFeedback();
    drawPlayfield(getGameTime());
    return;
  }

  if (workloadIndex !== -1) {
    if (workloads[workloadIndex].assigned) {
      liveMessage.textContent =
        `Workload ${workloads[workloadIndex].value} is already assigned. Choose a remaining workload.`;
      return;
    }
    const workloadStage = currentStages.findIndex((stage) =>
      stage.workloadIndices.includes(workloadIndex),
    );
    if (workloadStage !== currentStageIndex) {
      const pktArea = workloadHitAreas[workloadIndex];
      const pktX = pktArea ? (pktArea.left + pktArea.right) / 2 : point.x;
      const pktY = pktArea ? (pktArea.top + pktArea.bottom) / 2 : point.y;
      spawnEffectBurst(pktX, pktY, "#ffd166", "reject");
      spawnFloatingFeedback(pktX, pktY - 12, `FINISH STAGE ${currentStageIndex + 1}`, "#ffd166");
      playSfx("warning");
      liveMessage.textContent =
        `Finish Stage ${currentStageIndex + 1} before selecting workloads from a later stage.`;
      drawPlayfield(getGameTime());
      return;
    }
    selectedWorkload = workloadIndex;
    selectedServer = -1;
    const workload = workloads[workloadIndex];
    const pktArea = workloadHitAreas[workloadIndex];
    const pktX = pktArea ? (pktArea.left + pktArea.right) / 2 : point.x;
    const pktY = pktArea ? (pktArea.top + pktArea.bottom) / 2 : point.y;
    spawnEffectBurst(pktX, pktY, workload.accent, "select");
    playSfx("select");
    liveMessage.textContent =
      `Workload ${workload.value} selected. Choose Server 01, Server 02, or Server 03.`;
    updateSelectionFeedback();
    drawPlayfield(getGameTime());
    return;
  }
});
