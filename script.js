/* ==========================================================================
   My First Website — script.js
   Clean, beginner-friendly vanilla ES6 JavaScript.
   Zero dependencies, zero build step. Every DOM lookup is safely guarded
   so removing a section from index.html will never break the rest of the page.
   ========================================================================== */

(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Progressive Enhancement Flag
     Add "js-enabled" immediately so CSS only hides .reveal elements when
     JavaScript is actually running (keeping content visible otherwise).
     ------------------------------------------------------------------------ */
  const root = document.documentElement;
  root.classList.add("js-enabled");

  /* ------------------------------------------------------------------------
     2. Defaults, Constants & Persistence (localStorage)
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = "my-first-website-prefs";

  const VALID_THEMES = new Set(["light", "dark"]);
  const VALID_ACCENTS = new Set(["terracotta", "sage", "ocean", "amber"]);

  const ACCENT_FALLBACKS = {
    terracotta: { light: "hsl(16, 58%, 46%)", dark: "hsl(18, 65%, 62%)" },
    sage: { light: "hsl(148, 28%, 36%)", dark: "hsl(146, 36%, 56%)" },
    ocean: { light: "hsl(202, 46%, 38%)", dark: "hsl(200, 56%, 58%)" },
    amber: { light: "hsl(34, 72%, 40%)", dark: "hsl(36, 76%, 58%)" },
  };

  const DEFAULTS = Object.freeze({
    name: "Alex Rivera",
    tagline:
      "Curious builder, coffee drinker, and lifelong learner crafting my corner of the web.",
    location: "Bengaluru, India",
    theme: "light",
    accent: "terracotta",
  });

  // Respect the visitor's OS theme preference on their very first visit.
  function getInitialTheme() {
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
    return DEFAULTS.theme;
  }

  // Safely read saved preferences from localStorage (handles private mode / errors).
  function loadPrefs() {
    const initial = { ...DEFAULTS, theme: getInitialTheme() };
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
      // Ignore storage errors (e.g., quota exceeded or storage disabled).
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

  /* ------------------------------------------------------------------------
     Helper: Toast Notification (#toast)
     Clears previous timers so rapid actions cleanly restart the countdown.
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

    // Trigger CSS slide-up transition on the next frame.
    window.requestAnimationFrame(() => {
      toastEl.classList.add("is-visible");
    });

    toastHideTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
      const reducedMotion =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) {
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
      const isDark = safeTheme === "dark";
      themeToggleBtn.setAttribute("aria-pressed", String(isDark));
      themeToggleBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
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
      const isActive = choice === safeAccent;
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  /* ------------------------------------------------------------------------
     5. Live Site Customizer & CSS Preview
     ------------------------------------------------------------------------ */
  const customizeForm = document.getElementById("customize-form");
  const inputName = document.getElementById("input-name");
  const inputTagline = document.getElementById("input-tagline");
  const inputLocation = document.getElementById("input-location");
  const resetSiteBtn = document.getElementById("reset-site");
  const liveCssPreview = document.getElementById("live-css-preview");

  const ownerNameEls = document.querySelectorAll("[data-owner-name]");
  const ownerTaglineEls = document.querySelectorAll("[data-owner-tagline]");
  const ownerLocationEls = document.querySelectorAll("[data-owner-location]");

  function getDisplayText(value, fallback) {
    const trimmed = typeof value === "string" ? value.trim() : "";
    return trimmed || fallback;
  }

  function updateLivePreview() {
    if (!liveCssPreview) return;

    const displayName = getDisplayText(state.name, DEFAULTS.name);
    const computedAccent = window
      .getComputedStyle(root)
      .getPropertyValue("--accent")
      .trim();
    const fallbackAccent =
      (ACCENT_FALLBACKS[state.accent] &&
        ACCENT_FALLBACKS[state.accent][state.theme]) ||
      ACCENT_FALLBACKS.terracotta.light;
    const accentValue = computedAccent || fallbackAccent;

    // Using textContent keeps user input safely escaped (no HTML injection).
    liveCssPreview.textContent = [
      `/* Personalized for ${displayName} */`,
      `<html data-theme="${state.theme}" data-accent="${state.accent}">`,
      ``,
      `:root[data-theme="${state.theme}"][data-accent="${state.accent}"] {`,
      `  --accent: ${accentValue};`,
      `}`,
      ``,
      `// document.title = "${displayName} — My First Website";`,
    ].join("\n");
  }

  function applyOwnerDetails() {
    const displayName = getDisplayText(state.name, DEFAULTS.name);
    const displayTagline = getDisplayText(state.tagline, DEFAULTS.tagline);
    const displayLocation = getDisplayText(state.location, DEFAULTS.location);

    ownerNameEls.forEach((el) => {
      el.textContent = displayName;
    });
    ownerTaglineEls.forEach((el) => {
      el.textContent = displayTagline;
    });
    ownerLocationEls.forEach((el) => {
      el.textContent = displayLocation;
    });

    document.title = `${displayName} — My First Website`;
  }

  function syncCustomizerInputs() {
    if (inputName) inputName.value = state.name;
    if (inputTagline) inputTagline.value = state.tagline;
    if (inputLocation) inputLocation.value = state.location;
  }

  // Apply initial state immediately on load.
  applyTheme(state.theme);
  applyAccent(state.accent);
  applyOwnerDetails();
  syncCustomizerInputs();
  updateLivePreview();

  // Wire up theme toggle.
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
      updateLivePreview();
      savePrefs(state);
    });
  }

  // Wire up accent swatch buttons.
  accentButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = btn.dataset.accentChoice;
      if (!choice || !VALID_ACCENTS.has(choice)) return;
      applyAccent(choice);
      updateLivePreview();
      savePrefs(state);
    });
  });

  // Prevent accidental page reload if a user presses Enter in the customizer form.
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

  // Reset button restores exact factory defaults and clears localStorage.
  if (resetSiteBtn) {
    resetSiteBtn.addEventListener("click", () => {
      state.name = DEFAULTS.name;
      state.tagline = DEFAULTS.tagline;
      state.location = DEFAULTS.location;

      applyTheme(DEFAULTS.theme);
      applyAccent(DEFAULTS.accent);
      applyOwnerDetails();
      syncCustomizerInputs();
      updateLivePreview();
      clearPrefs();

      showToast("Reset to defaults.");
    });
  }

  /* ------------------------------------------------------------------------
     6. Project Filter Tabs (.filter-btn, .project-card)
     Supports click and ArrowLeft / ArrowRight (plus Home / End) keyboard nav.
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
    // Initialize roving tabindex cleanly so the active tab is the tab stop.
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
     7. Mobile Navigation (#nav-toggle, #site-nav) & Sticky Header (#site-header)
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
      const currentlyOpen = siteNav.classList.contains("is-open");
      setNavOpen(!currentlyOpen);
    });

    // Close drawer after choosing a navigation link.
    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        setNavOpen(false);
      });
    });

    // Close drawer when pressing Escape.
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
     8. Scroll Reveal (.reveal)
     Uses IntersectionObserver, or reveals immediately when unavailable or
     when the user prefers reduced motion.
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll(".reveal");
  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function revealAll() {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  if (revealEls.length > 0) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealAll();
    } else {
      const observer = new IntersectionObserver(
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

      revealEls.forEach((el) => observer.observe(el));
    }
  }

  /* ------------------------------------------------------------------------
     9. Copy Email Button (#copy-email)
     Uses the modern Clipboard API with a hidden textarea fallback.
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
     Client-side demo validation with inline errors and accessible feedback.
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
    // Clear an individual field's error message once the user edits it.
    const liveClearPairs = [
      [contactName, errorName],
      [contactEmail, errorEmail],
      [contactMessage, errorMessage],
    ];
    liveClearPairs.forEach(([inputEl, errorEl]) => {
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

      // Valid demo submission: show confirmation, reset form, clear errors, toast.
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
