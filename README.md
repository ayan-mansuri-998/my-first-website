# AYAN MANSURI

A clean, Apple-inspired personal showcase built with plain HTML, CSS, and vanilla JavaScript — zero frameworks, zero build step, and zero clutter on the hero avatar.

## Design & Features

- **Apple Studio Palette:** Luminous pearl silver ground (`#F5F5F7`), crisp `#FFFFFF` cards, `#1D1D1F` primary ink, `#6E6E73` secondary text, SF Pro / Inter display typography, and official Apple app system colors (`#007AFF` Blue, `#34C759` Green, `#FF9500` Orange, `#30B0C7` Teal, `#FF2D55` Coral, `#FF3B30` Red).
- **Floating Water-Wave Name & 360° Avatar:** `AYAN MANSURI` floats in a smooth dual-harmonic liquid water wave above the top-center 3D character idol. Drag directly on the avatar with your finger (or focus it and use `ArrowLeft` / `ArrowRight`) to rotate across all 8 aligned `840×1120` RGBA frames (`0°–320°`) with zero rotator buttons or bars.
- **Animated Companion Bird (`#sky-bird`):** An articulated Apple-blue songbird swoops in to perch on the Avatar's shoulder, flutters smoothly during 360° spins, glides alongside you as you scroll downward, and hops with sparkles when tapped.
- **Details Under the Avatar:** Rounded Apple-style cards with iOS app squircle icons holding **My Goal**, **Connect & Details** (GitHub `ayan-mansuri-998`, clickable phone `9022878043` with one-tap **Copy**, and Instagram `ayan.mansuri.998`), and **Currently**.
- **Featured Portfolio (`#portfolio`):** Horizontal side-by-side Apple-style scroll-snap carousel (`#projects-grid`, chevron buttons, and expanding pagination dots) showcasing two macOS Safari mockup cards with live links:
  - **Akram's Genius Academy** (`https://genius-tuition-classes.vercel.app`) — Next.js 16, React 19, TypeScript, Tailwind v4, PostgreSQL
  - **ARIS Gurukul** (`https://arisgurukul.vercel.app`) — Next.js 14, React 18, TypeScript, Framer Motion, Recharts
- **Craft & Stack (`#skills`) + Journey (`#journey`):** Apple-colored animated progress bars, three builder milestones, a `2px` scroll progress hairline, Dynamic-Island-inspired copy toast, and a frosted iOS quick-jump pill dock (`Avatar · Details · Portfolio · Craft`).

## Files

```text
my-first-website/
├── index.html   # Single-page markup (wave name, companion bird, 8-angle avatar, details & carousel)
├── styles.css   # Apple pearl studio, squircle icons, bird layer, horizontal shelf & dock
├── script.js    # 60fps bird/wave/avatar physics, shelf sync, reveals, dock & toast
└── assets/      # 8 aligned idol-*.png renders (840×1120 RGBA) + akram-genius-preview.png & aris-gurukul-preview.png (1200×621)
```
