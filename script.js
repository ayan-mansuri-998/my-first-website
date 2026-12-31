/* ==========================================================================
   AYAN MANSURI — Clean Single-Page Idol Card (script.js)
   Phase 13: Locked-60fps traveling liquid water-wave name, living top-center
   3D avatar with direct 8-angle 360° finger rotation & inertia spin, Apple
   dust motes, side-by-side portfolio shelf, scroll progress, skill bars,
   quick-jump dock, and one-tap copy toast.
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
  let canvasWidth = 0;
  let canvasHeight = 0;
  let pointerX = null;
  let pointerY = null;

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

    if (particlesCanvas) {
      const ctx = particlesCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, particlesCanvas.width, particlesCanvas.height);
    }
  }

  function tick(timestamp) {
    rafId = null;
    if (document.hidden || prefersReducedMotion()) return;

    // Perform ALL DOM reads BEFORE any style mutations (zero forced reflow!)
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

    // 9. Ambient floating dust motes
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
    }
  }

  function scheduleScrollUI() {
    if (scrollUiTicking) return;
    scrollUiTicking = true;
    window.requestAnimationFrame(updateScrollUI);
  }

  if (scrollProgressEl || dockTargets.length > 0) {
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
