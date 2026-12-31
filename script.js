/* ==========================================================================
   AYAN MANSURI — Clean Single-Page Idol Card (script.js)
   Phase 13: Locked-60fps traveling liquid water-wave name, living top-center
   3D avatar with direct 8-angle 360° finger rotation & inertia spin, 5-frame
   3D collectible companion bluebird (entrance swoop, shoulder perch, landing
   squash, periodic chirps, tap loop/barrel-roll & scroll-following flight),
   Apple dust motes, side-by-side portfolio shelf, scroll progress, skill
   bars, quick-jump dock, and one-tap copy toast.
   Zero dependencies, pure ES6 IIFE, strict mode, all DOM queries guarded.
   ========================================================================== */

(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Progressive Enhancement, Helpers & Motion Preference
     ------------------------------------------------------------------------ */
  document.documentElement.classList.add("js-enabled");

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  const mobileQuery = window.matchMedia
    ? window.matchMedia("(max-width: 768px)")
    : null;

  const prefersReducedMotion = () =>
    Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  const isMobileView = () =>
    mobileQuery ? mobileQuery.matches : window.innerWidth <= 768;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const wrapDeg = (deg) => ((deg % 360) + 360) % 360;
  const shortestDeltaDeg = (from, to) => {
    const diff = wrapDeg(to - from);
    return diff > 180 ? diff - 360 : diff;
  };

  // Cache last written strings so unchanged frames skip DOM writes completely.
  const styleCache = Object.create(null);

  function setTransform(el, value, key) {
    if (!el || styleCache[key] === value) return;
    styleCache[key] = value;
    el.style.transform = value;
  }

  function setOpacity(el, value, key) {
    if (!el || styleCache[key] === value) return;
    styleCache[key] = value;
    el.style.opacity = value;
  }

  /* ------------------------------------------------------------------------
     2. DOM References (all safely guarded)
     ------------------------------------------------------------------------ */
  const waveChars = Array.from(
    document.querySelectorAll("#wave-name .wave-char")
  );
  const waterRibbonPath = document.getElementById("water-ribbon-path");

  const idolStage = document.getElementById("idol-stage");
  const idolRig = document.getElementById("idol-rig");
  const idolFigure = document.getElementById("idol-figure");
  const idolImgs = Array.from(
    document.querySelectorAll(".idol-img[data-angle]")
  );
  const idolShadow =
    document.getElementById("idol-shadow") ||
    document.querySelector(".idol-shadow");
  const idolCastShadow = document.getElementById("idol-cast-shadow");
  const stageHalo = document.getElementById("stage-halo");
  const floorRipple = document.getElementById("floor-ripple");

  const skyBird = document.getElementById("sky-bird");
  const birdFrames = skyBird
    ? Array.from(skyBird.querySelectorAll(".bird-frame[data-bird-frame]"))
    : [];

  const particlesCanvas = document.getElementById("stage-particles");
  const footerYearEl = document.getElementById("footer-year");

  /* ------------------------------------------------------------------------
     3. Dynamic Footer Year
     ------------------------------------------------------------------------ */
  if (footerYearEl) {
    footerYearEl.textContent = String(new Date().getFullYear());
  }

  /* ------------------------------------------------------------------------
     4. 8-Angle 360° Turntable State & Helpers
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

  let yaw = 0; // continuous 0..360°
  let yawVel = 0; // deg per 60Hz frame
  let targetYaw = null; // shortest-arc spring target for keyboard arrow stepping
  let activeAngleName = "";
  let isDragging = false;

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

  function syncActiveAngle(force = false) {
    if (idolImgs.length === 0) return;
    const nearest = findNearestAngle(yaw);
    if (!force && nearest.name === activeAngleName) return;

    activeAngleName = nearest.name;
    idolImgs.forEach((img) => {
      img.classList.toggle("is-active", img.dataset.angle === nearest.name);
    });
  }

  function stepAngle(delta) {
    yawVel = 0;
    const base = targetYaw !== null ? targetYaw : yaw;
    const current = findNearestAngle(base);
    const idx = ANGLES.findIndex((a) => a.name === current.name);
    const nextIdx = (idx + delta + ANGLES.length * 4) % ANGLES.length;
    const nextDeg = ANGLES[nextIdx].deg;

    if (prefersReducedMotion()) {
      yaw = nextDeg;
      targetYaw = null;
      syncActiveAngle(true);
      positionBirdStatic();
    } else {
      targetYaw = nextDeg;
    }
  }

  /* ------------------------------------------------------------------------
     5. Traveling Water Ribbon SVG Path Generator
     Builds a smooth 24-sample undulating wave across viewBox "0 0 280 18".
     ------------------------------------------------------------------------ */
  const RIBBON_SAMPLES = 24;
  const RIBBON_X_START = 4;
  const RIBBON_X_END = 276;
  const RIBBON_CENTER_Y = 9;

  function buildWaterRibbonPath(time) {
    let d = "";
    const span = RIBBON_X_END - RIBBON_X_START;

    for (let i = 0; i < RIBBON_SAMPLES; i += 1) {
      const progress = i / (RIBBON_SAMPLES - 1);
      const x = RIBBON_X_START + progress * span;
      const envelope = Math.sin(progress * Math.PI);
      const primary = Math.sin(progress * Math.PI * 3.5 - time * 2.2) * 4.4;
      const secondary = Math.sin(progress * Math.PI * 6.0 + time * 1.45) * 1.4;
      const y =
        RIBBON_CENTER_Y + (primary + secondary) * (0.28 + 0.72 * envelope);

      d +=
        i === 0
          ? `M ${x.toFixed(1)} ${y.toFixed(2)}`
          : ` L ${x.toFixed(1)} ${y.toFixed(2)}`;
    }
    return d;
  }

  /* ------------------------------------------------------------------------
     6. Ambient Floating Dust Motes Canvas (#stage-particles)
     18 airy Apple-tinted motes on desktop, 12 on mobile (<= 768px), DPR <= 2.
     ------------------------------------------------------------------------ */
  const APPLE_PARTICLE_RGB = [
    "0, 122, 255",   // Apple Blue
    "48, 176, 199",  // Apple Teal
    "110, 110, 115", // Soft Cool Slate
  ];

  let dustMotes = [];
  let birdSparkles = [];
  let canvasWidth = 0;
  let canvasHeight = 0;
  let pointerX = null;
  let pointerY = null;

  const BIRD_SPARKLE_RGB = [
    "0, 122, 255",   // Apple Blue
    "90, 200, 250",  // Sky Cyan
    "255, 255, 255", // Pearl White
  ];

  function emitBirdSparkle(x, y, vx, vy, burst = false) {
    if (!particlesCanvas || prefersReducedMotion()) return;
    const cap = burst ? 22 : 14;
    if (birdSparkles.length >= cap) {
      birdSparkles.shift();
    }
    const spread = burst ? 1.8 : 0.75;
    birdSparkles.push({
      x: x + (Math.random() - 0.5) * (burst ? 16 : 8),
      y: y + (Math.random() - 0.5) * (burst ? 14 : 7),
      vx: -vx * 0.004 + (Math.random() - 0.5) * spread,
      vy: -vy * 0.004 - 0.25 + (Math.random() - 0.5) * spread,
      r: burst ? 1.5 + Math.random() * 1.6 : 1.1 + Math.random() * 1.3,
      life: 1.0,
      decay: burst ? 0.028 + Math.random() * 0.015 : 0.032 + Math.random() * 0.015,
      rgb: BIRD_SPARKLE_RGB[Math.floor(Math.random() * BIRD_SPARKLE_RGB.length)],
    });
  }

  function createDustMote(w, h) {
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.9 + Math.random() * 1.7,
      vx: (Math.random() - 0.5) * 0.2,
      vy: -0.07 - Math.random() * 0.18,
      ox: 0,
      oy: 0,
      alpha: 0.14 + Math.random() * 0.14,
      colorIndex: Math.floor(Math.random() * 3),
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.009 + Math.random() * 0.012,
    };
  }

  function resizeParticlesCanvas() {
    if (!particlesCanvas) return;
    canvasWidth = Math.max(1, window.innerWidth);
    canvasHeight = Math.max(1, window.innerHeight);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    particlesCanvas.width = Math.round(canvasWidth * dpr);
    particlesCanvas.height = Math.round(canvasHeight * dpr);

    const ctx = particlesCanvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const targetCount = isMobileView() ? 12 : 18;
    if (dustMotes.length !== targetCount) {
      dustMotes = Array.from({ length: targetCount }, () =>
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
    const damp = Math.pow(0.92, dtFrames);

    for (let i = 0; i < dustMotes.length; i += 1) {
      const m = dustMotes[i];

      if (pointerX !== null && pointerY !== null) {
        const dx = m.x - pointerX;
        const dy = m.y - pointerY;
        const distSq = dx * dx + dy * dy;
        const radius = 115;
        if (distSq > 4 && distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          const push = (1 - dist / radius) * 0.36 * dtFrames;
          m.ox += (dx / dist) * push - (dy / dist) * push * 0.32;
          m.oy += (dy / dist) * push + (dx / dist) * push * 0.32;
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

      const twinkle = 0.65 + 0.35 * Math.sin(m.phase);
      const alpha = clamp(m.alpha * twinkle, 0.12, 0.28);
      const rgb = APPLE_PARTICLE_RGB[m.colorIndex] || APPLE_PARTICLE_RGB[0];

      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // Wind-sparkle trail emitted by flying companion bird
    for (let i = birdSparkles.length - 1; i >= 0; i -= 1) {
      const s = birdSparkles[i];
      s.x += s.vx * dtFrames;
      s.y += s.vy * dtFrames;
      s.life -= s.decay * dtFrames;

      if (s.life <= 0) {
        birdSparkles.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.45 + 0.55 * s.life), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.rgb}, ${(s.life * 0.48).toFixed(3)})`;
      ctx.fill();
    }
  }

  /* ------------------------------------------------------------------------
     7. Direct 1:1 Finger Drag Rotation, Inertia Spin & Tap Ripple
     ------------------------------------------------------------------------ */
  let leanTargetX = 0; // px, clamped to ±22
  let leanTargetY = 0; // px, clamped to ±14
  let leanX = 0;
  let leanY = 0;
  let tiltTargetX = 0; // deg, clamped to ±10
  let tiltTargetY = 0; // deg, clamped to ±12
  let tiltX = 0;
  let tiltY = 0;

  let hopY = 0;
  let hopVel = 0;

  let lightTargetX = -0.32;
  let lightTargetY = -0.28;
  let lightX = -0.32;
  let lightY = -0.28;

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

  function triggerTapBounce() {
    if (!prefersReducedMotion()) {
      hopVel = -125;
    }
    triggerFloorRipple();
  }

  function resetLeanTargets() {
    leanTargetX = 0;
    leanTargetY = 0;
    tiltTargetX = 0;
    tiltTargetY = 0;
    lightTargetX = -0.32;
    lightTargetY = -0.28;
  }

  function setDraggingClasses(active) {
    if (idolStage) idolStage.classList.toggle("is-dragging", active);
    if (idolFigure) idolFigure.classList.toggle("is-dragging", active);
  }

  // Gentle desktop mouse-move parallax (never overwrites active finger drag!)
  window.addEventListener(
    "pointermove",
    (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;

      if (
        event.pointerType === "mouse" &&
        !isDragging &&
        !prefersReducedMotion()
      ) {
        const vw = Math.max(1, window.innerWidth);
        const vh = Math.max(1, window.innerHeight);
        const nx = clamp((event.clientX / vw) * 2 - 1, -1, 1);
        const ny = clamp((event.clientY / vh) * 2 - 1, -1, 1);

        leanTargetX = nx * 10;
        leanTargetY = ny * 7;
        tiltTargetY = nx * 8;
        tiltTargetX = -ny * 6.5;
        lightTargetX = nx * 0.85;
        lightTargetY = ny * 0.75;
      }
    },
    { passive: true }
  );

  document.addEventListener("pointerleave", () => {
    pointerX = null;
    pointerY = null;
    if (!isDragging) {
      resetLeanTargets();
    }
  });

  // Direct 360° finger drag rotation on #idol-figure
  if (idolFigure) {
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let startTime = 0;
    let velocitySamples = [];

    const pushVelocitySample = (x, now) => {
      velocitySamples.push({ x, t: now });
      const cutoff = now - 85;
      while (velocitySamples.length > 2 && velocitySamples[0].t < cutoff) {
        velocitySamples.shift();
      }
    };

    const computeVelocityPxPerMs = (now) => {
      const cutoff = now - 95;
      const recent = velocitySamples.filter((s) => s.t >= cutoff);
      if (recent.length < 2) return 0;
      const first = recent[0];
      const last = recent[recent.length - 1];
      const dt = last.t - first.t;
      return dt > 4 ? (last.x - first.x) / dt : 0;
    };

    const finishDrag = (event) => {
      if (activePointerId === null || event.pointerId !== activePointerId) {
        return;
      }

      if (idolFigure.hasPointerCapture) {
        try {
          if (idolFigure.hasPointerCapture(activePointerId)) {
            idolFigure.releasePointerCapture(activePointerId);
          }
        } catch {
          // Ignore release errors.
        }
      }

      const isCancelled = event.type === "pointercancel";
      const now = performance.now();
      const totalDist = Math.hypot(
        event.clientX - startX,
        event.clientY - startY
      );
      const elapsed = now - startTime;
      const wasTap = !isCancelled && totalDist < 10 && elapsed < 320;

      if (!wasTap && !isCancelled && !prefersReducedMotion()) {
        const vx = computeVelocityPxPerMs(now);
        const degPerPx = window.innerWidth <= 860 ? 0.72 : 0.88;
        // Positive right flick spins positively right (front -> right -> side-right -> back).
        yawVel = clamp(vx * 16.67 * degPerPx, -15, 15);
      }

      activePointerId = null;
      isDragging = false;
      velocitySamples = [];
      setDraggingClasses(false);
      resetLeanTargets();

      if (wasTap) {
        triggerTapBounce();
      }
    };

    idolFigure.addEventListener("pointerdown", (event) => {
      if (event.isPrimary === false) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      const now = performance.now();
      activePointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      lastX = event.clientX;
      startTime = now;
      velocitySamples = [{ x: event.clientX, t: now }];

      yawVel = 0;
      targetYaw = null;
      isDragging = true;
      setDraggingClasses(true);

      try {
        idolFigure.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors.
      }
    });

    idolFigure.addEventListener("pointermove", (event) => {
      if (activePointerId === null || event.pointerId !== activePointerId) {
        return;
      }

      const now = performance.now();
      const stepDx = event.clientX - lastX;
      const totalDx = event.clientX - startX;
      const totalDy = event.clientY - startY;
      lastX = event.clientX;

      const degPerPx = window.innerWidth <= 860 ? 0.72 : 0.88;
      // Positive stepDx (drag right) spins positively right through ANGLES.
      yaw = wrapDeg(yaw + stepDx * degPerPx);
      pushVelocitySample(event.clientX, now);

      leanTargetX = clamp(totalDx * 0.25, -22, 22);
      leanTargetY = clamp(totalDy * 0.18, -14, 14);
      tiltTargetY = clamp(totalDx * 0.18, -12, 12);
      tiltTargetX = clamp(-totalDy * 0.14, -10, 10);

      syncActiveAngle();
      if (prefersReducedMotion()) {
        positionBirdStatic();
      }
    });

    idolFigure.addEventListener("pointerup", finishDrag);
    idolFigure.addEventListener("pointercancel", finishDrag);
  }

  // Keyboard 360° rotation & tap bounce on focused #idol-stage
  if (idolStage) {
    idolStage.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        stepAngle(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepAngle(-1);
      } else if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        triggerTapBounce();
      }
    });
  }

  /* ------------------------------------------------------------------------
     8. 12-Frame 3D Collectible Companion Bird (#sky-bird)
     ------------------------------------------------------------------------ */
  const birdChirpEl = document.getElementById("bird-chirp");

  const SHOULDER_ANCHORS = {
    front: { x: 0.635, y: 0.334, facing: 1 },
    right: { x: 0.64, y: 0.338, facing: 1 },
    "side-right": { x: 0.395, y: 0.288, facing: -1 },
    "back-right": { x: 0.4, y: 0.295, facing: -1 },
    back: { x: 0.65, y: 0.33, facing: 1 },
    "back-left": { x: 0.635, y: 0.335, facing: 1 },
    "side-left": { x: 0.6, y: 0.287, facing: 1 },
    left: { x: 0.638, y: 0.334, facing: 1 },
  };

  const FLY_CYCLE = ["fly-up", "fly-glide", "fly-down", "fly-glide"];

  // Handcrafted frame-by-frame shoulder behaviors (each beat runs with smooth 60fps spring easing)
  const PERCH_SEQUENCES = {
    blink: {
      weight: 3,
      steps: [
        { frame: "sit-sleepy", dur: 0.055, bobY: 0.3, tilt: 0, sx: 1.01, sy: 0.99 },
        { frame: "sit-blink", dur: 0.115, bobY: 0.6, tilt: 0, sx: 1.02, sy: 0.98 },
        { frame: "sit-sleepy", dur: 0.06, bobY: 0.3, tilt: 0, sx: 1.01, sy: 0.99 },
        { frame: "sit", dur: 0.09, bobY: 0, tilt: 0, sx: 1, sy: 1 },
      ],
    },
    "double-blink": {
      weight: 2,
      steps: [
        { frame: "sit-sleepy", dur: 0.05, bobY: 0.3, tilt: 0, sx: 1.01, sy: 0.99 },
        { frame: "sit-blink", dur: 0.095, bobY: 0.5, tilt: 0, sx: 1.02, sy: 0.98 },
        { frame: "sit-sleepy", dur: 0.05, bobY: 0.2, tilt: 0, sx: 1.01, sy: 0.99 },
        { frame: "sit", dur: 0.11, bobY: 0, tilt: 0, sx: 1, sy: 1 },
        { frame: "sit-sleepy", dur: 0.05, bobY: 0.3, tilt: 0, sx: 1.01, sy: 0.99 },
        { frame: "sit-blink", dur: 0.105, bobY: 0.5, tilt: 0, sx: 1.02, sy: 0.98 },
        { frame: "sit-sleepy", dur: 0.055, bobY: 0.2, tilt: 0, sx: 1.01, sy: 0.99 },
        { frame: "sit", dur: 0.1, bobY: 0, tilt: 0, sx: 1, sy: 1 },
      ],
    },
    "curious-tilt": {
      weight: 2.5,
      steps: [
        { frame: "sit-tilt", dur: 0.52, bobY: -1.4, tilt: -2.2, sx: 0.99, sy: 1.02 },
        { frame: "sit-blink", dur: 0.1, bobY: -0.6, tilt: -1.0, sx: 1.01, sy: 0.99 },
        { frame: "sit-tilt", dur: 0.42, bobY: -1.2, tilt: 2.0, sx: 0.99, sy: 1.02 },
        { frame: "sit", dur: 0.12, bobY: 0, tilt: 0, sx: 1, sy: 1 },
      ],
    },
    "look-around": {
      weight: 2.5,
      steps: [
        { frame: "sit-tilt", dur: 0.3, bobY: -0.8, tilt: 1.6, sx: 0.99, sy: 1.01 },
        { frame: "sit-look", dur: 0.58, bobY: -1.2, tilt: 2.5, sx: 0.99, sy: 1.015 },
        { frame: "sit-look", dur: 0.18, bobY: 0.2, tilt: 1.4, sx: 1.01, sy: 0.99 },
        { frame: "sit-tilt", dur: 0.28, bobY: -0.6, tilt: -1.2, sx: 1, sy: 1.01 },
        { frame: "sit", dur: 0.12, bobY: 0, tilt: 0, sx: 1, sy: 1 },
      ],
    },
    "chirp-song": {
      weight: 2.8,
      steps: [
        { frame: "sit-chirp", dur: 0.18, bobY: -3.4, tilt: -3.2, sx: 0.96, sy: 1.05, chirp: true, note: "♪" },
        { frame: "sit-happy", dur: 0.21, bobY: -0.9, tilt: 2.4, sx: 1.04, sy: 0.97, chirp: true, note: "♫" },
        { frame: "sit-chirp", dur: 0.17, bobY: -3.8, tilt: -2.8, sx: 0.95, sy: 1.06, chirp: true, note: "♪" },
        { frame: "sit-happy", dur: 0.28, bobY: -1.1, tilt: 1.8, sx: 1.03, sy: 0.98, chirp: true, note: "♫" },
        { frame: "sit-sleepy", dur: 0.08, bobY: 0.4, tilt: 0.4, sx: 1.02, sy: 0.98 },
        { frame: "sit", dur: 0.14, bobY: 0, tilt: 0, sx: 1, sy: 1 },
      ],
    },
    wave: {
      weight: 2.2,
      steps: [
        { frame: "sit-wave", dur: 0.26, bobY: -2.8, tilt: -3.2, sx: 0.98, sy: 1.03, chirp: true, note: "♪" },
        { frame: "sit-happy", dur: 0.19, bobY: -0.6, tilt: 2.0, sx: 1.03, sy: 0.98 },
        { frame: "sit-wave", dur: 0.28, bobY: -3.2, tilt: -3.8, sx: 0.97, sy: 1.04, chirp: true, note: "♪" },
        { frame: "sit-flutter", dur: 0.13, bobY: -4.2, tilt: 1.5, sx: 1.03, sy: 1.02, sparkle: 3 },
        { frame: "sit-wave", dur: 0.22, bobY: -1.8, tilt: -2.0, sx: 0.99, sy: 1.01 },
        { frame: "sit", dur: 0.14, bobY: 0, tilt: 0, sx: 1, sy: 1 },
      ],
    },
    "ruffle-flutter": {
      weight: 2.0,
      steps: [
        { frame: "sit-sleepy", dur: 0.1, bobY: 1.2, tilt: 0, sx: 1.06, sy: 0.93 },
        { frame: "sit-flutter", dur: 0.12, bobY: -5.4, tilt: -3.0, sx: 0.98, sy: 1.05, sparkle: 3 },
        { frame: "sit", dur: 0.085, bobY: -1.2, tilt: 1.2, sx: 1.04, sy: 0.96 },
        { frame: "sit-flutter", dur: 0.125, bobY: -6.0, tilt: 3.0, sx: 0.98, sy: 1.06, sparkle: 4 },
        { frame: "sit-flutter", dur: 0.1, bobY: -2.8, tilt: -1.8, sx: 1.03, sy: 0.99 },
        { frame: "sit-happy", dur: 0.28, bobY: -0.6, tilt: 1.5, sx: 1.03, sy: 0.98, chirp: true, note: "♪" },
        { frame: "sit", dur: 0.14, bobY: 0, tilt: 0, sx: 1, sy: 1 },
      ],
    },
    "cozy-doze": {
      weight: 1.6,
      steps: [
        { frame: "sit-sleepy", dur: 0.48, bobY: 0.8, tilt: -1.2, sx: 1.04, sy: 0.96 },
        { frame: "sit-blink", dur: 0.56, bobY: 1.2, tilt: -1.8, sx: 1.05, sy: 0.95 },
        { frame: "sit-sleepy", dur: 0.3, bobY: 0.5, tilt: 0.8, sx: 1.02, sy: 0.98 },
        { frame: "sit-chirp", dur: 0.15, bobY: -2.4, tilt: -2.2, sx: 0.97, sy: 1.04, chirp: true, note: "♪" },
        { frame: "sit", dur: 0.14, bobY: 0, tilt: 0, sx: 1, sy: 1 },
      ],
    },
  };

  const PERCH_SEQ_KEYS = Object.keys(PERCH_SEQUENCES);

  let birdMode = "entering"; // "entering" | "perched" | "following"
  let birdX = -45;
  let birdY = 90;
  let bvx = 240;
  let bvy = 18;
  let birdFacingSign = -1; // 1 = left-facing (native), -1 = right-facing
  let birdFacingVisual = -1;
  let wingBeatPhase = 0;
  let flapBoost = 0;
  let glideHold = 0;
  let landTimer = 0;
  let chirpTimer = 0;
  let loopTimer = 0;
  const LOOP_DURATION = 1.15;
  let rollTimer = 0;
  const ROLL_DURATION = 0.55;
  let birdTapCooldown = 0;
  let sparkleCooldown = 0;
  let prevScrollY = window.scrollY || window.pageYOffset || 0;
  let smoothScrollVel = 0;
  let lastBirdFlying = null;
  let lastBirdPerched = null;
  let lastBirdChirping = null;
  let lastChirpNote = "♪";
  let activeBirdFrame = "";
  let birdInitialized = false;

  // Frame-by-frame perched action director state
  let perchSeqName = "";
  let perchStepIdx = -1;
  let perchStepElapsed = 0;
  let perchIdleWait = 0.85;
  let lastPerchSeqName = "";
  let pendingWelcomeWave = true;
  let perchAnimBobY = 0;
  let perchAnimTilt = 0;
  let perchAnimSx = 1;
  let perchAnimSy = 1;

  function setBirdFrame(frameName) {
    if (birdFrames.length === 0 || frameName === activeBirdFrame) return;
    activeBirdFrame = frameName;
    birdFrames.forEach((frame) => {
      frame.classList.toggle(
        "is-active",
        frame.dataset.birdFrame === frameName
      );
    });
  }

  function setBirdChirping(isChirping, noteSymbol) {
    if (!skyBird) return;
    if (noteSymbol && birdChirpEl && noteSymbol !== lastChirpNote) {
      lastChirpNote = noteSymbol;
      birdChirpEl.textContent = noteSymbol;
    }
    if (lastBirdChirping === isChirping) return;
    lastBirdChirping = isChirping;
    skyBird.classList.toggle("is-chirping", isChirping);
  }

  function startPerchSequence(seqName) {
    const seq = PERCH_SEQUENCES[seqName];
    if (!seq || !seq.steps.length) return;
    perchSeqName = seqName;
    lastPerchSeqName = seqName;
    perchStepIdx = 0;
    perchStepElapsed = 0;
    const first = seq.steps[0];
    if (first.sparkle) {
      for (let i = 0; i < first.sparkle; i += 1) {
        emitBirdSparkle(birdX, birdY - 22, (Math.random() - 0.5) * 90, -55, true);
      }
    }
  }

  function pickNextPerchSequence() {
    let total = 0;
    const candidates = [];
    for (let i = 0; i < PERCH_SEQ_KEYS.length; i += 1) {
      const key = PERCH_SEQ_KEYS[i];
      if (key === lastPerchSeqName) continue;
      const weight = PERCH_SEQUENCES[key].weight;
      total += weight;
      candidates.push({ key, acc: total });
    }
    const r = Math.random() * total;
    for (let i = 0; i < candidates.length; i += 1) {
      if (r <= candidates[i].acc) return candidates[i].key;
    }
    return "blink";
  }

  function resetPerchSequence(waitSec = 1.4) {
    perchSeqName = "";
    perchStepIdx = -1;
    perchStepElapsed = 0;
    perchIdleWait = waitSec;
  }

  function syncBirdClasses(flying, perched) {
    if (!skyBird) return;
    if (lastBirdFlying !== flying) {
      lastBirdFlying = flying;
      skyBird.classList.toggle("is-flying", flying);
    }
    if (lastBirdPerched !== perched) {
      lastBirdPerched = perched;
      skyBird.classList.toggle("is-perched", perched);
    }
  }

  function getFollowingTarget(vw, vh, scrollVel, time, scrollProgress = 0) {
    if (vw > 900) {
      const marginBase = Math.min(vw - 54, vw * 0.5 + 360 + 58);
      const tx = clamp(
        marginBase - scrollProgress * 10 + Math.sin(time * 1.15) * 24,
        vw * 0.5 + 372,
        vw - 44
      );
      const scrollLead = clamp(scrollVel * 0.045, -55, 75);
      const baseY = clamp(
        vh * (0.28 + 0.1 * scrollProgress) + scrollLead,
        84,
        vh - 120
      );
      const ty = clamp(
        baseY + Math.sin(time * 1.75) * 20,
        64,
        vh - 96
      );
      return { x: tx, y: ty };
    }

    const tx = clamp(
      vw - 46 + Math.sin(time * 1.25) * 11,
      46,
      vw - 36
    );
    const scrollLead = clamp(scrollVel * 0.035, -24, 38);
    const ty = clamp(
      vh * 0.14 + scrollLead + Math.sin(time * 1.85) * 9,
      54,
      vh * 0.26
    );
    return { x: tx, y: ty };
  }

  function initBirdPosition() {
    if (!skyBird) return;
    birdInitialized = true;
    const initScroll = window.scrollY || window.pageYOffset || 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const figRect = idolFigure ? idolFigure.getBoundingClientRect() : null;
    prevScrollY = initScroll;

    if (initScroll <= 110 && (!figRect || figRect.bottom > 180)) {
      birdMode = "entering";
      birdX = -45;
      birdY = Math.max(48, (figRect ? figRect.top : 140) - 70);
      bvx = 250;
      bvy = 18;
      birdFacingSign = -1;
      birdFacingVisual = -1;
      setBirdFrame("fly-glide");
      setBirdChirping(false);
      syncBirdClasses(true, false);
    } else {
      const target = getFollowingTarget(vw, vh, 0, 0, 0.35);
      birdMode = "following";
      birdX = target.x;
      birdY = target.y;
      bvx = 0;
      bvy = 0;
      birdFacingSign = 1;
      birdFacingVisual = 1;
      setBirdFrame("fly-glide");
      setBirdChirping(false);
      syncBirdClasses(true, false);
    }
  }

  function positionBirdStatic() {
    if (!skyBird) return;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const figRect = idolFigure ? idolFigure.getBoundingClientRect() : null;
    const angleKey = activeAngleName || "front";
    const anchor = SHOULDER_ANCHORS[angleKey] || SHOULDER_ANCHORS.front;
    const birdScale = figRect
      ? clamp(figRect.width / 270, 0.85, 1.08)
      : 1;

    setBirdChirping(false);

    if (scrollY <= 110 && figRect && figRect.bottom > 180) {
      birdMode = "perched";
      birdX = figRect.left + figRect.width * anchor.x;
      birdY = figRect.top + figRect.height * anchor.y;
      birdFacingSign = anchor.facing;
      birdFacingVisual = anchor.facing;
      setBirdFrame("sit");
      syncBirdClasses(false, true);
      setTransform(
        skyBird,
        `perspective(500px) translate3d(${birdX.toFixed(2)}px, ${birdY.toFixed(2)}px, 0) scale(${(birdScale * anchor.facing).toFixed(4)}, ${birdScale.toFixed(4)})`,
        "bird"
      );
    } else {
      birdMode = "following";
      const target = getFollowingTarget(vw, vh, 0, 0, 0.35);
      birdX = target.x;
      birdY = target.y;
      birdFacingSign = 1;
      birdFacingVisual = 1;
      setBirdFrame("fly-glide");
      syncBirdClasses(false, false);
      setTransform(
        skyBird,
        `perspective(500px) translate3d(${birdX.toFixed(2)}px, ${birdY.toFixed(2)}px, 0) scale(${birdScale.toFixed(4)}, ${birdScale.toFixed(4)})`,
        "bird"
      );
    }
  }

  if (skyBird) {
    skyBird.addEventListener("click", () => {
      if (prefersReducedMotion()) return;

      chirpTimer = 0.72;
      setBirdChirping(true);
      flapBoost = 1.6;

      if (birdMode === "perched") {
        // Celebratory loop arc off the shoulder and gracefully back down
        birdMode = "entering";
        loopTimer = LOOP_DURATION;
        birdTapCooldown = LOOP_DURATION + 0.04;
        bvy -= 145;
        bvx -= 85;
      } else {
        // Mid-air joyful 360° barrel-roll spin
        rollTimer = ROLL_DURATION;
        bvy -= 85;
      }

      for (let i = 0; i < 8; i += 1) {
        emitBirdSparkle(birdX, birdY - 14, bvx, bvy, true);
      }
      startLoop();
    });
  }

  /* ------------------------------------------------------------------------
     9. Unified 60fps Living Animation Loop
     ------------------------------------------------------------------------ */
  let rafId = null;
  let lastTimestamp = 0;
  let simTime = 0;
  let lastRibbonPath = "";

  function applyStaticReducedMotion() {
    waveChars.forEach((charEl, i) => {
      setTransform(charEl, "translate3d(0px, 0px, 0)", `wc${i}`);
    });
    if (waterRibbonPath) {
      const flat = "M 4 9 Q 39 5 74 9 T 144 9 T 214 9 T 276 9";
      if (lastRibbonPath !== flat) {
        lastRibbonPath = flat;
        waterRibbonPath.setAttribute("d", flat);
      }
    }
    syncActiveAngle(true);
    setTransform(idolRig, "translate3d(0px, 0px, 0)", "rig");
    setTransform(idolShadow, "translate3d(-50%, 0, 0) scale(1)", "shadowT");
    setOpacity(idolShadow, "0.68", "shadowO");
    setTransform(
      idolCastShadow,
      "translate3d(-24%, 0, 0) skewX(-30deg) scale(1)",
      "castT"
    );
    setOpacity(idolCastShadow, "0.58", "castO");
    setTransform(stageHalo, "translate3d(-50%, -50%, 0)", "halo");
    positionBirdStatic();

    if (particlesCanvas) {
      const ctx = particlesCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, particlesCanvas.width, particlesCanvas.height);
    }
  }

  function tick(timestamp) {
    rafId = null;
    if (document.hidden || prefersReducedMotion()) return;

    // Perform ALL DOM reads BEFORE any style mutations (zero forced reflow!)
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const docScrollHeight = document.documentElement.scrollHeight;
    const figRect = idolFigure ? idolFigure.getBoundingClientRect() : null;

    if (!birdInitialized) {
      initBirdPosition();
    }

    if (!lastTimestamp) lastTimestamp = timestamp;
    const dtSec = Math.min(
      0.05,
      Math.max(0.001, (timestamp - lastTimestamp) / 1000)
    );
    const dtFrames = dtSec * 60;
    lastTimestamp = timestamp;
    simTime += dtSec;

    // 1. Continuous 360° turntable inertia & keyboard shortest-arc ease
    if (!isDragging) {
      if (targetYaw !== null) {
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
      syncActiveAngle();
    }

    // 2. Dual-harmonic liquid water wave across every letter of AYAN MANSURI
    for (let i = 0; i < waveChars.length; i += 1) {
      const phase = simTime * 2.4 - i * 0.48;
      const waveY =
        Math.sin(phase) * 5.2 + Math.sin(phase * 0.55 + simTime * 0.9) * 1.8;
      const waveX = Math.cos(phase * 0.85) * 1.1;
      const waveRot = Math.cos(phase) * 3.2;

      setTransform(
        waveChars[i],
        `translate3d(${waveX.toFixed(2)}px, ${waveY.toFixed(2)}px, 0) rotate(${waveRot.toFixed(2)}deg)`,
        `wc${i}`
      );
    }

    // 3. Smooth traveling SVG water ribbon beneath the name
    if (waterRibbonPath) {
      const ribbonD = buildWaterRibbonPath(simTime);
      if (ribbonD !== lastRibbonPath) {
        lastRibbonPath = ribbonD;
        waterRibbonPath.setAttribute("d", ribbonD);
      }
    }

    // 4. Instant 1:1 follow while dragging, silky spring return on release
    const smooth = isDragging ? 0.88 : 1 - Math.pow(0.86, dtFrames);
    leanX = lerp(leanX, leanTargetX, smooth);
    leanY = lerp(leanY, leanTargetY, smooth);
    tiltX = lerp(tiltX, tiltTargetX, smooth);
    tiltY = lerp(tiltY, tiltTargetY, smooth);

    const lightSmooth = 1 - Math.pow(0.88, dtFrames);
    lightX = lerp(lightX, lightTargetX, lightSmooth);
    lightY = lerp(lightY, lightTargetY, lightSmooth);

    // 5. Tap spring hop bounce
    if (hopY !== 0 || hopVel !== 0) {
      const hopAcc = -140 * hopY - 14 * hopVel;
      hopVel += hopAcc * dtSec;
      hopY += hopVel * dtSec;
      if (Math.abs(hopY) < 0.05 && Math.abs(hopVel) < 0.4) {
        hopY = 0;
        hopVel = 0;
      }
    }

    // 6. Continuous serene living avatar motion + spinning inertia lean
    const idleFloatY = Math.sin(simTime * 1.45) * 5.5;
    const breath = Math.sin(simTime * 1.45 - 0.5);
    const scaleY = 1 + breath * 0.01;
    const scaleX = 1 - breath * 0.004;
    const idleRotZ = Math.sin(simTime * 0.9) * 1.3;
    const idleRotY = Math.sin(simTime * 0.65) * 3.0;

    const rigX = clamp(leanX, -22, 22);
    const rigY = idleFloatY + clamp(leanY, -14, 14) + hopY;
    const rotX = clamp(tiltX, -12, 12);
    const rotY = clamp(idleRotY + tiltY + yawVel * 0.7, -18, 18);
    const rotZ = clamp(idleRotZ + leanX * 0.1 + yawVel * 0.16, -7, 7);

    setTransform(
      idolRig,
      `perspective(1000px) translate3d(${rigX.toFixed(2)}px, ${rigY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`,
      "rig"
    );

    // 7. Real-time contact & directional cast shadow sync
    const liftNorm = clamp(-rigY / 28, -0.5, 1.3);
    const contactScale = clamp(1 - liftNorm * 0.14, 0.72, 1.12);
    const contactOpacity = clamp(0.68 - liftNorm * 0.22, 0.24, 0.84);
    const castScale = clamp(1 - liftNorm * 0.1, 0.78, 1.16);
    const castOpacity = clamp(contactOpacity * 0.84, 0.18, 0.72);

    setTransform(
      idolShadow,
      `translate3d(calc(-50% + ${(rigX * 0.68).toFixed(1)}px), 0, 0) scale(${contactScale.toFixed(3)})`,
      "shadowT"
    );
    setOpacity(idolShadow, contactOpacity.toFixed(3), "shadowO");

    setTransform(
      idolCastShadow,
      `translate3d(calc(-24% + ${(rigX * 0.88).toFixed(1)}px), 0, 0) skewX(-30deg) scale(${castScale.toFixed(3)})`,
      "castT"
    );
    setOpacity(idolCastShadow, castOpacity.toFixed(3), "castO");

    // 8. Subtle GPU-translated softbox halo
    const haloShiftX = (lightX * 26).toFixed(1);
    const haloShiftY = (lightY * 20).toFixed(1);
    setTransform(
      stageHalo,
      `translate3d(calc(-50% + ${haloShiftX}px), calc(-50% + ${haloShiftY}px), 0)`,
      "halo"
    );

    // 9. 5-Frame 3D Collectible Bird (#sky-bird) Physics & Sprite Choreography
    if (skyBird) {
      const wasPerched = birdMode === "perched";
      const rawScrollVel = clamp((scrollY - prevScrollY) / dtSec, -2400, 2400);
      prevScrollY = scrollY;
      smoothScrollVel = lerp(
        smoothScrollVel,
        rawScrollVel,
        1 - Math.pow(0.84, dtFrames)
      );

      const maxScroll = Math.max(1, docScrollHeight - vh);
      const scrollProgress = clamp(scrollY / maxScroll, 0, 1);

      birdTapCooldown = Math.max(0, birdTapCooldown - dtSec);
      flapBoost = Math.max(0, flapBoost - dtSec * 1.4);
      landTimer = Math.max(0, landTimer - dtSec);
      chirpTimer = Math.max(0, chirpTimer - dtSec);
      loopTimer = Math.max(0, loopTimer - dtSec);
      rollTimer = Math.max(0, rollTimer - dtSec);

      const angleKey = activeAngleName || "front";
      const anchor = SHOULDER_ANCHORS[angleKey] || SHOULDER_ANCHORS.front;
      const nearTop = scrollY <= 110 && Boolean(figRect && figRect.bottom > 180);
      const isSpinningNow = isDragging || Math.abs(yawVel) > 0.35;
      const birdScale = figRect
        ? clamp(figRect.width / 270, 0.85, 1.08)
        : 1;

      let shoulderX = vw * 0.5 + 36;
      let shoulderY = 220;
      if (figRect) {
        shoulderX = figRect.left + figRect.width * anchor.x;
        shoulderY = figRect.top + figRect.height * anchor.y;
      }

      if (nearTop) {
        if (birdMode === "following") {
          birdMode = "entering";
          loopTimer = 0;
          flapBoost = Math.max(flapBoost, 0.7);
        } else if (birdMode === "perched" && isSpinningNow) {
          birdMode = "entering";
          bvy -= 48;
          flapBoost = Math.max(flapBoost, 0.65);
        }
      } else {
        birdMode = "following";
        loopTimer = 0;
      }

      let targetX = shoulderX;
      let targetY = shoulderY;

      if (birdMode === "following") {
        const skyTarget = getFollowingTarget(
          vw,
          vh,
          smoothScrollVel,
          simTime,
          scrollProgress
        );
        targetX = skyTarget.x;
        targetY = skyTarget.y;
      } else if (loopTimer > 0) {
        const u = 1 - loopTimer / LOOP_DURATION;
        const arc = Math.sin(u * Math.PI);
        targetX = shoulderX - 55 * arc;
        targetY = shoulderY - 58 * arc;
      } else if (isSpinningNow) {
        targetY = shoulderY - 30;
      }

      if (birdMode === "perched" && !isSpinningNow && birdTapCooldown <= 0) {
        birdX = shoulderX;
        birdY = shoulderY;
        bvx = 0;
        bvy = 0;
      } else {
        const isAerialCruise = birdMode === "following";
        const stiffness = isAerialCruise ? 26 : loopTimer > 0 ? 44 : 38;
        const damping = isAerialCruise ? 8.6 : loopTimer > 0 ? 11.2 : 12.2;

        const ax = stiffness * (targetX - birdX) - damping * bvx;
        const ay = stiffness * (targetY - birdY) - damping * bvy;
        bvx += ax * dtSec;
        bvy += ay * dtSec;
        birdX += bvx * dtSec;
        birdY += bvy * dtSec;

        if (birdMode === "entering" && !isSpinningNow && birdTapCooldown <= 0) {
          const dist = Math.hypot(targetX - birdX, targetY - birdY);
          const speed = Math.hypot(bvx, bvy);
          if (dist < 7 && speed < 26) {
            birdMode = "perched";
            birdX = shoulderX;
            birdY = shoulderY;
            bvx = 0;
            bvy = 0;
          }
        }
      }

      const isPerched = birdMode === "perched";
      if (!wasPerched && isPerched) {
        landTimer = 0.24;
        resetPerchSequence(pendingWelcomeWave ? 0.55 : 0.9);
      } else if (wasPerched && !isPerched) {
        resetPerchSequence(0.95);
        perchAnimBobY = 0;
        perchAnimTilt = 0;
        perchAnimSx = 1;
        perchAnimSy = 1;
      }
      syncBirdClasses(!isPerched, isPerched);

      const speed = Math.hypot(bvx, bvy);

      // Facing direction: face mask when perched; look toward content on calm hover; face velocity in rapid flight
      if (isPerched) {
        birdFacingSign = anchor.facing;
      } else if (Math.abs(bvx) >= 28) {
        birdFacingSign = bvx > 0 ? -1 : 1;
      } else if (nearTop) {
        birdFacingSign = anchor.facing;
      } else {
        birdFacingSign = 1;
      }

      const facingEase = 1 - Math.pow(0.74, dtFrames);
      birdFacingVisual = lerp(birdFacingVisual, birdFacingSign, facingEase);
      if (Math.abs(birdFacingVisual) < 0.14) {
        birdFacingVisual = birdFacingSign * 0.14;
      }

      let drawY = birdY;
      let bankRotY = 0;
      let pitchRotZ = 0;
      let squashX = 1;
      let squashY = 1;

      if (isPerched) {
        const breathScale = 1 + Math.sin(simTime * 2.2) * 0.015;
        let perchBobY = Math.sin(simTime * 1.45) * 1.2;
        let headTilt = Math.sin(simTime * 0.85) * 1.8;

        let targetFrame = "sit";
        let targetBobY = 0;
        let targetTilt = 0;
        let targetSx = 1;
        let targetSy = 1;
        let seqChirping = false;
        let seqNote = "♪";

        if (perchSeqName && perchStepIdx >= 0) {
          const seq = PERCH_SEQUENCES[perchSeqName];
          const step = seq ? seq.steps[perchStepIdx] : null;
          if (step) {
            perchStepElapsed += dtSec;
            if (perchStepElapsed >= step.dur) {
              perchStepElapsed -= step.dur;
              perchStepIdx += 1;
              if (perchStepIdx >= seq.steps.length) {
                resetPerchSequence(1.15 + Math.random() * 1.35);
              } else {
                const nextStep = seq.steps[perchStepIdx];
                if (nextStep.sparkle) {
                  for (let i = 0; i < nextStep.sparkle; i += 1) {
                    emitBirdSparkle(
                      birdX + (Math.random() - 0.5) * 16,
                      birdY - 24,
                      (Math.random() - 0.5) * 95,
                      -55 - Math.random() * 35,
                      true
                    );
                  }
                }
              }
            }
          } else {
            resetPerchSequence(1.3);
          }
        } else {
          perchIdleWait -= dtSec;
          if (perchIdleWait <= 0) {
            if (pendingWelcomeWave) {
              pendingWelcomeWave = false;
              startPerchSequence("wave");
            } else {
              startPerchSequence(pickNextPerchSequence());
            }
          }
        }

        if (perchSeqName && perchStepIdx >= 0) {
          const activeStep = PERCH_SEQUENCES[perchSeqName].steps[perchStepIdx];
          targetFrame = activeStep.frame;
          targetBobY = activeStep.bobY;
          targetTilt = activeStep.tilt;
          targetSx = activeStep.sx;
          targetSy = activeStep.sy;
          seqChirping = Boolean(activeStep.chirp);
          seqNote = activeStep.note || "♪";
        }

        // Smooth 60fps easing between frame key poses
        const poseEase = 1 - Math.pow(0.76, dtFrames);
        perchAnimBobY = lerp(perchAnimBobY, targetBobY, poseEase);
        perchAnimTilt = lerp(perchAnimTilt, targetTilt, poseEase);
        perchAnimSx = lerp(perchAnimSx, targetSx, poseEase);
        perchAnimSy = lerp(perchAnimSy, targetSy, poseEase);

        if (chirpTimer > 0 && !seqChirping) {
          const cu = 1 - chirpTimer / 0.72;
          perchBobY -= Math.abs(Math.sin(cu * Math.PI * 2)) * 2.8;
          setBirdFrame("sit-chirp");
          setBirdChirping(true, "♪");
        } else {
          setBirdFrame(targetFrame);
          setBirdChirping(seqChirping, seqNote);
        }

        if (landTimer > 0) {
          const lu = 1 - landTimer / 0.24;
          const sq = Math.sin(lu * Math.PI) * (1 - lu * 0.35);
          squashX = breathScale * perchAnimSx * (1 + 0.09 * sq);
          squashY = breathScale * perchAnimSy * (1 - 0.1 * sq);
        } else {
          squashX = breathScale * perchAnimSx;
          squashY = breathScale * perchAnimSy;
        }

        drawY += perchBobY + perchAnimBobY;
        pitchRotZ = rotZ * 0.45 + headTilt + perchAnimTilt;
        glideHold = 0;
      } else {
        setBirdChirping(chirpTimer > 0, "♪");

        const isHoveringSpin = nearTop && isSpinningNow;
        const isHighEnergy =
          speed > 55 ||
          bvy < -25 ||
          Math.abs(smoothScrollVel) > 60 ||
          flapBoost > 0.15 ||
          isHoveringSpin ||
          loopTimer > 0 ||
          rollTimer > 0;

        if (isHighEnergy) {
          glideHold = 0;
        } else {
          glideHold -= dtSec;
          if (glideHold <= -0.95) {
            glideHold = 0.78;
          }
        }

        if (glideHold > 0) {
          setBirdFrame("fly-glide");
        } else {
          const transitionsPerSec = clamp(
            11 +
              speed * 0.03 +
              flapBoost * 4.5 +
              (isHoveringSpin ? 3 : 0),
            11,
            16
          );
          wingBeatPhase += transitionsPerSec * dtSec;
          const frameName =
            FLY_CYCLE[Math.floor(wingBeatPhase) % FLY_CYCLE.length];
          setBirdFrame(frameName);
        }

        bankRotY = clamp(-bvx * 0.055, -16, 16);
        const rollAngle =
          rollTimer > 0
            ? (1 - rollTimer / ROLL_DURATION) * 360 * birdFacingSign
            : 0;
        pitchRotZ =
          clamp(-bvy * 0.055 * birdFacingSign, -24, 24) + rollAngle;

        sparkleCooldown -= dtSec;
        if ((speed > 32 || rollTimer > 0) && sparkleCooldown <= 0) {
          sparkleCooldown = 0.055;
          emitBirdSparkle(
            birdX + birdFacingSign * 14,
            drawY - 14,
            bvx,
            bvy,
            false
          );
        }
      }

      setTransform(
        skyBird,
        `perspective(500px) translate3d(${birdX.toFixed(2)}px, ${drawY.toFixed(2)}px, 0) rotateY(${bankRotY.toFixed(2)}deg) rotateZ(${pitchRotZ.toFixed(2)}deg) scale(${(birdFacingVisual * birdScale * squashX).toFixed(4)}, ${(birdScale * squashY).toFixed(4)})`,
        "bird"
      );
    }

    // 10. Ambient floating dust motes & bird wind-sparkle trail
    renderParticles(dtFrames);

    rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (prefersReducedMotion()) {
      applyStaticReducedMotion();
      return;
    }
    if (document.hidden || rafId !== null) return;
    lastTimestamp = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  /* ------------------------------------------------------------------------
     10. Init & Lifecycle Listeners
     ------------------------------------------------------------------------ */
  syncActiveAngle(true);
  if (!prefersReducedMotion()) {
    initBirdPosition();
  }

  if (particlesCanvas) {
    resizeParticlesCanvas();
    let resizeTimer = null;
    window.addEventListener(
      "resize",
      () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resizeParticlesCanvas, 120);
      },
      { passive: true }
    );
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  });

  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener("change", () => {
      if (prefersReducedMotion()) {
        stopLoop();
        applyStaticReducedMotion();
      } else {
        resizeParticlesCanvas();
        initBirdPosition();
        startLoop();
      }
    });
  }

  startLoop();

  /* ------------------------------------------------------------------------
     10. Progressive Reveal & Animated Skill Bars (.reveal, .skills-section)
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  const skillsSection = document.querySelector(".skills-section");

  function fillSkillBars(container) {
    if (!container) return;
    container.querySelectorAll(".skill-item[data-level]").forEach((item) => {
      const fill = item.querySelector(".skill-fill");
      if (!fill) return;
      const raw = Number(item.dataset.level);
      const level = Number.isFinite(raw) ? clamp(raw, 0, 100) : 0;
      fill.style.transform = `scaleX(${(level / 100).toFixed(2)})`;
    });
  }

  function markRevealed(el) {
    el.classList.add("is-visible");
    if (el === skillsSection || el.classList.contains("skills-section")) {
      fillSkillBars(el);
    } else if (skillsSection && el.contains(skillsSection)) {
      fillSkillBars(skillsSection);
    }
  }

  if (revealEls.length > 0) {
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      revealEls.forEach(markRevealed);
      fillSkillBars(skillsSection);
    } else {
      let pendingReveals = revealEls.slice();
      const revealObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              markRevealed(entry.target);
              obs.unobserve(entry.target);
            }
          });
          pendingReveals = pendingReveals.filter(
            (el) => !el.classList.contains("is-visible")
          );
        },
        {
          threshold: 0.01,
          rootMargin: "0px 0px 140px 0px",
        }
      );

      revealEls.forEach((el) => revealObserver.observe(el));

      const revealVisibleInViewport = () => {
        if (pendingReveals.length === 0) {
          window.removeEventListener("scroll", onRevealScroll);
          window.removeEventListener("resize", onRevealScroll);
          return;
        }
        const limitY = window.innerHeight + 100;
        for (let i = pendingReveals.length - 1; i >= 0; i -= 1) {
          const el = pendingReveals[i];
          if (el.getBoundingClientRect().top < limitY) {
            markRevealed(el);
            revealObserver.unobserve(el);
            pendingReveals.splice(i, 1);
          }
        }
      };

      let revealTicking = false;
      function onRevealScroll() {
        if (revealTicking) return;
        revealTicking = true;
        window.requestAnimationFrame(() => {
          revealTicking = false;
          revealVisibleInViewport();
        });
      }

      revealVisibleInViewport();
      window.addEventListener("scroll", onRevealScroll, { passive: true });
      window.addEventListener("resize", onRevealScroll, { passive: true });
    }
  } else if (skillsSection) {
    fillSkillBars(skillsSection);
  }

  /* ------------------------------------------------------------------------
     11. Scroll Progress Bar (#scroll-progress) & Quick-Jump Dock (#quick-dock)
     ------------------------------------------------------------------------ */
  const scrollProgressEl = document.getElementById("scroll-progress");
  const quickDock = document.getElementById("quick-dock");
  const dockLinks = quickDock
    ? Array.from(quickDock.querySelectorAll(".dock-link"))
    : [];

  const dockTargets = dockLinks
    .map((link) => {
      const href = link.getAttribute("href") || "";
      if (!href.startsWith("#") || href.length < 2) return null;
      const target = document.getElementById(href.slice(1));
      return target ? { link, target } : null;
    })
    .filter(Boolean);

  let activeDockLink = null;
  let scrollUiTicking = false;

  function updateScrollUI() {
    scrollUiTicking = false;

    if (scrollProgressEl) {
      const docEl = document.documentElement;
      const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
      const ratio = maxScroll > 0 ? clamp(window.scrollY / maxScroll, 0, 1) : 0;
      setTransform(
        scrollProgressEl,
        `scaleX(${ratio.toFixed(4)})`,
        "scrollProg"
      );
    }

    if (dockTargets.length > 0) {
      const docEl = document.documentElement;
      const nearBottom =
        window.scrollY + window.innerHeight >= docEl.scrollHeight - 24;
      let nextActive = dockTargets[0].link;

      if (nearBottom) {
        nextActive = dockTargets[dockTargets.length - 1].link;
      } else {
        const probeY = window.innerHeight * 0.36;
        for (let i = 0; i < dockTargets.length; i += 1) {
          const rect = dockTargets[i].target.getBoundingClientRect();
          if (rect.top <= probeY) {
            nextActive = dockTargets[i].link;
          }
        }
      }

      if (nextActive !== activeDockLink) {
        activeDockLink = nextActive;
        dockLinks.forEach((link) => {
          const isCurrent = link === nextActive;
          link.classList.toggle("is-active", isCurrent);
          if (isCurrent) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      }
    }

    if (prefersReducedMotion()) {
      positionBirdStatic();
    }
  }

  function scheduleScrollUI() {
    if (scrollUiTicking) return;
    scrollUiTicking = true;
    window.requestAnimationFrame(updateScrollUI);
  }

  if (scrollProgressEl || dockTargets.length > 0 || skyBird) {
    updateScrollUI();
    window.addEventListener("scroll", scheduleScrollUI, { passive: true });
    window.addEventListener("resize", scheduleScrollUI, { passive: true });
  }

  dockTargets.forEach(({ link, target }) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    });
  });

  /* ------------------------------------------------------------------------
     12. One-Tap Copy Phone (#copy-phone) & Mini Toast (#toast)
     ------------------------------------------------------------------------ */
  const copyPhoneBtn = document.getElementById("copy-phone");
  const toastEl = document.getElementById("toast");
  let toastHideTimer = null;
  let toastRemoveTimer = null;
  let copyLabelTimer = null;

  function showToast(message, duration = 2600) {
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

  if (copyPhoneBtn) {
    const originalLabel = copyPhoneBtn.textContent || "Copy";

    copyPhoneBtn.addEventListener("click", async () => {
      const value = copyPhoneBtn.dataset.copy || "9022878043";
      let copied = false;

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(value);
          copied = true;
        } catch {
          copied = fallbackCopyText(value);
        }
      } else {
        copied = fallbackCopyText(value);
      }

      if (copied) {
        window.clearTimeout(copyLabelTimer);
        copyPhoneBtn.textContent = "Copied";
        copyLabelTimer = window.setTimeout(() => {
          copyPhoneBtn.textContent = originalLabel;
        }, 1800);
        showToast(`Copied ${value}`);
      } else {
        showToast(`Couldn't copy — please copy ${value}`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     13. Side-by-Side Portfolio Shelf Pagination & Sync (#projects-grid)
     Passive rAF-throttled scroll sync + clickable Apple dots & prev/next.
     ------------------------------------------------------------------------ */
  const projectsGrid = document.getElementById("projects-grid");
  const shelfPrevBtn = document.getElementById("shelf-prev");
  const shelfNextBtn = document.getElementById("shelf-next");
  const portfolioDotsWrap = document.getElementById("portfolio-dots");
  const shelfDots = portfolioDotsWrap
    ? Array.from(portfolioDotsWrap.querySelectorAll(".shelf-dot"))
    : [];
  const shelfSlides = projectsGrid
    ? Array.from(projectsGrid.querySelectorAll(".project-showcase"))
    : [];

  if (projectsGrid && shelfSlides.length > 0) {
    let activeSlideIndex = 0;
    let lockedSlideIndex = null;
    let lockedScrollTarget = 0;
    let lockReleaseTimer = null;
    let shelfScrollTicking = false;

    const getSlideScrollLeft = (slide) => {
      const gridStyle = window.getComputedStyle(projectsGrid);
      const padLeft = parseFloat(gridStyle.paddingLeft) || 0;
      const gridRect = projectsGrid.getBoundingClientRect();
      const slideRect = slide.getBoundingClientRect();
      const rawLeft =
        projectsGrid.scrollLeft +
        (slideRect.left - gridRect.left) -
        (projectsGrid.clientLeft || 0) -
        padLeft;
      const maxLeft = Math.max(
        0,
        projectsGrid.scrollWidth - projectsGrid.clientWidth
      );
      return clamp(rawLeft, 0, maxLeft);
    };

    const getClosestSlideIndex = () => {
      const maxLeft = Math.max(
        0,
        projectsGrid.scrollWidth - projectsGrid.clientWidth
      );
      if (maxLeft > 0 && projectsGrid.scrollLeft >= maxLeft - 8) {
        return shelfSlides.length - 1;
      }

      const currentLeft = projectsGrid.scrollLeft;
      let bestIdx = 0;
      let bestDist = Infinity;

      for (let i = 0; i < shelfSlides.length; i += 1) {
        const dist = Math.abs(getSlideScrollLeft(shelfSlides[i]) - currentLeft);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      return bestIdx;
    };

    const updateShelfUI = (index) => {
      const safeIndex = clamp(index, 0, shelfSlides.length - 1);
      activeSlideIndex = safeIndex;

      shelfDots.forEach((dot, idx) => {
        const rawIdx = Number(dot.dataset.slideIndex);
        const dotIdx = Number.isFinite(rawIdx) ? rawIdx : idx;
        const isCurrent = dotIdx === safeIndex;
        dot.classList.toggle("is-active", isCurrent);
        dot.setAttribute("aria-selected", String(isCurrent));
      });

      if (shelfPrevBtn) {
        shelfPrevBtn.disabled = safeIndex === 0;
      }
      if (shelfNextBtn) {
        shelfNextBtn.disabled = safeIndex >= shelfSlides.length - 1;
      }
    };

    const clearSlideLock = () => {
      lockedSlideIndex = null;
      window.clearTimeout(lockReleaseTimer);
      lockReleaseTimer = null;
    };

    const syncShelfFromScroll = () => {
      shelfScrollTicking = false;

      if (lockedSlideIndex !== null) {
        if (Math.abs(projectsGrid.scrollLeft - lockedScrollTarget) <= 3) {
          const settledIdx = lockedSlideIndex;
          clearSlideLock();
          updateShelfUI(settledIdx);
        }
        return;
      }

      updateShelfUI(getClosestSlideIndex());
    };

    const scheduleShelfSync = () => {
      if (shelfScrollTicking) return;
      shelfScrollTicking = true;
      window.requestAnimationFrame(syncShelfFromScroll);
    };

    const goToSlide = (targetIndex) => {
      const safeIndex = clamp(targetIndex, 0, shelfSlides.length - 1);
      const slide = shelfSlides[safeIndex];
      if (!slide) return;

      const targetLeft = getSlideScrollLeft(slide);
      updateShelfUI(safeIndex);

      if (prefersReducedMotion()) {
        clearSlideLock();
        projectsGrid.scrollTo({ left: targetLeft, behavior: "auto" });
        return;
      }

      lockedSlideIndex = safeIndex;
      lockedScrollTarget = targetLeft;
      window.clearTimeout(lockReleaseTimer);
      lockReleaseTimer = window.setTimeout(() => {
        clearSlideLock();
        updateShelfUI(getClosestSlideIndex());
      }, 650);

      projectsGrid.scrollTo({ left: targetLeft, behavior: "smooth" });
    };

    // Initial sync on load
    updateShelfUI(getClosestSlideIndex());

    projectsGrid.addEventListener("scroll", scheduleShelfSync, {
      passive: true,
    });
    window.addEventListener("resize", scheduleShelfSync, { passive: true });

    // Any direct user swipe or wheel cancels programmatic smooth-scroll lock immediately
    ["pointerdown", "touchstart", "wheel"].forEach((evtName) => {
      projectsGrid.addEventListener(
        evtName,
        () => {
          if (lockedSlideIndex !== null) {
            clearSlideLock();
          }
        },
        { passive: true }
      );
    });

    if (shelfPrevBtn) {
      shelfPrevBtn.addEventListener("click", () => {
        goToSlide(activeSlideIndex - 1);
      });
    }

    if (shelfNextBtn) {
      shelfNextBtn.addEventListener("click", () => {
        goToSlide(activeSlideIndex + 1);
      });
    }

    shelfDots.forEach((dot, idx) => {
      dot.addEventListener("click", () => {
        const rawIdx = Number(dot.dataset.slideIndex);
        const targetIdx = Number.isFinite(rawIdx) ? rawIdx : idx;
        goToSlide(targetIdx);
      });

      dot.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          const next = clamp(activeSlideIndex + 1, 0, shelfSlides.length - 1);
          goToSlide(next);
          if (shelfDots[next]) shelfDots[next].focus();
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          const prev = clamp(activeSlideIndex - 1, 0, shelfSlides.length - 1);
          goToSlide(prev);
          if (shelfDots[prev]) shelfDots[prev].focus();
        }
      });
    });
  }
})();
