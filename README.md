# THALA 7 – Cricket Scorer

> **Every Run. Every Moment. Every Glory.**

A premium, modern, mobile-first **Cricket Scoring Web App** built with zero build tools and 100% local browser persistence. Designed to look and feel like a native live sports scoring app on mobile, tablet, and desktop.

---

## Features

### Detailed Scoring
- Full live match dashboard with runs, wickets, overs, Current Run Rate (CRR), balls remaining, extras, and Target / Required Run Rate (RRR) chase tracker.
- Live batting table (**R, B, 4s, 6s, SR**) with automatic strike rotation on odd runs and at the end of every over.
- Live bowling figures (**O, M, R, W, ECO**) with maiden over tracking (including byes/leg-byes not charged to the bowler).
- Wicket modal with dismissal types (*Bowled, Caught, LBW, Run Out, Stumped, Hit Wicket, Retired Out*), bowler-credit accuracy, and Fall of Wickets timeline.
- Full **Over History** with a runs-per-over bar chart and complete **Match Scorecard** for both innings.

### Quick Scoring
- Fast, distraction-free scoring calculator with zero player setup.
- Instant `0`–`6`, Wide, No Ball, Bye, Leg Bye, Wicket, Undo, and End Innings controls.
- Flexible extras modal supporting **0 runs (no penalty)** and toggling **Count Ball / Don't Count (re-bowl)** for Wide, No Ball, Bye, and Leg Bye.
- Automatic target calculation and match result (win by runs, win by wickets, or tie).

### Player Management
- Add players **before the match**, **live during the match**, or **mixed** (for example, add one team upfront and type the other team's names live while scoring).
- Never blocks match start waiting for full rosters, and never prematurely declares a team all out while adding players live.
- Add, rename (syncs active pointers, overs, dismissals, and stats), or remove unused players anytime via **Add / Edit Players**.
- Manual **Change Striker / Non-Striker** and **Swap Strike** controls.
- Live-editable **Total Overs** and **Max Wickets** (apply to current innings or both innings).

### Realistic 3D Coin Toss Animation
- Choose from three coin styles with bespoke SVG artwork on both faces:
  - **Heads or Tails** (*Crown / Cricket Crest*)
  - **Kato Chhapo** (*Gujarati traditional — છાપો / કાંટો*)
  - **King or Cross** (*Royal Crown / Crossed Blades*)
- Switch between **Gold** and **Silver** metallic finishes.
- True multi-layered CSS 3D coin thickness with reeded metallic edges, sweeping light sheen, ballistic flip arc, realistic landing bounce, and dynamic ground shadow.
- Synchronized Web Audio API sound effects (pickup tap, air flip whoosh, decelerating spin ticks, landing impact, and bounce clinks) with Sound ON/OFF toggle.
- Fair 50/50 randomness using `crypto.getRandomValues` (with `Math.random` fallback).

### Custom Scoring Buttons
- Toggle visibility of all 14 standard buttons (`0`–`6`, `Wicket`, `Wide`, `No Ball`, `Bye`, `Leg Bye`, `Undo`, `End Innings`).
- Quick **Only 4 & 6** preset and **Restore Defaults** button.
- Create, edit, toggle, and delete **Custom Scoring Buttons** with custom name, runs value, color, and action type (*Bat Run, Bonus Run, Wide, No Ball, Bye, Leg Bye, Wicket*).
- Hidden buttons remain accessible inside **Match Settings** so no scoring functionality is ever lost.

### Theme Customization
- **Yellow Gold – 7 Signature (Default)**
- **Dark Green – Classic Cricket**
- **Light Theme**
- **Dark Black (AMOLED)**
- **Blue Sports**
- **Purple Theme**
- Customize **Accent Color**, **Scoring Button Color**, and **Background Style** (*Gradient Glow*, *Solid Clean*, *Stadium Pitch*). All preferences persist in LocalStorage.

### Celebrations & Local Audio
- Non-blocking animations for **FOUR**, **SIX** (with confetti burst), **WICKET**, floating runs, **Over Complete**, and full-screen **Match Result** celebration.
- 100% locally synthesized Web Audio API sound effects with persistent mute/unmute toggle.

### LocalStorage Match History
- **Match-wise LocalStorage** (`cricket_match_<id>` + index) so every completed match is stored independently.
- Auto-saves live match progress so refreshing the page lets you resume immediately.
- Search/filter history by **All / Detailed / Quick**, open full historical **Scorecard & Over History**, delete individual matches, or use **Clear History** with confirmation (without affecting live match or custom teams).
- Includes 6 selectable default teams (*Super Giants, King of Cricket, Dangerous Players, Royal Strikers, Thunder Kings, Power Hitters*) plus custom team creation/editing with initials-based avatars.

---

## Technologies Used
- **HTML5** — Semantic structure and responsive app shell
- **CSS3** — CSS custom properties, multi-theme system, Flexbox/Grid, CSS 3D transforms & keyframe animations
- **Vanilla JavaScript (ES6+)** — Modular zero-build architecture (works over `file://` and HTTP)
- **Web Audio API** — Local procedural sound effects (no external audio files)
- **HTML5 Canvas** — Smooth confetti & celebration particle system
- **Inline SVG Icons** — Zero external icon/API dependencies
- **Browser LocalStorage** — Offline persistence for live matches, history, custom teams, themes, and button settings

---

## Project Structure

```text
5_Cricket_Score/
├── score.html          # Main application entry point
├── css/
│   └── styles.css      # Responsive layout, 6 themes, 3D coin & animations
├── js/
│   ├── icons.js        # Brand logo (7), vector icons, default teams & avatars
│   ├── audio.js        # Web Audio API sound synthesizer & toss sequence
│   ├── storage.js      # Match-wise LocalStorage persistence & migration
│   ├── engine.js       # Pure cricket scoring engine & undo snapshots
│   ├── effects.js      # Canvas confetti & non-blocking kinetic overlays
│   └── app.js          # UI controller, router, modals & customization
├── .gitignore
└── README.md
```

---

## Installation & Usage

No installation, server, or build step is required.

1. Clone or download this repository:
   ```bash
   git clone https://github.com/Shyam-13/7Cricket-Scorer.git
   ```
2. Open `score.html` directly in any modern browser (Chrome, Edge, Safari, Firefox) on mobile, tablet, or desktop.
3. Choose **Detailed Scoring** or **Quick Scoring**, pick your teams, flip the 3D coin, and start scoring!

---

## Screenshots

_Add screenshots of the Home screen, 3D Coin Toss, Live Scoreboard, and Theme Settings here._
