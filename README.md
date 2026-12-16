# Krysten Loi · Forging Digital Thunder

Plain HTML / CSS / JS. No build step, no libraries. Drop the folder into your GitHub Pages repo.
Palette: #0e0e0e, electric blue #4d75d8, white, muted #adaaaa. Project accents: purple / burnt orange / gold.
Fonts: Manrope + Space Grotesk (+ Stick for 雷).

## Structure
- index.html / highlights.html / gallery.html / about.html
- css/style.css  (all styling)
- js/main.js     (lightning, cursor, smooth scroll, pinned highlights, flash wall, zap, power grid, quick connect, gallery)
- images/        (put your images here)

## Adding your work
Every image slot shows a placeholder with its expected filename until the file exists. Save into /images:
- Home highlight cards: abstract-cover.jpg, motion-cover.jpg, system-cover.jpg
- Highlights page: the supplied images and three videos are included in images/.
  Visual Identity uses h1-visible, h1-flowstate, h1-refraction, h1-boundaries, h1-sketches and h1-ai-*.
  The Quiet Game uses h2-thumbnail, h2-shoes, h2-huddle, h2-drill, h2-sideline and h2-software.
  The Quiet Game thumbnail opens YouTube in a new tab.
  Luxury in d'Alba uses h3-product, dalba-reel-01..03.mp4 and h3-logo-*, h3-packaging-*,
  h3-merch-*, h3-style-*, h3-typography and h3-color-palette. See highlights.html for file extensions.
- Gallery Digital Build is done (images/gallery/): Snowday opens its Figma prototype, WhatsApp opens a
  13-page deck viewer (whatsapp-01..13.webp + the PDF) with clickable prototype hotspots on pages 5 and 6,
  Eggscape The Belt and Dux Paint open their YouTube videos in a new tab.
- Gallery Visual Design: four original PDFs and their rendered pages live in images/gallery/visual-*.
  The viewer adapts to portrait pages and landscape spreads; Patchwork page 15 links to its supplemental Figma board.
- Video Production: all YouTube videos open in a new tab. Photography Captures has 10 photos.
- Long PDF decks load as a few stacked page sheets (images/gallery/*-sprite-*.webp) so they open fast.
- Home "Afterglow" wall and the three highlight cards use your real gallery/highlight images.
- About: portrait.webp and the eight experience-*.jpg files are included in images/. Their order is set in about.html.
- Tool icons: the 16 supplied JPGs are included in images/icons/.
The supplied H.264 reels are muted, looped, and paused when scrolled out of view.

## Quick connect
The bolt in the top-right of every page opens a small card with your email (plus Copy) and LinkedIn.
Change the details inside <div class="connect"> on each page.

## Things to tweak (main.js)
- Smooth scroll feel: sTick() "0.18" (higher = snappier)
- Afterglow flash rhythm: pulse() "1500 + random*900" ms
- Philosophy zap: DRAW 900 / TOTAL 2300 ms (branches fork when the main bolt reaches them)
- Preloader shows once per browser session. Respects prefers-reduced-motion.

## Link preview + favicon
- Sharing the site link shows images/og-preview.jpg (1200x630) with your title and philosophy line.
- The preview tags assume the site lives at https://kayelloi.github.io/K-Portfolio/ . If your repo or URL is
  different, find-and-replace that address in the four .html files.
- Favicon: save a square PNG (512x512 works well) as images/favicon.png and it appears in the browser tab.
- After publishing, link previews can be cached by apps; Facebook's Sharing Debugger and LinkedIn's Post Inspector
  can refresh them.
