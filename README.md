# Quoridor: Race to the Centre
Vanilla HTML/CSS/JS. No frameworks, no paid services.

## Run (AI and local play need no setup)
1. Extract the ZIP. 2. Open the folder in VS Code. 3. Install the **Live Server** extension. 4. Right-click `index.html` → **Open with Live Server**.
(ES modules need http; double-clicking index.html will not work.) If something looks wrong, any red error appears in a banner at the bottom of the page; also press F12 → Console.

## Play
PLAY NOW → Single Player (1 human + 1–3 AI, difficulty and personality cards), Local Multiplayer (2–4) or Online. Click a highlighted cell to move. **Wall** → **R** rotates → green preview = legal, red = illegal (reason shown) → click to place. **Esc**, right-click or Cancel leaves wall mode. Touch: tap to preview, tap again to place.

## Online multiplayer (free Firebase Spark plan, no billing)
1. console.firebase.google.com → Add project (do NOT upgrade the plan).
2. Authentication → Sign-in method → enable **Anonymous**.
3. Realtime Database → Create database.
4. Realtime Database → **Rules** → paste `database.rules.json` → Publish.
5. Project settings → Your apps → add a Web app → copy the config.
6. Copy `firebase-config.example.js` to `firebase-config.js`, fill it in. (Web config values are not secrets; the rules protect data. Never use a service-account key.)
7. Online → Create Room → share the 5-letter code; others Join; everyone Ready; host Starts.
On GitHub Pages also add `username.github.io` under Authentication → Settings → Authorized domains.
Free-tier (Spark) limits are roughly 1 GB stored, 10 GB/month transfer, 100 simultaneous connections; check Firebase pricing for current numbers.
Not cheat-proof: rules check membership and version order, and every move is re-validated by the engine inside a transaction, but a determined room member could still send a legal move for another seat. No turn timeout. Dropped players show "disconnected"; the same browser rejoining the code keeps its seat.

## Tests
`npm test` (Node 18+) runs unit tests. `python3 tests/browser.py` runs real-browser tests (needs `pip install playwright` and `playwright install chromium`).

## GitHub Pages
Paths are relative. Create a public repo, upload the folder contents, Settings → Pages → deploy from `main` / root.
