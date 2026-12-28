# Ayan Mansuri — 3D Idol Portfolio

A gallery-grade dark collector-studio portfolio showcasing an interactive, living 3D masked character idol with floating identity and detail panels on both desktop and mobile screens. Built with plain HTML, CSS, and vanilla JavaScript — zero frameworks, zero build tools.

Open `index.html` in a browser (or serve this folder locally) to spin the character across all 8 angles with your finger or mouse and customize details live.

## Folder Structure

```text
my-first-website/
├── index.html   # Semantic structure, 8-angle stage, floating panels, work & contact
├── styles.css   # Gallery-grade dark/light themes, outfit palettes, glass cards & plinth
├── script.js    # 60fps living motion, finger-tracked physics, inertia, tilt & particles
└── assets/      # Aligned 840×1120 RGBA transparent 360° character cutouts
    ├── idol-front.png       (0°)
    ├── idol-right.png       (40°)
    ├── idol-side-right.png  (90°)
    ├── idol-back-right.png  (140°)
    ├── idol-back.png        (180°)
    ├── idol-back-left.png   (220°)
    ├── idol-side-left.png   (270°)
    └── idol-left.png        (320°)
```

All eight idol renders share the same character height (`1008px`) and foot baseline (`y = 1090`), so continuous spinning stays firmly grounded over the pedestal.

## 8-Angle Turntable & Living Motion

- **Direct finger / pointer movement:** Move or drag directly on the character (`#idol-figure`) to make the idol lean, shift in 2D/3D with your finger, and sweep smoothly through all 8 angles with momentum inertia on release.
- **Tap reaction:** A quick tap gives the idol a gentle spring hop and expands a light ripple across the pedestal (`#pedestal-ripple`).
- **Continuous living idle:** Gentle breathing, organic levitation float, delicate sway, real-time synced ground shadow, moving specular sheen (`.idol-sheen`), and opposite-phase bobbing on the floating side cards. Automatically pauses when hidden/offscreen and respects `prefers-reduced-motion: reduce`.
- **Stage controls:** `Front`, `Side` (`90°`), `Back` (`180°`), `Spin` (smooth auto-rotation), and `Tilt` (optional mobile gyroscope parallax with graceful fallback on devices without motion sensors).
- **Keyboard arrows:** Focus `#idol-stage` and press `ArrowLeft` / `ArrowRight` to step through each of the 8 angles.

## Editing Your Details

The identity panel (**name**, **tagline**, **handle**, **location**) and detail panel (**Focus**, **Learning**, **GitHub**, **Status**) float beside the idol even on narrow mobile phones (`320px–480px`).

1. Preview changes live in **Edit your details live** (`#customize`) — edits persist in `localStorage`, along with the four outfit-inspired accent swatches (**crimson**, **amber**, **steel**, **blush**).
2. Update the matching defaults in `index.html` (`data-owner-*` attributes) and in `script.js` (`DEFAULTS`, plus `#copy-email`'s `data-email`) to make them permanent.

## Plugging In a Real `.glb` 3D Mesh Later

When you're ready to swap the 8 pre-rendered PNG angles for a real-time 3D model, place your `.glb` file in `assets/` (for example, `assets/idol.glb`) and replace the contents of `#idol-figure` with a `<model-viewer>` element or Three.js `<canvas>` using the same `idol-rig` framing, pedestal, floating side panels, and accent palette.

