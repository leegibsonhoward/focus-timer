/**
 * Pomodoro Timer — Step 4 (Real countdown: Work mode only)
 * -------------------------------------------------------
 * Adds a real countdown engine using setInterval:
 * - Start begins counting down from the current remaining time
 * - Pause stops the interval (preserves remaining time)
 * - Reset returns to the configured work duration
 * - On reaching 00:00 the timer stops and shows a completion message
 *
 * NOTE:
 * - Break mode switching is implemented in Step 5.
 * - Settings are disabled while running.
 */

"use strict";

/* -------------------------------------------------------------------------- */
/* DOM references                                                             */
/* -------------------------------------------------------------------------- */

const soundEnabledInput = document.getElementById("soundEnabled");

const modeLabelEl = document.getElementById("modeLabel");
const timeDisplayEl = document.getElementById("timeDisplay");
const statusTextEl = document.getElementById("statusText");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");

const workMinutesInput = document.getElementById("workMinutes");
const breakMinutesInput = document.getElementById("breakMinutes");

const settingsForm = document.getElementById("settingsForm");
const applySettingsBtn = document.getElementById("applySettingsBtn");

/* -------------------------------------------------------------------------- */
/* State                                                                      */
/* -------------------------------------------------------------------------- */
const DEFAULTS = {
    mode: "work",
    workMinutes: 25,
    breakMinutes: 5,
};

const STORAGE_KEYS = {
  workMinutes: "pomodoro.workMinutes",
  breakMinutes: "pomodoro.breakMinutes",
  soundEnabled: "pomodoro.soundEnabled",

};

let state = {
    mode: DEFAULTS.mode, // Step 4 uses only "work"
    status: "idle", // "idle" | "running" | "paused"
    workMinutes: DEFAULTS.workMinutes,
    breakMinutes: DEFAULTS.breakMinutes,

    // Countdown engine:
    remainingSeconds: DEFAULTS.workMinutes * 60,
    statusMessage: "",
    soundEnabled: true
};

let intervalId = null;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function playChime() {
  if (!state.soundEnabled) return;

  // Simple beep using Web Audio API (no external files needed)
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return; // very old browsers

  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.value = 880; // A5
  gain.gain.value = 0.05;

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();

  // short beep
  setTimeout(() => {
    osc.stop();
    ctx.close();
  }, 180);
}

function isTypingInInput() {
  const el = document.activeElement;
  if (!el) return false;
  return el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable;
}

function saveSettingsToStorage() {
  localStorage.setItem(STORAGE_KEYS.workMinutes, String(state.workMinutes));
  localStorage.setItem(STORAGE_KEYS.breakMinutes, String(state.breakMinutes));
  localStorage.setItem(STORAGE_KEYS.soundEnabled, String(state.soundEnabled));

}

function loadSettingsFromStorage() {
  const savedWork = parseInt(localStorage.getItem(STORAGE_KEYS.workMinutes), 10);
  const savedBreak = parseInt(localStorage.getItem(STORAGE_KEYS.breakMinutes), 10);
  const savedSound = localStorage.getItem(STORAGE_KEYS.soundEnabled);

  // default to true if missing
  state.soundEnabled = savedSound === null ? true : savedSound === "true";
  soundEnabledInput.checked = state.soundEnabled;


  // Clamp to keep storage safe even if values were tampered with
  state.workMinutes = clampMinutes(savedWork, 1, 90, DEFAULTS.workMinutes);
  state.breakMinutes = clampMinutes(savedBreak, 1, 30, DEFAULTS.breakMinutes);

  // Sync inputs to loaded settings
  workMinutesInput.value = state.workMinutes;
  breakMinutesInput.value = state.breakMinutes;
}

function readSettingsFromInputs() {
  state.workMinutes = clampMinutes(parseInt(workMinutesInput.value, 10), 1, 90, DEFAULTS.workMinutes);
  state.breakMinutes = clampMinutes(parseInt(breakMinutesInput.value, 10), 1, 30, DEFAULTS.breakMinutes);

  // Keep inputs synced to clamped values
  workMinutesInput.value = state.workMinutes;
  breakMinutesInput.value = state.breakMinutes;
  state.soundEnabled = soundEnabledInput.checked;

}

function applySettings() {
  if (state.status === "running") return;

  readSettingsFromInputs();
  saveSettingsToStorage();

  // If not running, reflect the current mode's duration immediately
  loadDurationForCurrentMode();
  state.statusMessage = "Settings applied.";
  render();
}

function clampMinutes(value, min, max, fallbackValue) {
    if (Number.isNaN(value)) return fallbackValue;
    return Math.min(max, Math.max(min, value));
}

/**
 * Format seconds as mm:ss.
 * Example: 65 -> "01:05"
 */
