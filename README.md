# AYAN MANSURI

A clean, Apple-inspired personal showcase built with plain HTML, CSS, and vanilla JavaScript — zero frameworks, zero build step, and zero clutter on the hero avatar.

## Design & Features

- **Apple Studio Palette:** Luminous pearl silver ground (`#F5F5F7`), crisp `#FFFFFF` cards, `#1D1D1F` primary ink, `#6E6E73` secondary text, SF Pro / Inter display typography, and official Apple app system colors (`#007AFF` Blue, `#34C759` Green, `#FF9500` Orange, `#30B0C7` Teal, `#FF2D55` Coral, `#FF3B30` Red).
- **Floating Water-Wave Name & 360° Avatar:** `AYAN MANSURI` floats in a smooth dual-harmonic liquid water wave above the top-center 3D character idol. Drag directly on the avatar with your finger (or focus it and use `ArrowLeft` / `ArrowRight`) to rotate across all 8 aligned `840×1120` RGBA frames (`0°–320°`) with zero rotator buttons or bars.
- **12-Frame 3D Companion Bird (`#sky-bird`):** An aligned 3D Apple-blue songbird (9 perched frames: `sit`, `sleepy`, `blink`, `chirp`, `happy`, `tilt`, `look`, `wave`, `flutter`; plus 3 flying frames) swoops onto the Avatar's shoulder, plays expressive frame-by-frame motions (wave, chirp song, wing ruffle/flutter, curious tilt, look around, double-blink, cozy doze), loops or barrel-rolls when tapped, and glides beside you as you scroll downward.
- **Details Under the Avatar:** Rounded Apple-style cards with iOS app squircle icons holding **My Goal** (status pill + 3 highlight metrics), **Connect & Details** (GitHub `ayan-mansuri-998`, clickable phone `9022878043` with one-tap **Copy**, and Instagram `ayan.mansuri.998`), and **Currently** (6 info tiles including Core Stack & Availability).
- **Featured Portfolio (`#portfolio`):** Horizontal side-by-side Apple-style scroll-snap carousel (`#projects-grid`, chevron buttons, and expanding pagination dots) showcasing three macOS Safari mockup cards with key highlights and live links:
  - **Akram's Genius Academy** (`https://genius-tuition-classes.vercel.app`) — Next.js 16, React 19, TypeScript, Tailwind v4, PostgreSQL
  - **ARIS Gurukul** (`https://arisgurukul.vercel.app`) — Next.js 14, React 18, TypeScript, Framer Motion, Recharts
  - **Dr. Aarav Sharma Clinic** (`https://ayan-mansuri-998.github.io/doctor-website-exp/`) — HTML5, CSS3, JavaScript, Google Maps, localStorage
- **Craft & Capabilities (`#capabilities`):** Apple-colored animated progress bars, 2×2 iOS squircle capability tiles, a `2px` scroll progress hairline, Dynamic-Island-inspired copy toast, and a frosted quick-jump dock (`Avatar · Details · Portfolio · Craft`).

## Files

```text
my-first-website/
├── index.html   # Single-page markup (wave name, 12-frame 3D bird, 8-angle avatar, details & carousel)
├── styles.css   # Apple pearl studio, squircle icons, 3D bird sprites, shelf, capabilities & dock
├── script.js    # 60fps 12-frame bird/wave/avatar physics, shelf sync, reveals, dock & toast
└── assets/      # 8 aligned idol-*.png (840×1120), 12 bird-*.png (280×280) & 3 preview PNGs (1200×621)
```
