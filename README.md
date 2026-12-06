# 🎯 QUORIDOR: Race to the Centre

> **One Board. Four Rivals. One Destination.**

A fast, strategic browser game built with plain HTML, CSS and JavaScript. Outthink your rivals, block their paths with walls, and be the first to reach the **glowing centre of the board**.

**▶ Play it live:** [https://sagnic05.github.io/QUORIDOR-RACE-TO-CENTRE/](https://sagnic05.github.io/QUORIDOR-RACE-TO-CENTRE/)

---

## 📖 Table of Contents
- [About the Game](#-about-the-game)
- [Features](#-features)
- [How to Play](#-how-to-play)
- [Game Modes](#-game-modes)
- [AI Opponents](#-ai-opponents)
- [Controls](#-controls)
- [Settings and Statistics](#-settings-and-statistics)
- [Deploy on GitHub Pages](#-deploy-on-github-pages)
- [Project Structure](#-project-structure)
- [Tests](#-tests)
- [Tech Stack](#-tech-stack)
- [Roadmap](#-roadmap)
- [Troubleshooting](#-troubleshooting)

---

## 🎮 About the Game

Quoridor: Race to the Centre is a twist on the classic Quoridor board game. Instead of racing to the opposite side, **every player races to the exact centre cell** of a 9×9 board. The first pawn to step onto the centre wins immediately.

You can slow your rivals by placing walls, but you must always leave every player at least one path to the centre. Plan your route, watch your opponents, and spend your walls wisely.

---

## ✨ Features

- 🎬 **Cinematic intro**: an animated board, pawns and walls, then the title reveal (skippable, can be turned off)
- 🏠 **Premium dark UI**: navy, cyan, violet and gold theme with animated particles
- 👥 **2, 3 or 4 players** on one 9×9 board
- 🤖 **AI opponents** with 3 difficulty levels and 3 personalities
- 🧑‍🤝‍🧑 **Local multiplayer**: pass-and-play on one screen
- 🧱 **Walls** that can be rotated, with a live preview (green = legal, red = illegal, with the reason shown)
- 🦘 **Full jumping rules**: straight jumps and diagonal jumps
- 🛡️ **Path protection**: a wall can never completely trap a player
- 🎓 **Interactive tutorial** with visual step-by-step examples
- 📊 **Statistics** saved in your browser
- ⚙️ **Settings**: music, sound effects, volume, animation level, reduced motion, intro on/off, and 3 board themes
- 🔊 **Original sounds**: generated in the browser, with no audio files
- 📱 **Responsive**: playable on desktop and mobile
- 💸 **100% free**: no frameworks, no paid services, nothing to install to play

---

## 🧭 How to Play

### Objective
Be the **first player to move your pawn onto the centre cell** (the glowing square in the middle). The game ends instantly when someone gets there.

### Starting Positions

| Player | Colour (default) | Starts at |
|--------|------------------|-----------|
| Player 1 | Blue | Top edge |
| Player 2 | Red | Bottom edge |
| Player 3 | Yellow | Right edge |
| Player 4 | Green | Left edge |

- **2 players** start on opposite edges.
- **3 players** start on three different edges.
- **4 players** use all four edges.

### On Your Turn, Do ONE of These
1. **Move your pawn** one cell up, down, left or right, or
2. **Place a wall** to block your opponents.

### Moving
- One cell at a time: up, down, left or right.
- No diagonal steps (except special jumps).
- You cannot walk through walls or leave the board.
- You cannot stand on another pawn.

### Jumping 🦘
- If a pawn is right next to you, you can **jump straight over it** to the cell behind, as long as nothing blocks that cell.
- If a **wall or the board edge** blocks the straight jump, you may jump **diagonally** to the side of that pawn instead.

### Walls 🧱
- Each wall blocks the movement between **two neighbouring pairs of cells**.
- Walls can be **horizontal** or **vertical**.
- Walls **cannot overlap or cross** each other.
- Walls **can never completely block** any player's route to the centre. The game rejects such walls and does not spend your wall.
- Wall supply:

| Players | Walls each |
|---------|-----------|
| 2 | 10 |
| 3 | 5 |
| 4 | 5 |

### Tips 💡
- Check the **"Dist"** number on each player card: it is the number of steps that player still needs.
- Walls are limited, so use them when a rival is close to winning.
- A good wall makes your rival take a long detour while costing you nothing.
- Don't forget your own route!

---

## 🕹️ Game Modes

| Mode | Description |
|------|-------------|
| **Single Player** | You vs 1, 2 or 3 AI opponents. Choose difficulty, personality, your name and your colour. |
| **Local Multiplayer** | 2, 3 or 4 humans taking turns on the same screen. |
| **Online Multiplayer** | 🚧 **Coming soon!** Rooms and room codes to play with friends over the internet. |

---

## 🤖 AI Opponents

### Difficulty

| Level | Behaviour |
|-------|-----------|
| 🟢 **Easy** | Heads for the centre by the shortest path and sometimes makes mistakes. |
| 🟡 **Medium** | Understands walls and routes, compares paths and manages its walls. |
| 🔴 **Hard** | Targets the leading rival, plans blocks, avoids wasting walls and tries to stop an imminent winner. |

### Personality

| Personality | Style |
|-------------|-------|
| **Aggressive** | Walls its rivals early. |
| **Defensive** | Protects its own route first. |
| **Balanced** | A mix of both. |

All AI moves go through the same rule checks as human moves, so the AI never cheats.

---

## ⌨️ Controls

| Action | Mouse / Keyboard | Touch |
|--------|------------------|-------|
| Move pawn | Click a highlighted cell | Tap a highlighted cell |
| Wall mode | Click the **Wall** button | Tap **Wall** |
| Rotate wall | Press **R** or click **Rotate** | Tap **Rotate** |
| Preview wall | Hover over the board | Tap a slot |
| Place wall | Click | Tap the same slot again |
| Cancel wall mode | **Esc**, right-click, or **Cancel** | Tap **Cancel** |
| Pause / Restart | Buttons above the board | Same |
| Fullscreen | **Fullscreen** button | Same |

**Wall preview colours:** 🟢 green = you can place it · 🔴 red = illegal (the reason is shown above the board).

---

## ⚙️ Settings and Statistics

**Settings** (saved in your browser)
- Music and sound effects on/off
- Volume
- Animation level and reduced motion
- Play intro on/off
- Board themes: **Night**, **Ember**, **Forest**
- Fullscreen

**Statistics** (saved in your browser only, never uploaded)
- Total matches, wins, losses, win percentage
- AI victories and multiplayer wins
- Best winning streak
- Recent matches

---

## 🌐 Deploy on GitHub Pages

All file paths are relative, so the game works from a GitHub Pages subfolder.

1. Create a **public** repository on GitHub.
2. Upload all project files to the repository root.
3. Go to **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select **main** and **/ (root)**, then click **Save**.
5. After a minute, your game is live at `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

---

## 🗂️ Project Structure

```
QUORIDOR-RACE-TO-CENTRE/
├── index.html                  # All screens
├── css/
│   └── style.css               # Styling, themes, animations
├── js/
│   ├── main.js                 # UI, game flow, settings, intro, sound
│   ├── engine.js               # Rules: moves, jumps, walls, pathfinding, win
│   ├── ai.js                   # AI opponents
│   ├── geometry.js             # Mouse position → wall slot
│   ├── tutorial.js             # Interactive tutorial
│   └── online.js               # Online multiplayer (work in progress)
├── tests/                      # Automated tests
├── database.rules.json         # Online mode security rules (in progress)
├── firebase-config.example.js  # Online mode config template (in progress)
├── package.json
└── README.md
```

---

## 🧪 Tests

Rule and AI tests (needs [Node.js](https://nodejs.org/) 18+):
```bash
npm test
```
They cover movement, jumps, wall placement and rejection, path protection, winning, and AI legality for 2, 3 and 4 players.

Browser tests (needs Python and Playwright):
```bash
pip install playwright
playwright install chromium
python tests/browser.py
```
They open the real game and check the homepage, navigation, setup, moving, wall placement, a full local game to victory, settings, and mobile layouts.

---

## 🛠️ Tech Stack

- **HTML5**, **CSS3**, **Vanilla JavaScript** (ES modules)
- **SVG** and **Canvas** for the intro and particles
- **Web Audio API** for generated sounds
- **Breadth-first search** for shortest paths and path protection
- **LocalStorage** for settings and statistics
- No frameworks, no build step, no paid services

---

## 🗺️ Roadmap

- 🚧 **Online multiplayer: coming soon!** Create or join a room with a code and play with friends in real time
- Player colour and order customisation for every seat
- More board themes and pawn styles
- Web Worker AI for even smoother play

---

## 🩺 Troubleshooting

| Problem | Fix |
|---------|-----|
| Page looks blank or outdated | Do a hard refresh (**Ctrl + F5**) and make sure JavaScript is enabled. |
| No sound | Click anywhere on the page first (browsers block audio until you interact), and check **Sound** in the top bar. |
| Intro is annoying | Click **Skip intro**, or turn it off in **Settings**. |
| Something looks broken | Press **F12**, open **Console**, and look for red messages. |

---

*Made with ♟️ and a love for strategy games. Good luck reaching the centre!*
