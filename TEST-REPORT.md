# Test report
## Executed and passed
- Unit tests (node --test): 25/25 — rules, jumps, walls (h/v, overlap, crossing, bounds, path protection, count, turn), win, geometry, AI legality (all levels × personalities × 2/3/4 players), serialisation, transaction logic simulated for 2/3/4 players, conflict rejection, rules file, example config.
- Real-browser tests (Playwright + headless Chromium, served over http): 38/38 — intro shown and skipped; homepage visible with heading, subtitle, tagline, buttons, animated 4-pawn board; all nav screens; sound toggle; setup cards; single-player game vs AI; pawn move; wall preview (green), rotation, real mouse placement, wall count −1, overlap rejected with reason and no cost, Esc and right-click cancel; local 2-player played to victory, victory screen, no moves after win; stats recorded; local 3 and 4 players; refresh; settings persistence (intro off, theme); tutorial; online screen shows setup message without Firebase; layouts at 390 px and 768 px with no horizontal scroll; mobile board fits; no console errors.
- All of the above were also run on an extracted copy of the ZIP.
## NOT verified
- Real Firebase (create/join/lobby/sync/disconnect/reconnect/security rules): no network or Firebase project available. Only the pure transaction logic was tested.
- Touch input (two-tap wall placement) and real sound/music output; Firefox/Safari; fullscreen; browser-side pause/restart buttons beyond what is listed.
## Known limitations
Not cheat-proof; no online turn timeout; online history shows move numbers only; Restart disabled online; AI runs on the main thread (bounded work); only your own pawn colour is selectable.
