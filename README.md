# SlopRadar

Chrome extension (Manifest V3) that detects AI-generated copy, vibe-coded website templates, em-dash overuse, dead placeholder links, and SEO trust gaps on any webpage. Runs **100% locally** in your browser with zero external API calls.

## What It Checks (0 to 100 Slop Score)

1. **Copy Slop (0 to 45 pts)**
   - 50+ weighted LLM cliché patterns (`delve`, `tapestry`, `seamless`, `elevate`, `in today's fast-paced`, `stands as a testament`, etc.)
   - Em-dash (`—`) overuse per 500 words
   - Sentence length uniformity (low burstiness)
   - Repetitive bold-lead bullet formatting
2. **Build Slop (0 to 35 pts)**
   - AI app builder & starter boilerplate markers (Lovable, Bolt, v0, Replit, unedited `Vite + React` / `Create Next App` titles)
   - Placeholder leaks (`Lorem ipsum`, `Acme Corp`, `John Doe`, `example.com`, generic `Trusted by 10,000+ teams`)
   - Dead `href="#"` navigation and CTA links
   - Emoji-stuffed headings and starter-pack visual tells
3. **SEO & E-E-A-T Trust Gaps (0 to 20 pts)**
   - Missing meta description or custom favicon
   - Missing trust pages (Privacy, Terms, About, Contact)
   - Long-form articles without author byline or publication date

## Features

- **Instant 0 to 100 score** with 3-pillar breakdown and exact matched evidence
- **Highlight on Page** mode: marks every detected cliché, em-dash, and dead `#` link directly on the live webpage
- **1-Click Copy Audit**: copies a clean summary ready to send to clients, writers, or developers
- **100% Private**: uses only `activeTab` and `scripting` permissions; no data ever leaves your device

## Install Locally (Chrome / Edge / Brave)

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this folder

## Run Tests

```bash
node tests/analyzer.test.mjs
```

Built by [Kristofers Sondors](https://kristoferss.lv) & [Beminas SIA](https://beminas.com).