function formatSeconds(totalSeconds) {
    const safe = Math.max(0, totalSeconds);
    const mm = String(Math.floor(safe / 60)).padStart(2, "0");
    const ss = String(safe % 60).padStart(2, "0");
    return `${mm}:${ss}`;
}

/**
 * Ensure only one interval is running.
 */
function stopInterval() {
    if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
    }
}

/**
 * Update remaining time display + button states.
 */
function render() {
  modeLabelEl.textContent = state.mode === "work" ? "Work" : "Break";
    timeDisplayEl.textContent = formatSeconds(state.remainingSeconds);

    const isRunning = state.status === "running";
    // Start button label adapts to state
  if (state.status === "paused") startBtn.textContent = "Resume";
  else startBtn.textContent = "Start";
    startBtn.disabled = isRunning;
    pauseBtn.disabled = !isRunning;
    resetBtn.disabled = false;

    // Disable settings while running (simple, predictable behavior)
    workMinutesInput.disabled = isRunning;
    breakMinutesInput.disabled = isRunning;

    // Status text is driven by state.statusMessage
  statusTextEl.textContent = state.statusMessage;

  // Default messages (used only if no custom message is set)
  if (!state.statusMessage) {
    if (state.status === "idle") statusTextEl.textContent = "";
    if (state.status === "running") statusTextEl.textContent = "Running…";
    if (state.status === "paused") statusTextEl.textContent = "Paused.";
  }

    // Update tab title while running (nice UX)
  if (state.status === "running") {
    const modeText = state.mode === "work" ? "Work" : "Break";
    document.title = `${formatSeconds(state.remainingSeconds)} • ${modeText}`;
  } else {
    document.title = "Pomodoro Timer";
  }


}

/**
 * Loads the appropriate duration (in seconds) based on the current mode.
 */
function loadDurationForCurrentMode() {
  const minutes = state.mode === "work" ? state.workMinutes : state.breakMinutes;
  state.remainingSeconds = minutes * 60;
}


/* -------------------------------------------------------------------------- */
/* Timer engine                                                               */
/* -------------------------------------------------------------------------- */

function tick() {
    state.remainingSeconds -= 1;

      if (state.remainingSeconds <= 0) {
    state.remainingSeconds = 0;
    stopInterval();
    state.status = "idle";

    // Switch modes when a session completes
    const justFinished = state.mode;
    state.mode = justFinished === "work" ? "break" : "work";

    // Load the next session duration
    loadDurationForCurrentMode();

    // Message about what happened + what's next
    if (justFinished === "work") {
      state.statusMessage = "Work session complete. Time for a break!";
    } else {
      state.statusMessage = "Break complete. Back to work!";
    }
        playChime();


    render();
    return;
  }


    render();
}

function startTimer() {
    if (state.status === "running") return;

    // If timer is at 00:00, reload from work duration before starting
    if (state.remainingSeconds === 0) {
            loadDurationForCurrentMode();
    }

    state.status = "running";
    state.statusMessage = ""; // clear old messages

    stopInterval(); // safety: prevents duplicate intervals
    intervalId = setInterval(tick, 1000);

    render();
}

function pauseTimer() {
    if (state.status !== "running") return;

    stopInterval();
    state.status = "paused";
    state.statusMessage = ""; // clear old messages

    render();
}

function resetTimer() {

    stopInterval();
    state.status = "idle";
    state.mode = "work";
    state.statusMessage = ""; // clear old messages

    // Pull latest settings (only editable when not running anyway)
    readSettingsFromInputs();

    // Reset should reload the current mode's duration
    loadDurationForCurrentMode();

    render();
}

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */

soundEnabledInput.addEventListener("change", () => {
  if (state.status === "running") return;
  applySettings(); // reads checkbox + saves it
});

document.addEventListener("keydown", (e) => {
  if (isTypingInInput()) return;

  // Space toggles start/pause
  if (e.code === "Space") {
    e.preventDefault();
    if (state.status === "running") pauseTimer();
    else startTimer();
  }

  // R resets
  if (e.key.toLowerCase() === "r") {
    resetTimer();
  }
});

startBtn.addEventListener("click", startTimer);
pauseBtn.addEventListener("click", pauseTimer);
resetBtn.addEventListener("click", resetTimer);

workMinutesInput.addEventListener("change", () => {
    if (state.status === "running") return;
    applySettings();
});

breakMinutesInput.addEventListener("change", () => {
    if (state.status === "running") return;
    applySettings();
});

settingsForm.addEventListener("submit", (e) => {
  e.preventDefault(); // prevents page refresh on Enter
  applySettings();
});

/* -------------------------------------------------------------------------- */
/* Init                                                                       */
/* -------------------------------------------------------------------------- */
(function init() {
    loadSettingsFromStorage();
    loadDurationForCurrentMode();
    render();
})();
