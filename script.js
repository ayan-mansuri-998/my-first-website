/* ==========================================================================
   Ayan Mansuri — 3D Character Idol Portfolio (script.js)
   Clean, zero-dependency, well-commented vanilla ES6 JavaScript.
   Every DOM lookup is safely guarded so missing sections never throw errors.
   ========================================================================== */

(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Progressive Enhancement Flag
     Add "js-enabled" immediately so CSS only hides .reveal elements when
     JavaScript is running (preventing invisible content if JS fails).
     ------------------------------------------------------------------------ */
  const root = document.documentElement;
  root.classList.add("js-enabled");

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  const prefersReducedMotion = () =>
    Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  /* ------------------------------------------------------------------------
     2. Defaults, Constants & Safe localStorage Persistence
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = "ayan-3d-idol-prefs";

  const VALID_THEMES = new Set(["dark", "light"]);
  const VALID_ACCENTS = new Set(["crimson", "amber", "steel", "blush"]);

  const ACCENT_FALLBACKS = {
    crimson: { dark: "hsl(5, 72%, 56%)", light: "hsl(4, 66%, 46%)" },
    amber: { dark: "hsl(25, 76%, 56%)", light: "hsl(24, 72%, 42%)" },
    steel: { dark: "hsl(195, 62%, 54%)", light: "hsl(198, 58%, 36%)" },
    blush: { dark: "hsl(350, 62%, 72%)", light: "hsl(348, 48%, 48%)" },
  };

  // Curated RGB triples so the ambient canvas dust motes tint cleanly in both themes.
  const ACCENT_RGB = {
    crimson: { dark: "224, 78, 62", light: "195, 48, 38" },
    amber: { dark: "229, 134, 58", light: "184, 92, 30" },
    steel: { dark: "74, 178, 212", light: "38, 120, 145" },
    blush: { dark: "228, 142, 158", light: "181, 64, 88" },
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
      };
    } catch {
      return initial;
    }
  }

  function savePrefs(prefs) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors (private browsing or quota limits).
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
     Clears previous timers so repeated triggers restart the countdown cleanly.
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
     3. Theme Toggle (#theme-toggle)
     ------------------------------------------------------------------------ */
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeLabelEl = themeToggleBtn
    ? themeToggleBtn.querySelector(".theme-label")
    : null;

  function applyTheme(theme) {
    const safeTheme = VALID_THEMES.has(theme) ? theme : DEFAULTS.theme;
    state.theme = safeTheme;
    root.setAttribute("data-theme", safeTheme);

    if (themeToggleBtn) {
      const isLight = safeTheme === "light";
      // Default studio mode is dark, so aria-pressed="true" indicates light mode is active.
      themeToggleBtn.setAttribute("aria-pressed", String(isLight));
      themeToggleBtn.setAttribute(
        "aria-label",
        isLight ? "Switch to dark mode" : "Switch to light mode"
      );
    }

    if (themeLabelEl) {
      // Label names the mode the button will switch *to*.
      themeLabelEl.textContent = safeTheme === "dark" ? "Light" : "Dark";
    }
  }

  /* ------------------------------------------------------------------------
     4. Accent Color Picker ([data-accent-choice])
     ------------------------------------------------------------------------ */
  const accentButtons = Array.from(
    document.querySelectorAll(".accent-swatch, [data-accent-choice]")
  );

  function applyAccent(accent) {
    const safeAccent = VALID_ACCENTS.has(accent) ? accent : DEFAULTS.accent;
    state.accent = safeAccent;
    root.setAttribute("data-accent", safeAccent);

    accentButtons.forEach((btn) => {
      const choice = btn.dataset.accentChoice;
      btn.setAttribute("aria-pressed", String(choice === safeAccent));
    });
  }

  /* ------------------------------------------------------------------------
     5. Live Personalizer & CSS Preview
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

    // textContent keeps user input safely escaped (no HTML injection).
    liveCssPreview.textContent = [
      `/* Personalized for ${displayName} (${displayHandle}) */`,
      `<html data-theme="${state.theme}" data-accent="${state.accent}">`,
      ``,
      `:root[data-theme="${state.theme}"][data-accent="${state.accent}"] {`,
      `  --accent: ${accentValue};`,
      `}`,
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

  // Apply initial state immediately on load.
  applyTheme(state.theme);
  applyAccent(state.accent);
  applyOwnerDetails();
  syncCustomizerInputs();
  updateLivePreview();

  /* ------------------------------------------------------------------------
     6. Interactive 3D Character Idol Turntable
     Supports angle buttons, pointer drag / touch swipe, keyboard arrows,
     auto-spin toggle, jump-to-angle links, and subtle mouse 3D parallax.
     ------------------------------------------------------------------------ */
  const stageSection = document.getElementById("stage");
  const stageLayout = document.getElementById("stage-layout");
  const idolStage = document.getElementById("idol-stage");
  const idolRig = document.getElementById("idol-rig");
  const idolImgs = Array.from(document.querySelectorAll(".idol-img"));
  const angleButtons = Array.from(
    document.querySelectorAll("[data-set-angle]")
  );
  const angleSpinBtn = document.getElementById("angle-spin");
  const angleReadout = document.getElementById("angle-readout");
  const jumpAngleButtons = Array.from(
    document.querySelectorAll("[data-jump-angle]")
  );

  const ANGLE_ORDER = ["front", "right", "back", "left"];
  const ANGLE_DEGREES = {
    front: 0,
    right: 40,
    back: 180,
    left: 320,
  };
  const DRAG_STEP_PX = 55;
  const AUTO_SPIN_MS = 1800;

  let currentAngle = "front";
  let spinTimer = null;
  let yawResetTimer = null;

  function updateSpinButtonUI(isSpinning) {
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

  function stopAutoSpin() {
    if (spinTimer !== null) {
      window.clearInterval(spinTimer);
      spinTimer = null;
    }
    updateSpinButtonUI(false);
  }

  function triggerRigSpring(direction) {
    if (!idolRig || prefersReducedMotion()) return;
    window.clearTimeout(yawResetTimer);
    const impulseDeg = direction >= 0 ? -9 : 9;
    idolRig.style.setProperty("--rig-yaw", `${impulseDeg}deg`);
    yawResetTimer = window.setTimeout(() => {
      idolRig.style.setProperty("--rig-yaw", "0deg");
    }, 60);
  }

  function setAngle(nextAngle, { direction = 1, stopSpin = false, spring = true } = {}) {
    if (!ANGLE_DEGREES.hasOwnProperty(nextAngle)) return;

    if (stopSpin) {
      stopAutoSpin();
    }

    const changed = nextAngle !== currentAngle;
    currentAngle = nextAngle;

    idolImgs.forEach((img) => {
      img.classList.toggle("is-active", img.dataset.angle === nextAngle);
    });

    angleButtons.forEach((btn) => {
      const isActive = btn.dataset.setAngle === nextAngle;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    if (angleReadout) {
      angleReadout.textContent = `${ANGLE_DEGREES[nextAngle]}°`;
    }

    if (changed && spring) {
      triggerRigSpring(direction);
    }
  }

  function stepAngle(delta, { stopSpin = true } = {}) {
    const idx = ANGLE_ORDER.indexOf(currentAngle);
    const nextIdx =
      (idx + delta + ANGLE_ORDER.length * 4) % ANGLE_ORDER.length;
    setAngle(ANGLE_ORDER[nextIdx], { direction: delta, stopSpin });
  }

  function startAutoSpin() {
    if (spinTimer !== null) return;
    updateSpinButtonUI(true);
    spinTimer = window.setInterval(() => {
      stepAngle(1, { stopSpin: false });
    }, AUTO_SPIN_MS);
  }

  // Initialize angle state on load.
  setAngle("front", { spring: false });

  // Angle preset buttons (#angle-front, #angle-left, #angle-right, #angle-back).
  angleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.setAngle;
      if (!target) return;
      const oldIdx = ANGLE_ORDER.indexOf(currentAngle);
      const newIdx = ANGLE_ORDER.indexOf(target);
      const diff = (newIdx - oldIdx + 4) % 4;
      const direction = diff === 3 ? -1 : 1;
      setAngle(target, { direction, stopSpin: true });
    });
  });

  // Auto-spin toggle (#angle-spin).
  if (angleSpinBtn) {
    angleSpinBtn.addEventListener("click", () => {
      if (spinTimer !== null) {
        stopAutoSpin();
      } else {
        startAutoSpin();
      }
    });
  }

  // Pause auto-spin cleanly when the browser tab is hidden.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && spinTimer !== null) {
      stopAutoSpin();
    }
  });

  // Pointer drag / touch swipe horizontally on #idol-stage.
  if (idolStage) {
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let lastStepX = 0;
    let isDragging = false;
    let gestureDecided = false;

    const endDrag = (event) => {
      if (pointerId === null) return;
      if (event && event.pointerId !== undefined && event.pointerId !== pointerId) {
        return;
      }

      if (idolStage.hasPointerCapture && pointerId !== null) {
        try {
          if (idolStage.hasPointerCapture(pointerId)) {
            idolStage.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore release errors.
        }
      }

      pointerId = null;
      isDragging = false;
      gestureDecided = false;
      idolStage.classList.remove("is-dragging");

      if (idolRig) {
        idolRig.style.setProperty("--tilt-y", "0deg");
      }
    };

    idolStage.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;

      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      lastStepX = event.clientX;
      isDragging = false;
      gestureDecided = false;

      if (event.pointerType === "mouse") {
        // Mouse users intend to drag immediately.
        gestureDecided = true;
        isDragging = true;
        idolStage.classList.add("is-dragging");
        stopAutoSpin();
        try {
          idolStage.setPointerCapture(event.pointerId);
        } catch {
          // Ignore capture errors on unsupported browsers.
        }
      }
    });

    idolStage.addEventListener("pointermove", (event) => {
      if (pointerId === null || event.pointerId !== pointerId) return;

      const totalDx = event.clientX - startX;
      const totalDy = event.clientY - startY;

      if (!gestureDecided) {
        if (Math.abs(totalDx) < 6 && Math.abs(totalDy) < 6) return;
        gestureDecided = true;

        // If the gesture is primarily vertical, let the page scroll normally.
        if (Math.abs(totalDy) > Math.abs(totalDx)) {
          endDrag(event);
          return;
        }

        isDragging = true;
        idolStage.classList.add("is-dragging");
        stopAutoSpin();
        try {
          idolStage.setPointerCapture(event.pointerId);
        } catch {
          // Ignore capture errors.
        }
      }

      if (!isDragging) return;

      const stepDelta = event.clientX - lastStepX;

      if (idolRig && !prefersReducedMotion()) {
        const clampedTilt = Math.max(-12, Math.min(12, stepDelta * 0.22));
        idolRig.style.setProperty("--tilt-y", `${clampedTilt.toFixed(2)}deg`);
      }

      if (Math.abs(stepDelta) >= DRAG_STEP_PX) {
        const steps = Math.trunc(stepDelta / DRAG_STEP_PX);
        // Dragging left turns the turntable forward (front -> right -> back -> left).
        stepAngle(steps < 0 ? 1 : -1, { stopSpin: true });
        lastStepX += steps * DRAG_STEP_PX;
      }
    });

    idolStage.addEventListener("pointerup", endDrag);
    idolStage.addEventListener("pointercancel", endDrag);

    // Keyboard rotation when #idol-stage is focused.
    idolStage.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        stepAngle(1, { stopSpin: true });
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepAngle(-1, { stopSpin: true });
      }
    });
  }

  // Jump-to-angle links/buttons from project cards (e.g. [data-jump-angle="back"]).
  jumpAngleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetAngle = btn.dataset.jumpAngle;
      if (!targetAngle) return;

      if (stageSection) {
        stageSection.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "start",
        });
      }

      setAngle(targetAngle, { stopSpin: true });
    });
  });

  // Subtle mouse-move 3D parallax across the desktop hero stage.
  if (stageSection && stageLayout) {
    let parallaxRaf = null;
    let targetPX = 0;
    let targetPY = 0;

    const commitParallax = () => {
      parallaxRaf = null;
      stageLayout.style.setProperty("--parallax-x", targetPX.toFixed(3));
      stageLayout.style.setProperty("--parallax-y", targetPY.toFixed(3));
      if (idolRig && !prefersReducedMotion()) {
        idolRig.style.setProperty(
          "--tilt-x",
          `${(-targetPY * 4.5).toFixed(2)}deg`
        );
      }
    };

    const scheduleParallax = (px, py) => {
      targetPX = px;
      targetPY = py;
      if (parallaxRaf === null) {
        parallaxRaf = window.requestAnimationFrame(commitParallax);
      }
    };

    stageSection.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
        const rect = stageSection.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
        scheduleParallax(
          Math.max(-1, Math.min(1, normX)),
          Math.max(-1, Math.min(1, normY))
        );
      },
      { passive: true }
    );

    stageSection.addEventListener("pointerleave", () => {
      scheduleParallax(0, 0);
    });
  }

  /* ------------------------------------------------------------------------
     7. Ambient Studio Dust Motes Canvas (#stage-particles)
     Lightweight DPR-aware canvas (~28 motes), pauses when hidden/offscreen,
     and skips rendering completely under prefers-reduced-motion.
     ------------------------------------------------------------------------ */
  const particlesCanvas = document.getElementById("stage-particles");
  let particlesRaf = null;
  let stageInView = true;
  let dustMotes = [];
  let canvasWidth = 0;
  let canvasHeight = 0;

  function createDustMote(width, height) {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.08 - Math.random() * 0.2,
      alpha: 0.14 + Math.random() * 0.3,
      isAccent: Math.random() < 0.38,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.008 + Math.random() * 0.012,
    };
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

    if (dustMotes.length === 0) {
      const moteCount = 28;
      dustMotes = Array.from({ length: moteCount }, () =>
        createDustMote(canvasWidth, canvasHeight)
      );
    } else {
      dustMotes.forEach((m) => {
        if (m.x > canvasWidth) m.x = Math.random() * canvasWidth;
        if (m.y > canvasHeight) m.y = Math.random() * canvasHeight;
      });
    }
  }

  function stopParticlesLoop() {
    if (particlesRaf !== null) {
      window.cancelAnimationFrame(particlesRaf);
      particlesRaf = null;
    }
  }

  function renderParticlesFrame() {
    particlesRaf = null;
    if (!particlesCanvas || prefersReducedMotion() || document.hidden || !stageInView) {
      return;
    }

    const ctx = particlesCanvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const accentPalette = ACCENT_RGB[state.accent] || ACCENT_RGB.crimson;
    const accentRgb = accentPalette[state.theme] || accentPalette.dark;
    const neutralRgb = state.theme === "dark" ? "242, 238, 230" : "42, 48, 60";

    dustMotes.forEach((m) => {
      m.x += m.vx;
      m.y += m.vy;
      m.phase += m.twinkleSpeed;

      if (m.y < -8) {
        m.y = canvasHeight + 8;
        m.x = Math.random() * canvasWidth;
      }
      if (m.x < -8) m.x = canvasWidth + 8;
      if (m.x > canvasWidth + 8) m.x = -8;

      const twinkle = 0.65 + 0.35 * Math.sin(m.phase);
      const alpha = Math.min(0.45, m.alpha * twinkle);
      const rgb = m.isAccent ? accentRgb : neutralRgb;

      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.fill();
    });

    particlesRaf = window.requestAnimationFrame(renderParticlesFrame);
  }

  function startParticlesLoop() {
    if (!particlesCanvas || prefersReducedMotion() || document.hidden || !stageInView) {
      return;
    }
    if (particlesRaf === null) {
      particlesRaf = window.requestAnimationFrame(renderParticlesFrame);
    }
  }

  if (particlesCanvas && stageSection) {
    if (prefersReducedMotion()) {
      const ctx = particlesCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, particlesCanvas.width, particlesCanvas.height);
    } else {
      resizeParticlesCanvas();
      startParticlesLoop();

      let resizeTimer = null;
      window.addEventListener(
        "resize",
        () => {
          window.clearTimeout(resizeTimer);
          resizeTimer = window.setTimeout(resizeParticlesCanvas, 120);
        },
        { passive: true }
      );

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          stopParticlesLoop();
        } else {
          startParticlesLoop();
        }
      });

      if ("IntersectionObserver" in window) {
        const stageObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              stageInView = entry.isIntersecting;
              if (stageInView) {
                startParticlesLoop();
              } else {
                stopParticlesLoop();
              }
            });
          },
          { threshold: 0.05 }
        );
        stageObserver.observe(stageSection);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Wire Up Theme, Accent & Personalizer Events
     ------------------------------------------------------------------------ */
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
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
      applyOwnerDetails();
      syncCustomizerInputs();
      updateLivePreview();
      setAngle("front", { stopSpin: true });
      clearPrefs();

      showToast("Reset to defaults.");
    });
  }

  /* ------------------------------------------------------------------------
     8. Project Filter Tabs (.filter-btn, .project-card)
     Supports click and ArrowLeft / ArrowRight / Home / End keyboard nav.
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
      const matches = selectedFilter === "all" || category === selectedFilter;
      card.hidden = !matches;
    });

    if (moveFocus) {
      targetTab.focus();
    }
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
      tab.addEventListener("click", () => {
        activateFilterTab(tab);
      });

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
     9. Mobile Navigation (#nav-toggle, #site-nav) & Sticky Header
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
      link.addEventListener("click", () => {
        setNavOpen(false);
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
        const focusWasInsideNav = siteNav.contains(document.activeElement);
        setNavOpen(false);
        if (focusWasInsideNav) {
          navToggle.focus();
        }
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
     10. Scroll Reveal (.reveal)
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll(".reveal");

  if (revealEls.length > 0) {
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.12,
          rootMargin: "0px 0px -32px 0px",
        }
      );

      revealEls.forEach((el) => revealObserver.observe(el));
    }
  }

  /* ------------------------------------------------------------------------
     11. Copy Email Button (#copy-email)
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
     12. Contact Form Validation (#contact-form)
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
     13. Dynamic Footer Year (#footer-year)
     ------------------------------------------------------------------------ */
  const footerYearEl = document.getElementById("footer-year");
  if (footerYearEl) {
    footerYearEl.textContent = String(new Date().getFullYear());
  }
})();
