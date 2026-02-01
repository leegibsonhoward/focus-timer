/**
 * Pomodoro Timer — Step 3 (UI state only)
 * --------------------------------------
 * Goal: Make controls feel real BEFORE implementing the countdown engine.
 * - Start: enters "running" state
 * - Pause: enters "paused" state
 * - Reset: returns to default "idle" state
 *
 * NOTE: No timer interval yet. The display stays at the default work time.
 */

"use strict";

/* -------------------------------------------------------------------------- */
/* DOM references                                                             */
/* -------------------------------------------------------------------------- */
const modeLabelEl = document.getElementById("modeLabel");
const timeDisplayEl = document.getElementById("timeDisplay");
const statusTextEl = document.getElementById("statusText");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");

const workMinutesInput = document.getElementById("workMinutes");
const breakMinutesInput = document.getElementById("breakMinutes");

/* -------------------------------------------------------------------------- */
/* State                                                                      */
/* -------------------------------------------------------------------------- */
const DEFAULTS = {
  mode: "work",
  workMinutes: 25,
  breakMinutes: 5,
};

let state = {
  mode: DEFAULTS.mode, // "work" | "break" (break is added in a later step)
  status: "idle", // "idle" | "running" | "paused"
  workMinutes: DEFAULTS.workMinutes,
  breakMinutes: DEFAULTS.breakMinutes,
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Formats minutes as a mm:ss string (e.g., 25 -> "25:00")
 * For Step 3 we only need minute display.
 */
function formatMinutes(minutes) {
  const mm = String(minutes).padStart(2, "0");
  return `${mm}:00`;
}

/**
 * Updates the UI to reflect current state.
 * This ensures buttons and labels are always consistent.
 */
function render() {
  // Mode label
  modeLabelEl.textContent = state.mode === "work" ? "Work" : "Break";

  // Display is not counting down yet; show current work minutes.
  // In Step 4 we'll render remaining seconds instead.
  timeDisplayEl.textContent = formatMinutes(state.workMinutes);

  // Button enable/disable rules
  const isRunning = state.status === "running";
  const isPaused = state.status === "paused";

  startBtn.disabled = isRunning; // can start when idle or paused
  pauseBtn.disabled = !isRunning; // can pause only while running
  resetBtn.disabled = false; // always available

  // Settings: disable while running (simple rule; refined later)
  const settingsDisabled = isRunning;
  workMinutesInput.disabled = settingsDisabled;
  breakMinutesInput.disabled = settingsDisabled;

  // Status messaging
  if (state.status === "idle") statusTextEl.textContent = "";
  if (state.status === "running") statusTextEl.textContent = "Running…";
  if (state.status === "paused") statusTextEl.textContent = "Paused.";
}

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */

startBtn.addEventListener("click", () => {
  // In Step 4 this will also start the countdown interval.
  state.status = "running";
  render();
});

pauseBtn.addEventListener("click", () => {
  // In Step 4 this will pause the countdown interval.
  state.status = "paused";
  render();
});

resetBtn.addEventListener("click", () => {
  // In Step 4 this will also reset remaining time.
  state.status = "idle";
  state.mode = DEFAULTS.mode;

  // Pull settings from inputs (if user changed them while not running)
  state.workMinutes = clampMinutes(parseInt(workMinutesInput.value, 10), 1, 90, DEFAULTS.workMinutes);
  state.breakMinutes = clampMinutes(parseInt(breakMinutesInput.value, 10), 1, 30, DEFAULTS.breakMinutes);

  // Sync inputs (in case they were blank or invalid)
  workMinutesInput.value = state.workMinutes;
  breakMinutesInput.value = state.breakMinutes;

  render();
});

/**
 * Keep state in sync when user changes duration inputs.
 * For Step 3 we apply immediately only when not running.
 */
workMinutesInput.addEventListener("change", () => {
  if (state.status === "running") return;

  state.workMinutes = clampMinutes(parseInt(workMinutesInput.value, 10), 1, 90, DEFAULTS.workMinutes);
  workMinutesInput.value = state.workMinutes;
  render();
});

breakMinutesInput.addEventListener("change", () => {
  if (state.status === "running") return;

  state.breakMinutes = clampMinutes(parseInt(breakMinutesInput.value, 10), 1, 30, DEFAULTS.breakMinutes);
  breakMinutesInput.value = state.breakMinutes;
  // We don't show break time yet, but we keep the value ready.
  render();
});

/* -------------------------------------------------------------------------- */
/* Validation                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Clamps a numeric minute value into a range.
 * Falls back to fallbackValue if the input is NaN.
 */
function clampMinutes(value, min, max, fallbackValue) {
  if (Number.isNaN(value)) return fallbackValue;
  return Math.min(max, Math.max(min, value));
}

/* -------------------------------------------------------------------------- */
/* Init                                                                        */
/* -------------------------------------------------------------------------- */
(function init() {
  // Initialize inputs
  workMinutesInput.value = state.workMinutes;
  breakMinutesInput.value = state.breakMinutes;

  render();
})();
