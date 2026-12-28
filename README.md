# My First Website

Welcome! This is a clean, friendly personal starter website built with plain HTML, CSS, and JavaScript — no frameworks, no build tools, and nothing hidden behind complex setup.

Open `index.html` in your browser to explore it right away.

## Folder Structure

```text
my-first-website/
├── index.html   # Page structure, text, links, forms, and image tags
├── styles.css   # Colors, fonts, light/dark themes, spacing, and layout
├── script.js    # Live customizer, project filters, theme toggle, and form checks
└── assets/      # Warm editorial illustrations used on the page
    ├── hero-workspace.png
    ├── project-journal.png
    ├── project-photography.png
    └── project-music.png
```

## 3 Quick Edits to Try First

1. **Make the intro yours in `index.html`**
   Search for `Alex Rivera`, `Bengaluru, India`, and the tagline inside the hero section (`id="top"`) and about section (`id="about"`). Swap in your own name, city, and a sentence about what you love making. You can also test changes live in the **Make this site yours** section on the page before editing the file.

2. **Swap a default theme or accent color**
   Near the top of `index.html`, find:
   ```html
   <html lang="en" data-theme="light" data-accent="terracotta">
   ```
   Try changing `data-theme="light"` to `"dark"`, or `data-accent="terracotta"` to `"sage"`, `"ocean"`, or `"amber"`. Open `styles.css` to see the CSS custom properties behind each palette and invent your own.

3. **Replace a project card or image**
   In the **Projects** section (`id="projects"`), each `<article class="project-card">` has a title (`.project-title`), description (`.project-desc`), category (`data-category`), and image inside `assets/`. Replace the text with your own favorite project, or drop your own image into `assets/` and update the matching `src` path.

## Next Step

Once you've personalized the defaults, remember to also update the matching defaults inside `script.js` (and replace `hello@example.com` on the copy button) so **Reset defaults** restores *your* version of the site.
