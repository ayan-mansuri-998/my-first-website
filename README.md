# Ayan Mansuri — 3D Idol Portfolio

A dark collector-studio personal portfolio showcasing an interactive 3D masked character idol with floating identity and detail cards on both desktop and mobile screens. Built with plain HTML, CSS, and vanilla JavaScript — zero frameworks, zero build tools.

Open `index.html` in a browser (or serve this folder locally) to spin the character and customize details live.

## Folder Structure

```text
my-first-website/
├── index.html   # Semantic structure, 3D stage markup, floating cards, work & contact
├── styles.css   # Dark/light studio themes, outfit accent palettes, 3D pedestal & mobile grid
├── script.js    # Turntable drag/swipe/keys, parallax, dust motes, customizer & forms
└── assets/      # Aligned 840×1120 RGBA transparent character cutouts
    ├── idol-front.png
    ├── idol-left.png
    ├── idol-right.png
    └── idol-back.png
```

All four idol images share the same character height (`1008px`) and foot baseline (`y = 1090`), so switching angles keeps the figure grounded cleanly on the rotating pedestal.

## 3D Turntable Controls

- **Drag or swipe** left/right directly across the character stage (`#idol-stage`) to rotate between angles with live 3D tilt. Vertical page scrolling stays smooth on mobile phones.
- **Angle buttons** (`Front`, `Left`, `Right`, `Back`) jump straight to a view, and **`Spin`** toggles automatic turntable rotation.
- **Keyboard arrows** (`ArrowLeft` / `ArrowRight`) cycle angles whenever the stage has focus.
- **Jump button** on the **Back View Detail Study** card scrolls smoothly back to `#stage` and turns the idol around.

## Floating Detail Cards & Live Editing

The identity panel (**name**, **tagline**, **handle**, **location**) and detail panel (**Focus**, **Learning**, **GitHub**, **Status**) stay floated beside the character even on mobile viewports (`360px–480px`).

To update them permanently:

1. Use the **Edit your details live** section (`#customize`) to preview changes immediately in your browser (`localStorage`), including switching between the four outfit-inspired accent swatches: **crimson**, **amber**, **steel**, and **blush**.
2. Edit the matching defaults in `index.html` (`data-owner-name`, `data-owner-tagline`, `data-owner-location`, `data-owner-handle`, `data-owner-focus`, `data-owner-learning`, `data-owner-status`).
3. Update the `DEFAULTS` object in `script.js` (and `data-email="hello@example.com"` on `#copy-email`) so **Reset defaults** restores your permanent profile.
