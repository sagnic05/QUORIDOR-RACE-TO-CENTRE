# Real-browser test (Playwright + Chromium). Run: python3 tests/browser.py  (needs `pip install playwright` + browsers)
import subprocess, sys, time, os, re
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8123', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
res = []; errs = []
def chk(name, ok): res.append((name, bool(ok))); print(('PASS ' if ok else 'FAIL ') + name)
try:
  with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 800})
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:8123/index.html'); pg.wait_for_timeout(600)
    chk('intro shown first', pg.is_visible('#intro')); pg.click('#skip'); pg.wait_for_timeout(300)
    chk('home visible', pg.is_visible('#home')); chk('hero heading', 'THE CENTRE IS YOURS TO CLAIM.' in pg.inner_text('#home'))
    t = pg.inner_text('#home').lower(); chk('subtitle+tagline', 'outthink your rivals. control the board. race to the centre.' in t and 'one board. four rivals. one destination.' in t)
    chk('hero board svg + pawns', pg.locator('#heroBoard svg circle.pw').count() == 4)
    chk('hero board visible size', pg.locator('#heroBoard').bounding_box()['height'] > 100)
    for nav, sec in [('how', 'how'), ('stats', 'stats'), ('settings', 'settings'), ('home', 'home')]:
      pg.click(f'#nav [data-go={nav}]'); chk('nav ' + nav, pg.is_visible('#' + sec) and len(pg.inner_text('#' + sec)) > 20)
    pg.click('#snd'); chk('sound toggle', 'off' in pg.inner_text('#snd')); pg.click('#snd')
    pg.click('#home [data-go=setup]'); chk('setup visible', pg.is_visible('#setup') and pg.locator('#cDiff .opt').count() == 3)
    pg.click('#cCount .opt >> nth=1'); pg.click('#cDiff .opt >> nth=0'); pg.click('#cPers .opt >> nth=0'); pg.click('#cMode .opt >> nth=0')
    chk('card selection', pg.locator('#cCount .opt.sel').inner_text().startswith('3'))
    pg.click('#cCount .opt >> nth=0'); pg.fill('#pname', 'Tester'); pg.click('#start'); pg.wait_for_timeout(300)
    chk('game board 81 cells', pg.locator('#board .cell').count() == 81)
    chk('legal hints shown', pg.locator('.cell.hint').count() == 3)
    pg.click('.cell.hint >> nth=0'); pg.wait_for_timeout(1500)
    chk('pawn moved & AI replied', pg.evaluate('window.__quoridor.state().moves') >= 2)
    # wall placement with real mouse on pixel coords
    pg.wait_for_timeout(600); pg.click('#bWall')
    st = pg.evaluate('(()=>{const g=window.__quoridor.state();return [g.players[0].walls,g.turn,g.h.size+g.v.size]})()')
    c1 = pg.locator('.cell[data-r="3"][data-c="2"]').bounding_box(); c2 = pg.locator('.cell[data-r="4"][data-c="3"]').bounding_box()
    x = (c1['x'] + c1['width'] + c2['x']) / 2; y = (c1['y'] + c1['height'] + c2['y']) / 2
    pg.mouse.move(x, y); pg.wait_for_timeout(100)
    chk('preview green', pg.locator('.prev.ok').count() == 1)
    pg.keyboard.press('r'); pg.mouse.move(x + 1, y); pg.wait_for_timeout(100); chk('rotation keeps preview', pg.locator('.prev').count() == 1)
    pg.keyboard.press('r'); pg.mouse.move(x, y); pg.mouse.click(x, y); pg.wait_for_timeout(200)
    after = pg.evaluate('(()=>{const g=window.__quoridor.state();return [g.players[0].walls,g.h.size,g.v.size]})()')
    chk('wall placed, count -1', after[0] == st[0] - 1 and after[1] + after[2] == st[2] + 1); chk('wall element rendered', pg.locator('.wall').count() == st[2] + 1)
    pg.wait_for_timeout(1500); pg.click('#bWall'); pg.mouse.move(x, y); pg.wait_for_timeout(100)
    chk('overlap preview red + reason', pg.locator('.prev.bad').count() == 1 and 'already' in pg.inner_text('#status') or 'Overlaps' in pg.inner_text('#status'))
    w0 = pg.evaluate('window.__quoridor.state().players[0].walls'); pg.mouse.click(x, y)
    chk('illegal click costs nothing', pg.evaluate('window.__quoridor.state().players[0].walls') == w0)
    pg.keyboard.press('Escape'); chk('Esc cancels wall mode', pg.locator('#bMove.act').count() == 1)
    pg.click('#bWall'); pg.mouse.click(x, y, button='right'); chk('right-click cancels', pg.locator('#bMove.act').count() == 1)
    # local 2-player to victory
    pg.click('#nav [data-go=home]'); pg.click('#home [data-go=setup]'); pg.click('#cMode .opt >> nth=1'); pg.click('#cCount .opt >> nth=0'); pg.click('#start')
    for _ in range(12):
      if pg.is_visible('#modal'): break
      hs = pg.locator('.cell.hint'); best = None
      for i in range(hs.count()):
        r = int(hs.nth(i).get_attribute('data-r')); c = int(hs.nth(i).get_attribute('data-c')); d = abs(r - 4) + abs(c - 4)
        if best is None or d < best[0]: best = (d, i)
      hs.nth(best[1]).click(); pg.wait_for_timeout(120)
    chk('victory screen', pg.is_visible('#modal') and 'claims the centre' in pg.inner_text('#modal'))
    chk('no moves after win', pg.evaluate('window.__quoridor.state().winner') is not None and pg.locator('.cell.hint').count() == 0)
    pg.click('#mb .btn >> nth=1'); pg.click('#nav [data-go=stats]'); chk('stats recorded', 'Matches: 2' in pg.inner_text('#st') or 'Matches: 1' in pg.inner_text('#st'))
    for n in (3, 4):
      pg.click('#nav [data-go=home]'); pg.click('#home [data-go=setup]'); pg.click('#cMode .opt >> nth=1'); pg.click(f'#cCount .opt >> nth={n-2}'); pg.click('#start')
      chk(f'local {n} players', pg.locator('.pc').count() == n)
    pg.reload(); pg.wait_for_timeout(500); chk('refresh: intro or home shows', pg.is_visible('#intro') or pg.is_visible('#home'))
    pg.click('#skip'); chk('refresh: home visible after skip', pg.is_visible('#home') and pg.is_visible('.hero'))
    pg.click('#nav [data-go=settings]'); pg.uncheck('[data-k=intro]'); pg.select_option('[data-k=theme]', 'ember'); pg.reload(); pg.wait_for_timeout(500)
    chk('settings persisted (no intro, theme)', not pg.is_visible('#intro') and pg.evaluate('document.body.dataset.theme') == 'ember' and pg.is_visible('#home'))
    pg.click('#nav [data-go=how]'); pg.click('#tn'); chk('tutorial next', '2. movement' in pg.inner_text('#tut').lower())
    pg.click('#nav [data-go=home]'); pg.click('#home [data-go=setup]'); pg.click('#cMode .opt >> nth=2'); pg.click('#start'); pg.fill('#oName', 'A'); pg.click('#oCreate'); pg.wait_for_timeout(500)
    chk('online: clear setup message without Firebase config', 'firebase-config.js' in pg.inner_text('#oMsg'))
    for w, h in [(390, 800), (768, 1024)]:
      pg.set_viewport_size({'width': w, 'height': h}); pg.click('#nav [data-go=home]'); pg.wait_for_timeout(200)
      chk(f'responsive {w}px: hero visible, no h-scroll', pg.is_visible('.hero') and pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))
    pg.click('#home [data-go=setup]'); pg.click('#start'); pg.set_viewport_size({'width': 390, 'height': 800}); pg.click('#nav [data-go=home]'); pg.click('#home [data-go=setup]'); pg.click('#cMode .opt >> nth=0'); pg.click('#start'); pg.wait_for_timeout(200)
    chk('mobile board fits', pg.locator('#board').bounding_box()['width'] <= 390)
    real = [e for e in errs if 'firebase' not in e.lower() and '404' not in e]
    chk('no console errors', not real)
    if real: print(real)
    b.close()
finally: srv.terminate()
f = [n for n, ok in res if not ok]; print(f'\n{len(res)-len(f)}/{len(res)} browser checks passed'); sys.exit(1 if f else 0)
