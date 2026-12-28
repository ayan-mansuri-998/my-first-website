# Ayan Mansuri — 3D Idol Portfolio (Studio Cyclorama Edition)

A gallery-grade interactive 3D character idol portfolio inspired by seamless studio cyclorama reels. Built with plain HTML, CSS, and vanilla JavaScript — zero frameworks, zero build tools.

Open `index.html` in a browser (or serve this folder locally) to watch the showreel, switch studio colorways, spin all 8 turntable angles with your finger, or inspect the arms-crossed pose.

## Folder Structure

```text
my-first-website/
├── index.html   # Semantic structure, cyclorama stage, showreel bar, floating cards & sections
├── styles.css   # 4 studio cyclorama colorways, camera shots, glass panels & cast shadows
├── script.js    # 60fps finger physics, showreel sequencer, pose/shot switches & tilt sensor
└── assets/      # 9 aligned 840×1120 RGBA transparent character frames
    ├── idol-front.png         (0°)
    ├── idol-right.png         (40°)
    ├── idol-side-right.png    (90°)
    ├── idol-back-right.png    (140°)
    ├── idol-back.png          (180°)
    ├── idol-back-left.png     (220°)
    ├── idol-side-left.png     (270°)
    ├── idol-left.png          (320°)
    └── idol-pose-crossed.png  (Arms-crossed confident pose)
```

All nine character frames share the exact same height (`1008px`) and sneaker baseline (`y = 1090`), keeping the figure grounded naturally on the curved studio floor sweep with directional cast shadow.

## Cyclorama Colorways, Shots & Showreel

- **4 Studio Colorways:** Tap the circular swatch dots inside the reel bar (`crimson`, `cream`, `navy`, `amber`) to switch the seamless backdrop and automatic high-contrast card tokens.
- **Cinematic Showreel Mode:** Plays automatically through 6 curated studio beats across colorways, camera framing, and poses. Touching or dragging the character pauses the reel immediately so you take control; tap the play/pause button or click along `#reel-track` to resume or scrub.
- **Camera Framing:** Switch between **`Full`**, **`Close`** (mask, eyes & lanyard), and **`Shoes`** (low sneaker & cast shadow shot).
- **Pose & 360° Finger Physics:** Toggle **`Crossed`** to reveal the arms-crossed pose (`assets/idol-pose-crossed.png`), or drag with your finger/mouse anywhere on the character to lean, shift, and spin continuously across all 8 angles with momentum inertia. Quick taps trigger a soft spring bounce and floor ripple.
- **Living Motion & Tilt:** Organic breathing, float, sway, synced directional cast shadow, interactive dust motes, `Spin` auto-rotation, and optional mobile gyroscope `Tilt`.

## Customizing Your Details

The floating name card (`#stage-signature` cursive watermark + left panel) and character detail chips (right panel) remain framed beside the idol on both desktop and mobile (`320px–480px`). Use **Edit your details live** (`#customize`) to preview changes saved in `localStorage`, then update the matching defaults in `index.html` and `DEFAULTS` in `script.js` to make them permanent.
