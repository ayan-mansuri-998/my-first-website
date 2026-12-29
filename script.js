/* ==========================================================================
   Ayan Mansuri — 3D Character Idol Portfolio (script.js)
   Phase 5: 60-120fps direct GPU-composited engine & mobile smoothness pass.
   Zero dependencies, pure ES6 IIFE, strict mode, all DOM queries guarded.
   ========================================================================== */

(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Progressive Enhancement & Helpers
     ------------------------------------------------------------------------ */
  const root = document.documentElement;
  root.classList.add("js-enabled");

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  const mobileQuery = window.matchMedia
    ? window.matchMedia("(max-width: 860px)")
    : null;

  const prefersReducedMotion = () =>
    Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  const isMobileView = () =>
    mobileQuery ? mobileQuery.matches : window.innerWidth <= 860;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const wrapDeg = (deg) => ((deg % 360) + 360) % 360;
  const shortestDeltaDeg = (from, to) => {
    const diff = wrapDeg(to - from);
    return diff > 180 ? diff - 360 : diff;
  };

  // Cache last written style strings per element so unchanged values skip DOM writes.
  function setTransform(el, value, cache, key) {
    if (!el || cache[key] === value) return;
    cache[key] = value;
    el.style.transform = value;
  }

  function setOpacity(el, value, cache, key) {
    if (!el || cache[key] === value) return;
    cache[key] = value;
    el.style.opacity = value;
  }

  /* ------------------------------------------------------------------------
     2. Defaults, Studio Palettes & Safe localStorage Persistence
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = "ayan-3d-idol-prefs";
  const VALID_THEMES = new Set(["dark", "light"]);
  const VALID_ACCENTS = new Set(["crimson", "amber", "steel", "blush"]);
  const VALID_STAGE_BGS = new Set(["crimson", "cream", "navy", "amber"]);
  const VALID_SHOTS = new Set(["full", "close", "low"]);

  const ACCENT_FALLBACKS = {
    crimson: { dark: "#d94f43", light: "#b83a30" },
    amber: { dark: "#d69b5c", light: "#a86e2e" },
    steel: { dark: "#7cb2c4", light: "#3f7487" },
    blush: { dark: "#de9aa5", light: "#a85d6b" },
  };

  const STAGE_PARTICLE_RGB = {
    crimson: { primary: "253, 246, 238", secondary: "255, 198, 192" },
    cream: { primary: "36, 30, 34", secondary: "184, 74, 58" },
    navy: { primary: "242, 238, 232", secondary: "134, 186, 214" },
    amber: { primary: "255, 246, 230", secondary: "255, 214, 166" },
  };

  const DEFAULTS = Object.freeze({
    name: "Ayan Mansuri",
    tagline: "Creative Builder & Aspiring Web Developer",
    location: "India",
    handle: "@ayan-mansuri-998",
    focus: "Frontend & 3D Web",
    learning: "HTML, CSS, JS & 3D UI",
    status: "Open to learning & collabs",
    theme: "dark",
    accent: "crimson",
    stageBg: "crimson",
  });

  function loadPrefs() {
    const initial = { ...DEFAULTS };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return initial;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return initial;

      return {
        name: typeof parsed.name === "string" ? parsed.name : initial.name,
        tagline:
          typeof parsed.tagline === "string" ? parsed.tagline : initial.tagline,
        location:
          typeof parsed.location === "string"
            ? parsed.location
            : initial.location,
        handle:
          typeof parsed.handle === "string" ? parsed.handle : initial.handle,
        focus: typeof parsed.focus === "string" ? parsed.focus : initial.focus,
        learning:
          typeof parsed.learning === "string"
            ? parsed.learning
            : initial.learning,
        status:
          typeof parsed.status === "string" ? parsed.status : initial.status,
        theme: VALID_THEMES.has(parsed.theme) ? parsed.theme : initial.theme,
        accent: VALID_ACCENTS.has(parsed.accent)
          ? parsed.accent
          : initial.accent,
        stageBg: VALID_STAGE_BGS.has(parsed.stageBg)
          ? parsed.stageBg
          : initial.stageBg,
      };
    } catch {
      return initial;
    }
  }

  function savePrefs(prefs) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors (private mode / quota).
    }
  }

  function clearPrefs() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }

  const state = loadPrefs();

  function getDisplayText(value, fallback) {
    const trimmed = typeof value === "string" ? value.trim() : "";
    return trimmed || fallback;
  }

  /* ------------------------------------------------------------------------
     Helper: Toast Notification (#toast)
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById("toast");
  let toastHideTimer = null;
  let toastRemoveTimer = null;

  function showToast(message, duration = 3200) {
    if (!toastEl) return;

    window.clearTimeout(toastHideTimer);
    window.clearTimeout(toastRemoveTimer);

    toastEl.textContent = message;
    toastEl.hidden = false;

    window.requestAnimationFrame(() => {
      toastEl.classList.add("is-visible");
    });

    toastHideTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
      if (prefersReducedMotion()) {
        toastEl.hidden = true;
      } else {
        toastRemoveTimer = window.setTimeout(() => {
          toastEl.hidden = true;
        }, 260);
      }
    }, duration);
  }

  /* ------------------------------------------------------------------------
     3. Theme Toggle, Accent Picker & Cyclorama Studio Colorways
     ------------------------------------------------------------------------ */
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeLabelEl = themeToggleBtn
    ? themeToggleBtn.querySelector(".theme-label")
    : null;
  const accentButtons = Array.from(
    document.querySelectorAll(".accent-swatch, [data-accent-choice]")
  );
  const stageBgButtons = Array.from(
    document.querySelectorAll("[data-stage-bg-choice]")
  );

  let activeStageBg = state.stageBg;

  function applyTheme(theme) {
    const safeTheme = VALID_THEMES.has(theme) ? theme : DEFAULTS.theme;
    state.theme = safeTheme;
    root.setAttribute("data-theme", safeTheme);

    if (themeToggleBtn) {
      const isLight = safeTheme === "light";
      themeToggleBtn.setAttribute("aria-pressed", String(isLight));
      themeToggleBtn.setAttribute(
        "aria-label",
        isLight ? "Switch to dark mode" : "Switch to light mode"
      );
    }

    if (themeLabelEl) {
      themeLabelEl.textContent = safeTheme === "dark" ? "Light" : "Dark";
    }
  }

  function applyAccent(accent) {
    const safeAccent = VALID_ACCENTS.has(accent) ? accent : DEFAULTS.accent;
    state.accent = safeAccent;
    root.setAttribute("data-accent", safeAccent);

    accentButtons.forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.accentChoice === safeAccent)
      );
    });
  }

  function applyStageBg(bg, { persist = false } = {}) {
    const safeBg = VALID_STAGE_BGS.has(bg) ? bg : DEFAULTS.stageBg;
    activeStageBg = safeBg;
    root.setAttribute("data-stage-bg", safeBg);

    stageBgButtons.forEach((btn) => {
      const isActive = btn.dataset.stageBgChoice === safeBg;
      btn.setAttribute("aria-pressed", String(isActive));
      btn.classList.toggle("is-active", isActive);
    });

    if (persist) {
      state.stageBg = safeBg;
      savePrefs(state);
    }
  }

  /* ------------------------------------------------------------------------
     4. Live Personalizer & CSS Preview
     ------------------------------------------------------------------------ */
  const customizeForm = document.getElementById("customize-form");
  const inputName = document.getElementById("input-name");
  const inputTagline = document.getElementById("input-tagline");
  const inputLocation = document.getElementById("input-location");
  const inputHandle = document.getElementById("input-handle");
  const inputFocus = document.getElementById("input-focus");
  const inputStatus = document.getElementById("input-status");
  const resetSiteBtn = document.getElementById("reset-site");
  const liveCssPreview = document.getElementById("live-css-preview");
  const githubLink = document.getElementById("github-link");

  const ownerNameEls = document.querySelectorAll("[data-owner-name]");
  const ownerTaglineEls = document.querySelectorAll("[data-owner-tagline]");
  const ownerLocationEls = document.querySelectorAll("[data-owner-location]");
  const ownerHandleEls = document.querySelectorAll("[data-owner-handle]");
  const ownerFocusEls = document.querySelectorAll("[data-owner-focus]");
  const ownerLearningEls = document.querySelectorAll("[data-owner-learning]");
  const ownerStatusEls = document.querySelectorAll("[data-owner-status]");

  function sanitizeGithubHandle(raw) {
    return raw.replace(/^@+/, "").replace(/[^a-zA-Z0-9-]/g, "");
  }

  function updateLivePreview() {
    if (!liveCssPreview) return;

    const displayName = getDisplayText(state.name, DEFAULTS.name);
    const displayHandle = getDisplayText(state.handle, DEFAULTS.handle);
    const computedAccent = window
      .getComputedStyle(root)
      .getPropertyValue("--accent")
      .trim();
    const fallbackAccent =
      (ACCENT_FALLBACKS[state.accent] &&
        ACCENT_FALLBACKS[state.accent][state.theme]) ||
      ACCENT_FALLBACKS.crimson.dark;
    const accentValue = computedAccent || fallbackAccent;

    liveCssPreview.textContent = [
      `/* Personalized for ${displayName} (${displayHandle}) */`,
      `<html data-theme="${state.theme}"`,
      `      data-accent="${state.accent}"`,
      `      data-stage-bg="${activeStageBg}">`,
      ``,
      `:root { --accent: ${accentValue}; }`,
      ``,
      `// document.title = "${displayName} — 3D Idol Portfolio";`,
    ].join("\n");
  }

  function applyOwnerDetails() {
    const displayName = getDisplayText(state.name, DEFAULTS.name);
    const displayTagline = getDisplayText(state.tagline, DEFAULTS.tagline);
    const displayLocation = getDisplayText(state.location, DEFAULTS.location);
    const displayHandle = getDisplayText(state.handle, DEFAULTS.handle);
    const displayFocus = getDisplayText(state.focus, DEFAULTS.focus);
    const displayLearning = getDisplayText(state.learning, DEFAULTS.learning);
    const displayStatus = getDisplayText(state.status, DEFAULTS.status);

    ownerNameEls.forEach((el) => {
      el.textContent = displayName;
    });
    ownerTaglineEls.forEach((el) => {
      el.textContent = displayTagline;
    });
    ownerLocationEls.forEach((el) => {
      el.textContent = displayLocation;
    });
    ownerHandleEls.forEach((el) => {
      el.textContent = displayHandle;
    });
    ownerFocusEls.forEach((el) => {
      el.textContent = displayFocus;
    });
    ownerLearningEls.forEach((el) => {
      el.textContent = displayLearning;
    });
    ownerStatusEls.forEach((el) => {
      el.textContent = displayStatus;
    });

    if (githubLink) {
      const cleaned = sanitizeGithubHandle(displayHandle) || "ayan-mansuri-998";
      githubLink.setAttribute("href", `https://github.com/${cleaned}`);
    }

    document.title = `${displayName} — 3D Idol Portfolio`;
  }

  function syncCustomizerInputs() {
    if (inputName) inputName.value = state.name;
    if (inputTagline) inputTagline.value = state.tagline;
    if (inputLocation) inputLocation.value = state.location;
    if (inputHandle) inputHandle.value = state.handle;
    if (inputFocus) inputFocus.value = state.focus;
    if (inputStatus) inputStatus.value = state.status;
  }

  applyTheme(state.theme);
  applyAccent(state.accent);
  applyStageBg(state.stageBg, { persist: false });
  applyOwnerDetails();
  syncCustomizerInputs();
  updateLivePreview();

  /* ------------------------------------------------------------------------
     5. Direct GPU-Composited 3D Character Engine & Showreel Player
     ------------------------------------------------------------------------ */
  const ANGLES = [
    { name: "front", deg: 0 },
    { name: "right", deg: 40 },
    { name: "side-right", deg: 90 },
    { name: "back-right", deg: 140 },
    { name: "back", deg: 180 },
    { name: "back-left", deg: 220 },
    { name: "side-left", deg: 270 },
    { name: "left", deg: 320 },
  ];
  const ANGLE_MAP = Object.fromEntries(ANGLES.map((a) => [a.name, a.deg]));

  // Responsive camera shot framing (applied ONLY to .idol-camera — never doubled on #idol-rig!)
  const SHOTS_DESKTOP = {
    full: { scale: 1.0, y: 0 },
    close: { scale: 1.52, y: 20 },
    low: { scale: 1.78, y: -32 },
  };
  const SHOTS_MOBILE = {
    full: { scale: 1.0, y: 0 },
    close: { scale: 1.38, y: 16 },
    low: { scale: 1.48, y: -22 },
  };

  function getShotTarget(shotName) {
    const table = isMobileView() ? SHOTS_MOBILE : SHOTS_DESKTOP;
    return table[shotName] || table.full;
  }

  // Curated 6-beat cinematic showreel (16.8s total, ~2.8s per beat)
  const BEAT_DURATION_SEC = 2.8;
  const REEL_BEATS = [
    { bg: "crimson", shot: "full", pose: "turntable", yaw: 0 },
    { bg: "cream", shot: "full", pose: "crossed", yaw: 0 },
    { bg: "navy", shot: "full", pose: "turntable", spinFrom: 0, spinTo: 180 },
    { bg: "crimson", shot: "close", pose: "turntable", yaw: 0 },
    { bg: "amber", shot: "low", pose: "turntable", yaw: 40 },
    { bg: "navy", shot: "full", pose: "turntable", yaw: 270 },
  ];
  const REEL_TOTAL_SEC = REEL_BEATS.length * BEAT_DURATION_SEC;

  const stageSection = document.getElementById("stage");
  const idolStage = document.getElementById("idol-stage");
  const idolCamera = document.querySelector(".idol-camera");
  const idolRig = document.getElementById("idol-rig");
  const idolFigure = document.getElementById("idol-figure");
  const idolShadow = document.querySelector(".idol-shadow");
  const idolCastShadow = document.getElementById("idol-cast-shadow");
  const stageHalo = document.querySelector(".stage-halo");
  const idolSheen = document.querySelector(".idol-sheen");
  const floorRipple =
    document.getElementById("floor-ripple") ||
    document.getElementById("pedestal-ripple");
  const floatIdentity = document.querySelector(".float-identity");
  const floatDetails = document.querySelector(".float-details");
  const stageSignature = document.getElementById("stage-signature");

  const turntableImgs = Array.from(
    document.querySelectorAll(".idol-img[data-angle]")
  );
  const crossedPoseImg = document.querySelector(
    '.idol-img[data-pose-frame="crossed"]'
  );
  const poseToggleBtn = document.getElementById("pose-toggle");
  const shotButtons = Array.from(document.querySelectorAll("[data-set-shot]"));
  const angleButtons = Array.from(
    document.querySelectorAll("[data-set-angle]")
  );
  const angleSpinBtn = document.getElementById("angle-spin");
  const motionToggleBtn = document.getElementById("motion-toggle");
  const angleReadout = document.getElementById("angle-readout");
  const jumpAngleButtons = Array.from(
    document.querySelectorAll("[data-jump-angle]")
  );
  const jumpPoseButtons = Array.from(
    document.querySelectorAll("[data-jump-pose]")
  );
  const particlesCanvas = document.getElementById("stage-particles");

  const reelToggleBtn = document.getElementById("reel-toggle");
  const reelTrack = document.getElementById("reel-track");
  const reelProgress = document.getElementById("reel-progress");
  const reelLabelEl = reelToggleBtn
    ? reelToggleBtn.querySelector(".reel-label")
    : null;

  // String write cache for GPU transforms/opacities
  const styleCache = Object.create(null);

  // Physics & animation state
  let yaw = 0;
  let yawVel = 0;
  let targetYaw = null;
  let activeAngleName = "";
  let lastReadoutText = "";

  let pose = "turntable";
  let shot = "full";
  let camScale = 1.0;
  let camY = 0;

  let isSpinning = false;
  const SPIN_DEG_PER_SEC = 52;

  let reelPlaying = !prefersReducedMotion();
  let reelElapsed = 0;
  let currentBeatIdx = -1;
  let lastReelWidth = "";
  let lastReelAria = "";

  // 1:1 finger drag displacement & spring return
  let dragTargetX = 0;
  let dragTargetY = 0;
  let dragX = 0;
  let dragY = 0;
  let isDragging = false;

  // Tap hop bounce spring
  let hopY = 0;
  let hopVel = 0;

  // Parallax & light offset (unitless -1..1 for GPU-translated halo)
  let parallaxTargetX = 0;
  let parallaxTargetY = 0;
  let parallaxX = 0;
  let parallaxY = 0;
  let lightTargetX = -0.35; // gentle upper-left key light bias
  let lightTargetY = -0.32;
  let lightX = -0.35;
  let lightY = -0.32;
  let pointerStageX = null;
  let pointerStageY = null;

  // Gyroscope tilt state
  let gyroActive = false;
  let gyroSensorConfirmed = false;
  let gyroCheckTimer = null;
  let gyroTargetRotX = 0;
  let gyroTargetRotY = 0;
  let gyroRotX = 0;
  let gyroRotY = 0;

  // Loop lifecycle
  let mainRaf = null;
  let lastTimestamp = 0;
  let simTime = 0;
  let stageInView = true;

  // Particles
  let dustMotes = [];
  let canvasWidth = 0;
  let canvasHeight = 0;

  function findNearestAngle(deg) {
    const wrapped = wrapDeg(deg);
    let best = ANGLES[0];
    let bestDist = Infinity;
    for (let i = 0; i < ANGLES.length; i += 1) {
      const dist = Math.abs(shortestDeltaDeg(wrapped, ANGLES[i].deg));
      if (dist < bestDist) {
        bestDist = dist;
        best = ANGLES[i];
      }
    }
    return best;
  }

  function applyPoseUI() {
    root.setAttribute("data-pose", pose);

    if (poseToggleBtn) {
      const isCrossed = pose === "crossed";
      poseToggleBtn.setAttribute("aria-pressed", String(isCrossed));
      poseToggleBtn.classList.toggle("is-active", isCrossed);
    }

    if (pose === "crossed" && crossedPoseImg) {
      turntableImgs.forEach((img) => img.classList.remove("is-active"));
      crossedPoseImg.classList.add("is-active");
    } else {
      if (crossedPoseImg) crossedPoseImg.classList.remove("is-active");
      const nearest = findNearestAngle(yaw);
      activeAngleName = nearest.name;
      turntableImgs.forEach((img) => {
        img.classList.toggle("is-active", img.dataset.angle === nearest.name);
      });
    }
  }

  function setPose(nextPose) {
    pose = nextPose === "crossed" && crossedPoseImg ? "crossed" : "turntable";
    applyPoseUI();
    syncAngleUI(true);
  }

  function applyShotUI() {
    root.setAttribute("data-shot", shot);
    shotButtons.forEach((btn) => {
      const isActive = btn.dataset.setShot === shot;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function writeCameraTransform() {
    // Camera zoom lives ONLY on .idol-camera — never duplicated on #idol-rig!
    setTransform(
      idolCamera,
      `translate3d(0, ${camY.toFixed(2)}%, 0) scale(${camScale.toFixed(4)})`,
      styleCache,
      "cam"
    );
  }

  function setShot(nextShot, { instant = false } = {}) {
    if (!VALID_SHOTS.has(nextShot)) return;
    shot = nextShot;
    applyShotUI();
    if (instant || prefersReducedMotion()) {
      const target = getShotTarget(shot);
      camScale = target.scale;
      camY = target.y;
      writeCameraTransform();
    }
  }

  function syncAngleUI(force = false) {
    const nearest = findNearestAngle(yaw);

    if (pose === "turntable" && (force || nearest.name !== activeAngleName)) {
      activeAngleName = nearest.name;
      turntableImgs.forEach((img) => {
        img.classList.toggle("is-active", img.dataset.angle === nearest.name);
      });
      angleButtons.forEach((btn) => {
        const isActive = btn.dataset.setAngle === nearest.name;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });
    } else if (pose === "crossed" && force) {
      angleButtons.forEach((btn) => {
        btn.classList.remove("is-active");
        btn.setAttribute("aria-pressed", "false");
      });
    }

    if (angleReadout) {
      const rounded = Math.round(wrapDeg(yaw)) % 360;
      const text = pose === "crossed" ? "Pose" : `${rounded}°`;
      if (force || text !== lastReadoutText) {
        lastReadoutText = text;
        angleReadout.textContent = text;
      }
    }
  }

  function updateSpinButtonUI() {
    if (!angleSpinBtn) return;
    angleSpinBtn.setAttribute("aria-pressed", String(isSpinning));
    angleSpinBtn.classList.toggle("is-active", isSpinning);
    const labelSpan = angleSpinBtn.querySelector(".spin-label");
    if (labelSpan) {
      labelSpan.textContent = isSpinning ? "Stop" : "Spin";
    } else {
      angleSpinBtn.textContent = isSpinning ? "Stop" : "Spin";
    }
  }

  function setSpinning(next) {
    isSpinning = Boolean(next);
    if (isSpinning) {
      if (pose !== "turntable") setPose("turntable");
      targetYaw = null;
      yawVel = 0;
    }
    updateSpinButtonUI();
  }

  function easeToAngle(angleName, { stopSpin = true } = {}) {
    if (!Object.prototype.hasOwnProperty.call(ANGLE_MAP, angleName)) return;
    if (stopSpin) setSpinning(false);
    if (pose !== "turntable") setPose("turntable");
    yawVel = 0;
    const goal = ANGLE_MAP[angleName];
    if (prefersReducedMotion()) {
      yaw = goal;
      targetYaw = null;
      syncAngleUI(true);
    } else {
      targetYaw = goal;
    }
  }

  function stepAngle(delta) {
    setSpinning(false);
    if (pose !== "turntable") setPose("turntable");
    const base = targetYaw !== null ? targetYaw : yaw;
    const current = findNearestAngle(base);
    const idx = ANGLES.findIndex((a) => a.name === current.name);
    const nextIdx = (idx + delta + ANGLES.length * 4) % ANGLES.length;
    easeToAngle(ANGLES[nextIdx].name, { stopSpin: true });
  }

  /* --- Showreel UI & Beat Application --- */
  function updateReelButtonUI() {
    if (!reelToggleBtn) return;
    reelToggleBtn.setAttribute("aria-pressed", String(reelPlaying));
    reelToggleBtn.setAttribute(
      "aria-label",
      reelPlaying ? "Pause showreel" : "Play showreel"
    );
    reelToggleBtn.classList.toggle("is-playing", reelPlaying);
    if (reelLabelEl) {
      reelLabelEl.textContent = reelPlaying ? "Pause" : "Play";
    }
  }

  function updateReelProgressUI() {
    const pct = clamp((reelElapsed / REEL_TOTAL_SEC) * 100, 0, 100);
    const widthStr = `${pct.toFixed(2)}%`;
    if (reelProgress && widthStr !== lastReelWidth) {
      lastReelWidth = widthStr;
      reelProgress.style.width = widthStr;
    }
    const ariaStr = String(Math.round(pct));
    if (reelTrack && ariaStr !== lastReelAria) {
      lastReelAria = ariaStr;
      reelTrack.setAttribute("aria-valuenow", ariaStr);
    }
  }

  function applyReelBeat(index, { instantYaw = false } = {}) {
    const beat = REEL_BEATS[index];
    if (!beat) return;
    currentBeatIdx = index;

    applyStageBg(beat.bg, { persist: false });
    setShot(beat.shot);
    setPose(beat.pose);
    updateLivePreview();

    if (typeof beat.spinTo === "number") {
      targetYaw = null;
      yawVel = 0;
      if (instantYaw) yaw = beat.spinFrom || 0;
    } else if (typeof beat.yaw === "number") {
      if (instantYaw || prefersReducedMotion()) {
        yaw = beat.yaw;
        targetYaw = null;
      } else {
        targetYaw = beat.yaw;
      }
    }
    syncAngleUI(true);
  }

  function pauseReel() {
    if (!reelPlaying) return;
    reelPlaying = false;
    updateReelButtonUI();
  }

  function playReel() {
    if (prefersReducedMotion()) {
      showToast("Showreel autoplay is paused when Reduced Motion is enabled.");
      return;
    }
    setSpinning(false);
    reelPlaying = true;
    updateReelButtonUI();
    if (currentBeatIdx < 0) applyReelBeat(0);
    startLoop();
  }

  /* --- Tap Hop & Floor Ripple --- */
  let rippleResetTimer = null;
  function triggerFloorRipple() {
    if (!floorRipple || prefersReducedMotion()) return;
    window.clearTimeout(rippleResetTimer);
    floorRipple.classList.remove("is-rippling");
    void floorRipple.offsetWidth;
    floorRipple.classList.add("is-rippling");
    rippleResetTimer = window.setTimeout(() => {
      floorRipple.classList.remove("is-rippling");
    }, 900);
  }

  function triggerTapHop() {
    if (!prefersReducedMotion()) {
      hopVel = -140;
    }
    triggerFloorRipple();
  }

  /* --- Interactive Ambient Dust Motes (14 on mobile, 32 on desktop) --- */
  function createDustMote(w, h) {
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.07 - Math.random() * 0.2,
      ox: 0,
      oy: 0,
      alpha: 0.14 + Math.random() * 0.26,
      isSecondary: Math.random() < 0.36,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.008 + Math.random() * 0.012,
    };
  }

  function getDesiredParticleCount() {
    return isMobileView() ? 14 : 32;
  }

  function resizeParticlesCanvas() {
    if (!particlesCanvas || !stageSection) return;
    const rect = stageSection.getBoundingClientRect();
    canvasWidth = Math.max(1, rect.width);
    canvasHeight = Math.max(1, rect.height);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    particlesCanvas.width = Math.round(canvasWidth * dpr);
    particlesCanvas.height = Math.round(canvasHeight * dpr);

    const ctx = particlesCanvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const desired = getDesiredParticleCount();
    if (dustMotes.length !== desired) {
      dustMotes = Array.from({ length: desired }, () =>
        createDustMote(canvasWidth, canvasHeight)
      );
    } else {
      dustMotes.forEach((m) => {
        if (m.x > canvasWidth) m.x = Math.random() * canvasWidth;
        if (m.y > canvasHeight) m.y = Math.random() * canvasHeight;
      });
    }
  }

  function renderParticles(dtFrames) {
    if (!particlesCanvas || prefersReducedMotion()) return;
    const ctx = particlesCanvas.getContext("2d");
    if (!ctx || canvasWidth <= 0 || canvasHeight <= 0) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const palette =
      STAGE_PARTICLE_RGB[activeStageBg] || STAGE_PARTICLE_RGB.crimson;
    const damp = Math.pow(0.92, dtFrames);

    for (let i = 0; i < dustMotes.length; i += 1) {
      const m = dustMotes[i];

      if (pointerStageX !== null && pointerStageY !== null) {
        const dx = m.x - pointerStageX;
        const dy = m.y - pointerStageY;
        const distSq = dx * dx + dy * dy;
        const radius = 110;
        if (distSq > 4 && distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          const push = (1 - dist / radius) * 0.4 * dtFrames;
          m.ox += (dx / dist) * push - (dy / dist) * push * 0.3;
          m.oy += (dy / dist) * push + (dx / dist) * push * 0.3;
        }
      }

      m.ox *= damp;
      m.oy *= damp;

      m.x += (m.vx + m.ox) * dtFrames;
      m.y += (m.vy + m.oy) * dtFrames;
      m.phase += m.twinkleSpeed * dtFrames;

      if (m.y < -10) {
        m.y = canvasHeight + 10;
        m.x = Math.random() * canvasWidth;
      }
      if (m.x < -10) m.x = canvasWidth + 10;
      if (m.x > canvasWidth + 10) m.x = -10;

      const twinkle = 0.62 + 0.38 * Math.sin(m.phase);
      const alpha = Math.min(0.4, m.alpha * twinkle);
      const rgb = m.isSecondary ? palette.secondary : palette.primary;

      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }
  }

  /* --- Direct GPU Transform Helpers --- */
  function writeShadowTransforms(rigX, rigY) {
    const liftNorm = clamp(-rigY / 28, -0.5, 1.3);
    const contactScale = clamp(1 - liftNorm * 0.14, 0.72, 1.12);
    const contactOpacity = clamp(0.68 - liftNorm * 0.22, 0.24, 0.84);
    const castScale = clamp(1 - liftNorm * 0.1, 0.78, 1.16);
    const castOpacity = clamp(contactOpacity * 0.86, 0.18, 0.74);

    setTransform(
      idolShadow,
      `translate3d(calc(-50% + ${(rigX * 0.68).toFixed(1)}px), 0, 0) scale(${contactScale.toFixed(3)})`,
      styleCache,
      "shadowT"
    );
    setOpacity(idolShadow, contactOpacity.toFixed(3), styleCache, "shadowO");

    setTransform(
      idolCastShadow,
      `translate3d(calc(-24% + ${(rigX * 0.9).toFixed(1)}px), 0, 0) skewX(-30deg) scale(${castScale.toFixed(3)})`,
      styleCache,
      "castT"
    );
    setOpacity(idolCastShadow, castOpacity.toFixed(3), styleCache, "castO");
  }

  function applyReducedMotionStaticFrame() {
    const target = getShotTarget(shot);
    camScale = target.scale;
    camY = target.y;
    writeCameraTransform();
    setTransform(idolRig, "translate3d(0px, 0px, 0)", styleCache, "rig");
    writeShadowTransforms(0, 0);
    setTransform(floatIdentity, "translate3d(0px, 0px, 0)", styleCache, "fId");
    setTransform(floatDetails, "translate3d(0px, 0px, 0)", styleCache, "fDet");
    setTransform(
      stageHalo,
      "translate3d(-50%, -50%, 0)",
      styleCache,
      "halo"
    );
    setTransform(
      stageSignature,
      `translate3d(-50%, 0, 0) rotate(${isMobileView() ? -2 : -5}deg)`,
      styleCache,
      "sig"
    );
    if (particlesCanvas) {
      const ctx = particlesCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, particlesCanvas.width, particlesCanvas.height);
    }
    syncAngleUI(true);
    updateReelProgressUI();
  }

  /* --- Unified 60-120fps GPU Physics & Showreel Loop --- */
  function tick(timestamp) {
    mainRaf = null;
    if (document.hidden || !stageInView || prefersReducedMotion()) {
      return;
    }

    if (!lastTimestamp) lastTimestamp = timestamp;
    const dtSec = Math.min(
      0.05,
      Math.max(0.001, (timestamp - lastTimestamp) / 1000)
    );
    const dtFrames = dtSec * 60;
    lastTimestamp = timestamp;
    simTime += dtSec;

    const mobile = isMobileView();

    // 1. Showreel clock & beat progression
    let beatSpinning = false;
    if (reelPlaying) {
      reelElapsed = (reelElapsed + dtSec) % REEL_TOTAL_SEC;
      const beatIdx = Math.floor(reelElapsed / BEAT_DURATION_SEC);
      const beatProgress =
        (reelElapsed - beatIdx * BEAT_DURATION_SEC) / BEAT_DURATION_SEC;

      if (beatIdx !== currentBeatIdx) {
        applyReelBeat(beatIdx);
      }

      const activeBeat = REEL_BEATS[beatIdx];
      if (activeBeat && typeof activeBeat.spinTo === "number") {
        beatSpinning = true;
        const eased =
          beatProgress < 0.5
            ? 2 * beatProgress * beatProgress
            : 1 - Math.pow(-2 * beatProgress + 2, 2) / 2;
        yaw = wrapDeg(
          lerp(activeBeat.spinFrom || 0, activeBeat.spinTo, eased)
        );
      }

      updateReelProgressUI();
    }

    // 2. Continuous 360° yaw update (inertia / auto-spin / eased target)
    if (!isDragging && !beatSpinning) {
      if (isSpinning) {
        yaw = wrapDeg(yaw + SPIN_DEG_PER_SEC * dtSec);
      } else if (targetYaw !== null) {
        const diff = shortestDeltaDeg(yaw, targetYaw);
        if (Math.abs(diff) < 0.25) {
          yaw = wrapDeg(targetYaw);
          targetYaw = null;
        } else {
          const ease = 1 - Math.pow(0.84, dtFrames);
          yaw = wrapDeg(yaw + diff * ease);
        }
      } else if (Math.abs(yawVel) > 0.02) {
        yaw = wrapDeg(yaw + yawVel * dtFrames);
        yawVel *= Math.pow(0.94, dtFrames);
      } else {
        yawVel = 0;
      }
    }

    syncAngleUI(false);

    // 3. Camera framing applied ONLY to .idol-camera
    const shotTarget = getShotTarget(shot);
    const camSmooth = 1 - Math.pow(0.86, dtFrames);
    if (
      Math.abs(camScale - shotTarget.scale) > 0.0008 ||
      Math.abs(camY - shotTarget.y) > 0.04
    ) {
      camScale = lerp(camScale, shotTarget.scale, camSmooth);
      camY = lerp(camY, shotTarget.y, camSmooth);
    } else {
      camScale = shotTarget.scale;
      camY = shotTarget.y;
    }
    writeCameraTransform();

    // 4. Instant 1:1 finger follow while dragging, silky spring return on release
    if (isDragging) {
      dragX = lerp(dragX, dragTargetX, 0.92);
      dragY = lerp(dragY, dragTargetY, 0.92);
    } else {
      const returnSmooth = 1 - Math.pow(0.82, dtFrames);
      dragX = Math.abs(dragX) > 0.05 ? lerp(dragX, 0, returnSmooth) : 0;
      dragY = Math.abs(dragY) > 0.05 ? lerp(dragY, 0, returnSmooth) : 0;
    }

    const pSmooth = 1 - Math.pow(0.88, dtFrames);
    parallaxX = lerp(parallaxX, parallaxTargetX, pSmooth);
    parallaxY = lerp(parallaxY, parallaxTargetY, pSmooth);
    lightX = lerp(lightX, lightTargetX, pSmooth);
    lightY = lerp(lightY, lightTargetY, pSmooth);
    gyroRotX = lerp(gyroRotX, gyroActive ? gyroTargetRotX : 0, pSmooth);
    gyroRotY = lerp(gyroRotY, gyroActive ? gyroTargetRotY : 0, pSmooth);

    // 5. Tap hop damped harmonic spring
    if (hopY !== 0 || hopVel !== 0) {
      const hopAcc = -140 * hopY - 14 * hopVel;
      hopVel += hopAcc * dtSec;
      hopY += hopVel * dtSec;
      if (Math.abs(hopY) < 0.05 && Math.abs(hopVel) < 0.4) {
        hopY = 0;
        hopVel = 0;
      }
    }

    // 6. Living idle motion (gentler vertical float on mobile for razor sharpness)
    const idleFloatY = Math.sin(simTime * 1.45) * (mobile ? 4.5 : 6);
    const breathWave = Math.sin(simTime * 1.45 - 0.5);
    const scaleY = 1 + breathWave * 0.01;
    const scaleX = 1 - breathWave * 0.004;
    const idleRotZ = Math.sin(simTime * 0.9) * (mobile ? 1.0 : 1.4);
    const idleRotY = Math.sin(simTime * 0.65) * (mobile ? 2.4 : 3.5);

    const rigX = dragX + parallaxX * 6;
    const rigY = idleFloatY + dragY + hopY + parallaxY * 3.5;
    const rotX = clamp(-dragY * 0.28 - parallaxY * 4 + gyroRotX, -13, 13);
    const rotY = clamp(
      idleRotY + dragX * 0.24 + yawVel * 0.8 + parallaxX * 5.5 + gyroRotY,
      -17,
      17
    );
    const rotZ = clamp(
      idleRotZ + dragX * 0.07 + yawVel * 0.18 + gyroRotY * 0.14,
      -8,
      8
    );

    // Direct GPU compositor transform on #idol-rig (NO cam-scale/cam-y!)
    setTransform(
      idolRig,
      `perspective(1000px) translate3d(${rigX.toFixed(2)}px, ${rigY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`,
      styleCache,
      "rig"
    );

    // 7. Real-time contact & directional cast shadow sync
    writeShadowTransforms(rigX, rigY);

    // 8. Pure GPU-translated studio softbox halo & sheen (zero radial-gradient repaint!)
    const haloShiftX = (lightX * 36 + parallaxX * 14).toFixed(1);
    const haloShiftY = (lightY * 26 + parallaxY * 10).toFixed(1);
    setTransform(
      stageHalo,
      `translate3d(calc(-50% + ${haloShiftX}px), calc(-50% + ${haloShiftY}px), 0)`,
      styleCache,
      "halo"
    );

    if (!mobile && idolSheen) {
      const sheenX = (lightX * 26).toFixed(1);
      const sheenY = (lightY * 18).toFixed(1);
      setTransform(
        idolSheen,
        `translate3d(${sheenX}px, ${sheenY}px, 0)`,
        styleCache,
        "sheen"
      );
    }

    // 9. Signature watermark drift
    const sigShiftX = (parallaxX * -14).toFixed(1);
    const sigRot = mobile ? -2 : -5;
    setTransform(
      stageSignature,
      `translate3d(calc(-50% + ${sigShiftX}px), 0, 0) rotate(${sigRot}deg)`,
      styleCache,
      "sig"
    );

    // 10. Floating side panels — SAME subtle phase on mobile so stacked cards NEVER collide!
    const panelGyroX = gyroRotY * 0.4;
    const panelGyroY = gyroRotX * 0.3;
    if (mobile) {
      const mobileBob = Math.sin(simTime * 1.15) * 2.5;
      setTransform(
        floatIdentity,
        `translate3d(${(-panelGyroX).toFixed(1)}px, ${(mobileBob - panelGyroY).toFixed(2)}px, 0)`,
        styleCache,
        "fId"
      );
      setTransform(
        floatDetails,
        `translate3d(${panelGyroX.toFixed(1)}px, ${(mobileBob + panelGyroY).toFixed(2)}px, 0)`,
        styleCache,
        "fDet"
      );
    } else {
      const bobLeft = Math.sin(simTime * 1.15 + 0.6) * 5;
      const bobRight = Math.sin(simTime * 1.15 + 3.2) * 5.5;
      setTransform(
        floatIdentity,
        `translate3d(${(parallaxX * -10 - panelGyroX).toFixed(2)}px, ${(parallaxY * -6 + bobLeft - panelGyroY).toFixed(2)}px, 0)`,
        styleCache,
        "fId"
      );
      setTransform(
        floatDetails,
        `translate3d(${(parallaxX * 12 + panelGyroX).toFixed(2)}px, ${(parallaxY * 8 + bobRight + panelGyroY).toFixed(2)}px, 0)`,
        styleCache,
        "fDet"
      );
    }

    // 11. Interactive studio dust motes
    renderParticles(dtFrames);

    mainRaf = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (prefersReducedMotion()) {
      applyReducedMotionStaticFrame();
      return;
    }
    if (document.hidden || !stageInView || mainRaf !== null) return;
    lastTimestamp = 0;
    mainRaf = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (mainRaf !== null) {
      window.cancelAnimationFrame(mainRaf);
      mainRaf = null;
    }
  }

  // Initial setup
  applyPoseUI();
  applyShotUI();
  updateReelButtonUI();
  updateReelProgressUI();
  syncAngleUI(true);
  const initialShotTarget = getShotTarget(shot);
  camScale = initialShotTarget.scale;
  camY = initialShotTarget.y;
  writeCameraTransform();

  if (reelPlaying) {
    currentBeatIdx = 0;
    applyStageBg(state.stageBg || "crimson", { persist: false });
  }

  if (particlesCanvas && stageSection) {
    resizeParticlesCanvas();
    let resizeTimer = null;
    window.addEventListener(
      "resize",
      () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          resizeParticlesCanvas();
          // Recompute responsive camera framing immediately if reduced motion is on
          if (prefersReducedMotion()) {
            const target = getShotTarget(shot);
            camScale = target.scale;
            camY = target.y;
            writeCameraTransform();
          }
        }, 120);
      },
      { passive: true }
    );
  }
  startLoop();

  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener("change", () => {
      if (prefersReducedMotion()) {
        pauseReel();
        stopLoop();
        applyReducedMotionStaticFrame();
      } else {
        resizeParticlesCanvas();
        startLoop();
      }
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopLoop();
      if (reelPlaying) pauseReel();
      if (isSpinning) setSpinning(false);
    } else {
      startLoop();
    }
  });

  if (stageSection && "IntersectionObserver" in window) {
    const stageObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          stageInView = entry.isIntersecting;
          if (stageInView) {
            startLoop();
          } else {
            stopLoop();
          }
        });
      },
      { threshold: 0.04 }
    );
    stageObserver.observe(stageSection);
  }

  /* --- Pointer Drag / Instant 1:1 Finger Tracking / Velocity Window --- */
  if (idolStage) {
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let lastX = 0;
    let gestureDecided = false;
    // Sliding ~80ms sample window for crisp iOS-like inertia release
    let velocitySamples = [];

    const setDraggingClasses = (active) => {
      idolStage.classList.toggle("is-dragging", active);
      if (idolFigure) idolFigure.classList.toggle("is-dragging", active);
    };

    const updatePointerStagePos = (clientX, clientY) => {
      if (!stageSection) return;
      const rect = stageSection.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const rx = clientX - rect.left;
      const ry = clientY - rect.top;
      pointerStageX = rx;
      pointerStageY = ry;
      lightTargetX = clamp((rx / rect.width) * 2 - 1, -1, 1);
      lightTargetY = clamp((ry / rect.height) * 2 - 1, -1, 1);
    };

    const pushVelocitySample = (x, now) => {
      velocitySamples.push({ x, t: now });
      const cutoff = now - 85;
      while (velocitySamples.length > 2 && velocitySamples[0].t < cutoff) {
        velocitySamples.shift();
      }
    };

    const computeReleaseVelocityPxPerMs = (now) => {
      const cutoff = now - 95;
      const recent = velocitySamples.filter((s) => s.t >= cutoff);
      if (recent.length < 2) return 0;
      const first = recent[0];
      const last = recent[recent.length - 1];
      const dt = last.t - first.t;
      return dt > 4 ? (last.x - first.x) / dt : 0;
    };

    const beginDrag = (pointerId) => {
      gestureDecided = true;
      isDragging = true;
      targetYaw = null;
      yawVel = 0;
      pauseReel();
      setSpinning(false);
      setDraggingClasses(true);
      try {
        idolStage.setPointerCapture(pointerId);
      } catch {
        // Ignore capture errors.
      }
    };

    const finishPointer = (event) => {
      if (activePointerId === null) return;
      if (
        event &&
        event.pointerId !== undefined &&
        event.pointerId !== activePointerId
      ) {
        return;
      }

      const isCancelled = Boolean(event && event.type === "pointercancel");
      const now = performance.now();
      const endX =
        event && typeof event.clientX === "number" ? event.clientX : lastX;
      const endY =
        event && typeof event.clientY === "number" ? event.clientY : startY;
      const totalDist = Math.hypot(endX - startX, endY - startY);
      const elapsed = now - startTime;
      const wasTap = !isCancelled && totalDist < 7 && elapsed < 280;

      if (idolStage.hasPointerCapture && activePointerId !== null) {
        try {
          if (idolStage.hasPointerCapture(activePointerId)) {
            idolStage.releasePointerCapture(activePointerId);
          }
        } catch {
          // Ignore release errors.
        }
      }

      if (isDragging && !wasTap && !isCancelled && !prefersReducedMotion()) {
        const vx = computeReleaseVelocityPxPerMs(now);
        const degPerPx = isMobileView() ? 0.68 : 0.85;
        yawVel = clamp(-vx * 16.67 * degPerPx, -15, 15);
      }

      activePointerId = null;
      isDragging = false;
      gestureDecided = false;
      velocitySamples = [];
      dragTargetX = 0;
      dragTargetY = 0;
      setDraggingClasses(false);

      if (wasTap) {
        triggerTapHop();
      }
    };

    idolStage.addEventListener("pointerdown", (event) => {
      // Ignore secondary mouse buttons and non-primary fingers (pinch/multi-touch).
      if (event.isPrimary === false) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      const now = performance.now();
      activePointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      lastX = event.clientX;
      startTime = now;
      velocitySamples = [{ x: event.clientX, t: now }];
      isDragging = false;
      gestureDecided = false;

      updatePointerStagePos(event.clientX, event.clientY);

      const touchedFigure =
        idolFigure &&
        event.target instanceof Node &&
        idolFigure.contains(event.target);

      if (event.pointerType === "mouse" || touchedFigure) {
        beginDrag(event.pointerId);
      }
    });

    idolStage.addEventListener("pointermove", (event) => {
      if (activePointerId === null || event.pointerId !== activePointerId) {
        return;
      }

      const totalDx = event.clientX - startX;
      const totalDy = event.clientY - startY;

      if (!gestureDecided) {
        if (Math.abs(totalDx) < 5 && Math.abs(totalDy) < 5) return;
        if (Math.abs(totalDy) > Math.abs(totalDx)) {
          activePointerId = null;
          isDragging = false;
          gestureDecided = false;
          velocitySamples = [];
          return;
        }
        beginDrag(event.pointerId);
      }

      if (!isDragging) return;

      if (pose !== "turntable" && Math.abs(totalDx) >= 6) {
        setPose("turntable");
      }

      const now = performance.now();
      const stepDx = event.clientX - lastX;
      lastX = event.clientX;
      pushVelocitySample(event.clientX, now);

      const degPerPx = isMobileView() ? 0.68 : 0.85;
      dragTargetX = clamp(totalDx * 0.42, -36, 36);
      dragTargetY = clamp(totalDy * 0.3, -22, 22);

      yaw = wrapDeg(yaw - stepDx * degPerPx);
      syncAngleUI(false);
      updatePointerStagePos(event.clientX, event.clientY);
    });

    idolStage.addEventListener("pointerup", finishPointer);
    idolStage.addEventListener("pointercancel", finishPointer);

    idolStage.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        pauseReel();
        stepAngle(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        pauseReel();
        stepAngle(-1);
      } else if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        triggerTapHop();
      }
    });
  }

  // Stage-wide desktop mouse parallax & particle cursor awareness
  if (stageSection) {
    stageSection.addEventListener(
      "pointermove",
      (event) => {
        const rect = stageSection.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const rx = event.clientX - rect.left;
        const ry = event.clientY - rect.top;
        pointerStageX = rx;
        pointerStageY = ry;

        if (event.pointerType === "mouse") {
          const normX = clamp((rx / rect.width) * 2 - 1, -1, 1);
          const normY = clamp((ry / rect.height) * 2 - 1, -1, 1);
          parallaxTargetX = normX;
          parallaxTargetY = normY;
          lightTargetX = normX;
          lightTargetY = normY;
        }
      },
      { passive: true }
    );

    stageSection.addEventListener("pointerleave", () => {
      parallaxTargetX = 0;
      parallaxTargetY = 0;
      lightTargetX = -0.35;
      lightTargetY = -0.32;
      pointerStageX = null;
      pointerStageY = null;
    });
  }

  /* --- Studio Controls Event Wiring --- */
  if (reelToggleBtn) {
    reelToggleBtn.addEventListener("click", () => {
      if (reelPlaying) {
        pauseReel();
      } else {
        playReel();
      }
    });
  }

  if (reelTrack) {
    reelTrack.addEventListener("click", (event) => {
      const rect = reelTrack.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      reelElapsed = ratio * REEL_TOTAL_SEC;
      const beatIdx = Math.min(
        REEL_BEATS.length - 1,
        Math.floor(reelElapsed / BEAT_DURATION_SEC)
      );
      applyReelBeat(beatIdx, { instantYaw: true });
      updateReelProgressUI();
    });
  }

  stageBgButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const bg = btn.dataset.stageBgChoice;
      if (!bg) return;
      pauseReel();
      applyStageBg(bg, { persist: true });
      updateLivePreview();
    });
  });

  shotButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextShot = btn.dataset.setShot;
      if (!nextShot) return;
      pauseReel();
      setShot(nextShot);
    });
  });

  if (poseToggleBtn) {
    poseToggleBtn.addEventListener("click", () => {
      pauseReel();
      setSpinning(false);
      setPose(pose === "crossed" ? "turntable" : "crossed");
      triggerFloorRipple();
    });
  }

  angleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.setAngle;
      if (!target) return;
      pauseReel();
      easeToAngle(target, { stopSpin: true });
    });
  });

  if (angleSpinBtn) {
    angleSpinBtn.addEventListener("click", () => {
      pauseReel();
      setSpinning(!isSpinning);
    });
  }

  jumpAngleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.jumpAngle;
      if (!target) return;
      pauseReel();
      setShot("full");
      if (stageSection) {
        stageSection.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "start",
        });
      }
      easeToAngle(target, { stopSpin: true });
    });
  });

  jumpPoseButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetPose = btn.dataset.jumpPose;
      if (!targetPose) return;
      pauseReel();
      setSpinning(false);
      setShot("full");
      setPose(targetPose);
      if (stageSection) {
        stageSection.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "start",
        });
      }
      triggerFloorRipple();
    });
  });

  /* --- Optional Phone Gyroscope Tilt (#motion-toggle) --- */
  function updateMotionButtonUI(active) {
    if (!motionToggleBtn) return;
    motionToggleBtn.setAttribute("aria-pressed", String(active));
    motionToggleBtn.classList.toggle("is-active", active);
  }

  function handleDeviceOrientation(event) {
    if (event.gamma === null && event.beta === null) return;
    gyroSensorConfirmed = true;
    window.clearTimeout(gyroCheckTimer);
    gyroCheckTimer = null;

    const gamma = clamp(event.gamma || 0, -35, 35);
    const betaOffset = clamp((event.beta || 45) - 45, -30, 30);
    gyroTargetRotY = gamma * 0.42;
    gyroTargetRotX = -betaOffset * 0.32;
  }

  function disableGyro({ showFallbackToast = false } = {}) {
    gyroActive = false;
    gyroSensorConfirmed = false;
    gyroTargetRotX = 0;
    gyroTargetRotY = 0;
    window.clearTimeout(gyroCheckTimer);
    gyroCheckTimer = null;
    window.removeEventListener("deviceorientation", handleDeviceOrientation);
    updateMotionButtonUI(false);
    if (showFallbackToast) {
      showToast(
        "Tilt sensor not available on this device — drag with your finger instead."
      );
    }
  }

  function enableGyroListener() {
    gyroActive = true;
    gyroSensorConfirmed = false;
    updateMotionButtonUI(true);
    window.addEventListener("deviceorientation", handleDeviceOrientation, {
      passive: true,
    });

    window.clearTimeout(gyroCheckTimer);
    gyroCheckTimer = window.setTimeout(() => {
      if (gyroActive && !gyroSensorConfirmed) {
        disableGyro({ showFallbackToast: true });
      }
    }, 900);
  }

  if (motionToggleBtn) {
    motionToggleBtn.addEventListener("click", async () => {
      if (gyroActive) {
        disableGyro();
        showToast("Tilt motion paused.");
        return;
      }

      if (typeof window.DeviceOrientationEvent === "undefined") {
        showToast(
          "Tilt sensor not available on this device — drag with your finger instead."
        );
        return;
      }

      if (
        typeof window.DeviceOrientationEvent.requestPermission === "function"
      ) {
        try {
          const result =
            await window.DeviceOrientationEvent.requestPermission();
          if (result === "granted") {
            enableGyroListener();
            showToast("Tilt motion enabled — gently tilt your phone.");
          } else {
            showToast(
              "Tilt sensor not available on this device — drag with your finger instead."
            );
          }
        } catch {
          showToast(
            "Tilt sensor not available on this device — drag with your finger instead."
          );
        }
        return;
      }

      enableGyroListener();
    });
  }

  /* ------------------------------------------------------------------------
     Wire Up Theme, Accent & Personalizer Events
     ------------------------------------------------------------------------ */
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
      updateLivePreview();
      savePrefs(state);
    });
  }

  accentButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = btn.dataset.accentChoice;
      if (!choice || !VALID_ACCENTS.has(choice)) return;
      applyAccent(choice);
      updateLivePreview();
      savePrefs(state);
    });
  });

  if (customizeForm) {
    customizeForm.addEventListener("submit", (event) => {
      event.preventDefault();
    });
  }

  function bindCustomizerInput(inputEl, fieldKey) {
    if (!inputEl) return;
    inputEl.addEventListener("input", () => {
      state[fieldKey] = inputEl.value;
      applyOwnerDetails();
      updateLivePreview();
      savePrefs(state);
    });
  }

  bindCustomizerInput(inputName, "name");
  bindCustomizerInput(inputTagline, "tagline");
  bindCustomizerInput(inputLocation, "location");
  bindCustomizerInput(inputHandle, "handle");
  bindCustomizerInput(inputFocus, "focus");
  bindCustomizerInput(inputStatus, "status");

  if (resetSiteBtn) {
    resetSiteBtn.addEventListener("click", () => {
      Object.assign(state, DEFAULTS);
      applyTheme(DEFAULTS.theme);
      applyAccent(DEFAULTS.accent);
      applyStageBg(DEFAULTS.stageBg, { persist: false });
      applyOwnerDetails();
      syncCustomizerInputs();
      setPose("turntable");
      setShot("full");
      easeToAngle("front", { stopSpin: true });
      pauseReel();
      reelElapsed = 0;
      currentBeatIdx = 0;
      updateReelProgressUI();
      disableGyro();
      updateLivePreview();
      clearPrefs();
      showToast("Reset to defaults.");
    });
  }

  /* ------------------------------------------------------------------------
     6. Project Filter Tabs (.filter-btn, .project-card)
     ------------------------------------------------------------------------ */
  const filterTabs = Array.from(document.querySelectorAll(".filter-btn"));
  const projectCards = Array.from(document.querySelectorAll(".project-card"));

  function activateFilterTab(targetTab, { moveFocus = false } = {}) {
    const selectedFilter = targetTab.dataset.filter || "all";

    filterTabs.forEach((tab) => {
      const isActive = tab === targetTab;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
      tab.setAttribute("tabindex", isActive ? "0" : "-1");
    });

    projectCards.forEach((card) => {
      const category = card.dataset.category || "";
      card.hidden = selectedFilter !== "all" && category !== selectedFilter;
    });

    if (moveFocus) targetTab.focus();
  }

  if (filterTabs.length > 0) {
    const initialActive =
      filterTabs.find((tab) => tab.classList.contains("is-active")) ||
      filterTabs[0];
    filterTabs.forEach((tab) => {
      const isActive = tab === initialActive;
      tab.setAttribute("aria-selected", String(isActive));
      tab.setAttribute("tabindex", isActive ? "0" : "-1");
    });

    filterTabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activateFilterTab(tab));

      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight") {
          nextIndex = (index + 1) % filterTabs.length;
        } else if (event.key === "ArrowLeft") {
          nextIndex = (index - 1 + filterTabs.length) % filterTabs.length;
        } else if (event.key === "Home") {
          nextIndex = 0;
        } else if (event.key === "End") {
          nextIndex = filterTabs.length - 1;
        }
        if (nextIndex !== null) {
          event.preventDefault();
          activateFilterTab(filterTabs[nextIndex], { moveFocus: true });
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. Mobile Navigation (#nav-toggle, #site-nav) & Sticky Header
     ------------------------------------------------------------------------ */
  const siteHeader = document.getElementById("site-header");
  const navToggle = document.getElementById("nav-toggle");
  const siteNav = document.getElementById("site-nav");

  function setNavOpen(isOpen) {
    if (!siteNav || !navToggle) return;
    siteNav.classList.toggle("is-open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      setNavOpen(!siteNav.classList.contains("is-open"));
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setNavOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
        const focusWasInside = siteNav.contains(document.activeElement);
        setNavOpen(false);
        if (focusWasInside) navToggle.focus();
      }
    });
  }

  if (siteHeader) {
    const updateHeaderScroll = () => {
      siteHeader.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    updateHeaderScroll();
    window.addEventListener("scroll", updateHeaderScroll, { passive: true });
  }

  /* ------------------------------------------------------------------------
     8. Scroll Reveal (.reveal) — ZERO Blank Sections on Fast Mobile Scroll
     Combines eager IntersectionObserver + passive viewport-scroll fallback.
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll(".reveal"));

  if (revealEls.length > 0) {
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    } else {
      let pendingReveals = revealEls.slice();
      const revealObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
          pendingReveals = pendingReveals.filter(
            (el) => !el.classList.contains("is-visible")
          );
        },
        {
          threshold: 0.01,
          rootMargin: "0px 0px 160px 0px",
        }
      );

      revealEls.forEach((el) => revealObserver.observe(el));

      const revealVisibleInViewport = () => {
        if (pendingReveals.length === 0) {
          window.removeEventListener("scroll", onRevealScroll);
          window.removeEventListener("resize", onRevealScroll);
          return;
        }
        const limitY = window.innerHeight + 120;
        for (let i = pendingReveals.length - 1; i >= 0; i -= 1) {
          const el = pendingReveals[i];
          const rect = el.getBoundingClientRect();
          if (rect.top < limitY) {
            el.classList.add("is-visible");
            revealObserver.unobserve(el);
            pendingReveals.splice(i, 1);
          }
        }
      };

      let revealScrollTick = false;
      function onRevealScroll() {
        if (revealScrollTick) return;
        revealScrollTick = true;
        window.requestAnimationFrame(() => {
          revealScrollTick = false;
          revealVisibleInViewport();
        });
      }

      // Immediately reveal anything already near/in view on initial load.
      revealVisibleInViewport();
      window.addEventListener("scroll", onRevealScroll, { passive: true });
      window.addEventListener("resize", onRevealScroll, { passive: true });
    }
  }

  /* ------------------------------------------------------------------------
     9. Copy Email Button (#copy-email)
     ------------------------------------------------------------------------ */
  const copyEmailBtn = document.getElementById("copy-email");

  function fallbackCopyText(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }

    document.body.removeChild(textarea);
    return copied;
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = copyEmailBtn.dataset.email || "";
      if (!email) return;

      let copied = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch {
          copied = fallbackCopyText(email);
        }
      } else {
        copied = fallbackCopyText(email);
      }

      if (copied) {
        showToast(`Copied ${email} to clipboard`);
      } else {
        showToast(`Couldn't copy automatically — please copy ${email}`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     10. Contact Form Validation (#contact-form)
     ------------------------------------------------------------------------ */
  const contactForm = document.getElementById("contact-form");
  const contactName = document.getElementById("contact-name");
  const contactEmail = document.getElementById("contact-email");
  const contactMessage = document.getElementById("contact-message");
  const errorName = document.getElementById("error-name");
  const errorEmail = document.getElementById("error-email");
  const errorMessage = document.getElementById("error-message");
  const contactStatus = document.getElementById("contact-status");

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setFieldError(inputEl, errorEl, message) {
    if (inputEl) {
      if (message) {
        inputEl.setAttribute("aria-invalid", "true");
      } else {
        inputEl.removeAttribute("aria-invalid");
      }
    }
    if (errorEl) {
      errorEl.textContent = message;
    }
  }

  function showContactStatus(message, type) {
    if (!contactStatus) return;
    contactStatus.textContent = message;
    contactStatus.classList.remove("is-success", "is-error");
    if (type === "success") {
      contactStatus.classList.add("is-success");
    } else if (type === "error") {
      contactStatus.classList.add("is-error");
    }
    contactStatus.hidden = false;
  }

  function clearContactErrors() {
    setFieldError(contactName, errorName, "");
    setFieldError(contactEmail, errorEmail, "");
    setFieldError(contactMessage, errorMessage, "");
  }

  if (contactForm) {
    [
      [contactName, errorName],
      [contactEmail, errorEmail],
      [contactMessage, errorMessage],
    ].forEach(([inputEl, errorEl]) => {
      if (!inputEl) return;
      inputEl.addEventListener("input", () => {
        if (inputEl.getAttribute("aria-invalid") === "true") {
          setFieldError(inputEl, errorEl, "");
        }
      });
    });

    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const nameVal = contactName ? contactName.value.trim() : "";
      const emailVal = contactEmail ? contactEmail.value.trim() : "";
      const messageVal = contactMessage ? contactMessage.value.trim() : "";

      let firstInvalid = null;

      if (!nameVal) {
        setFieldError(contactName, errorName, "Please enter your name.");
        firstInvalid = firstInvalid || contactName;
      } else {
        setFieldError(contactName, errorName, "");
      }

      if (!emailVal) {
        setFieldError(
          contactEmail,
          errorEmail,
          "Please enter your email address."
        );
        firstInvalid = firstInvalid || contactEmail;
      } else if (!EMAIL_PATTERN.test(emailVal)) {
        setFieldError(
          contactEmail,
          errorEmail,
          "Please enter a valid email address (for example, name@example.com)."
        );
        firstInvalid = firstInvalid || contactEmail;
      } else {
        setFieldError(contactEmail, errorEmail, "");
      }

      if (messageVal.length < 10) {
        setFieldError(
          contactMessage,
          errorMessage,
          "Please write a message of at least 10 characters."
        );
        firstInvalid = firstInvalid || contactMessage;
      } else {
        setFieldError(contactMessage, errorMessage, "");
      }

      if (firstInvalid) {
        showContactStatus(
          "Please fix the highlighted fields before sending.",
          "error"
        );
        firstInvalid.focus();
        return;
      }

      contactForm.reset();
      clearContactErrors();
      showContactStatus(
        `Thanks, ${nameVal}! This is a demo contact form with no backend server, so nothing was sent — your message passed validation.`,
        "success"
      );
      showToast(`Thanks, ${nameVal}! Demo message validated.`);
    });
  }

  /* ------------------------------------------------------------------------
     11. Dynamic Footer Year (#footer-year)
     ------------------------------------------------------------------------ */
  const footerYearEl = document.getElementById("footer-year");
  if (footerYearEl) {
    footerYearEl.textContent = String(new Date().getFullYear());
  }
})();
