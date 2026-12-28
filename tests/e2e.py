"""Production browser checks. Run npm start first, then python tests/e2e.py."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get('MINDSENSEI_URL', 'http://127.0.0.1:3000')
OUTPUT = Path('test-results')
OUTPUT.mkdir(exist_ok=True)

def db(page):
    return page.evaluate('''async () => {
      const database = await new Promise((resolve, reject) => { const r = indexedDB.open('mindsensei-db', 2); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      const read = (name) => new Promise((resolve, reject) => { const r = database.transaction(name).objectStore(name).getAll(); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      const [sessions, state, achievements, daily] = await Promise.all(['sessions','state','achievements','dailyAggregates'].map(read));
      database.close(); return {sessions, profile: state.find(s => s.id === 'profile')?.value, achievements, daily};
    }''')

def goto(page, route):
    page.goto(BASE + route)
    page.wait_for_load_state('networkidle')

def begin(page, engine):
    goto(page, '/train/' + engine)
    page.get_by_role('button', name='Quick · 8 rounds').click()
    page.get_by_role('button', name='Begin Session').click()
    page.clock.run_for(2200)

def complete(page, engine, pause_test=False, early_test=False, retry_test=False):
    begin(page, engine)
    if pause_test:
        page.get_by_role('button', name='Pause', exact=True).click()
        hud = page.locator('.game-hud').inner_text()
        page.clock.run_for(20000)
        assert page.locator('.game-hud').inner_text() == hud
        expect(page.get_by_role('heading', name='Take a breath.')).to_be_visible()
        page.get_by_role('button', name='Resume session').click()
    digits=[]
    last_digit=None
    sent_early=False
    injected=False
    for _ in range(1600):
        if page.get_by_role('heading', name='Session complete.').count():
            break
        if engine == 'focus' and page.get_by_role('button', name='Circle target', exact=True).count():
            page.get_by_role('button', name='Circle target', exact=True).click()
        elif engine == 'memory':
            if page.locator('.memory-digit').count():
                digit=page.locator('.memory-digit').inner_text()
                if digit != '·' and last_digit is None: digits.append(digit)
                last_digit = None if digit == '·' else digit
            elif page.locator('.number-pad').count():
                assert digits, 'No sequence captured'
                for digit in digits: page.keyboard.press(digit)
                digits=[]
                last_digit=None
            elif page.locator('.round-feedback').count():
                assert 'Perfect recall.' in page.locator('.round-feedback').inner_text()
        elif engine == 'reaction':
            if early_test and not sent_early and page.locator('.signal-waiting').count():
                page.keyboard.press('Space')
                page.keyboard.press('Space')
                sent_early=True
                expect(page.get_by_role('heading', name='Too early. Wait for GO.')).to_be_visible()
            elif page.locator('.signal-go').count(): page.keyboard.press('Space')
        elif engine == 'logic' and page.locator('.option-btn').count():
            if retry_test and not injected and 'Round 8 of 8' in page.locator('.game-hud').inner_text():
                page.evaluate('''() => {
                    const original = IDBDatabase.prototype.transaction;
                    let failed = false;
                    IDBDatabase.prototype.transaction = function(...args) {
                        if (!failed && args[1] === 'readwrite') { failed = true; throw new DOMException('Simulated full storage', 'QuotaExceededError'); }
                        return original.apply(this, args);
                    };
                }''')
                injected=True
            sequence=[int(s.replace(',','')) for s in page.locator('.seq-num:not(.seq-mystery)').all_text_contents()]
            options=[int(s.replace(',','')) for s in page.locator('.option-btn').evaluate_all('(buttons) => buttons.map(b => b.lastChild.textContent)')]
            candidates=[]
            if all(sequence[i]-sequence[i-1] == sequence[1]-sequence[0] for i in range(1,len(sequence))): candidates.append(sequence[-1]+sequence[1]-sequence[0])
            if all(sequence[i]*sequence[0] == sequence[i-1]*sequence[1] for i in range(1,len(sequence))): candidates.append(sequence[-1]*sequence[1]//sequence[0])
            if all(sequence[i] == sequence[i-1]+sequence[i-2] for i in range(2,len(sequence))): candidates.append(sequence[-1]+sequence[-2])
            if all(sequence[i]-2*sequence[i-1] == sequence[1]-2*sequence[0] for i in range(1,len(sequence))): candidates.append(sequence[-1]*2+sequence[1]-2*sequence[0])
            candidates.append(sequence[-2]+sequence[-2]-sequence[-4])
            choice=next((v for v in candidates if v in options),options[0])
            page.keyboard.press(str(options.index(choice)+1))
        page.clock.run_for(100)
    else: raise AssertionError(f'{engine} did not finish: {page.locator("main").inner_text()}')
    if retry_test:
        expect(page.get_by_role('button',name='Retry saving')).to_be_visible()
        assert len(db(page)['sessions']) == 3, 'A failed transaction changed history'
        page.get_by_role('button',name='Retry saving').click()
    expect(page.get_by_text('Progress saved on this device',exact=False)).to_be_visible(timeout=10000)
    assert page.locator('.result-score').inner_text().strip() != 'NaN/100'
    if engine == 'memory': assert int(page.locator('.result-score').inner_text().split('/')[0]) >= 80
    page.screenshot(path=str(OUTPUT / f'{engine}-results.png'), full_page=True)
    print(f'PASS complete {engine} session', flush=True)

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(headless=True)
    context=browser.new_context(viewport={'width':1440,'height':1000}, timezone_id='Asia/Kolkata', accept_downloads=True)
    page=context.new_page()
    errors=[]
    external=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('request',lambda request: external.append(request.url) if not request.url.startswith(BASE) and request.url.startswith('http') else None)
    page.clock.install(time="2026-12-11T05:30:00Z")
    goto(page,'/dashboard')
    expect(page.get_by_role('heading',name='Your sharper self starts here.')).to_be_visible()
    goto(page,'/')
    page.locator('.discipline-switcher').get_by_role('button',name='Memory').click()
    expect(page.locator('.discipline-switcher').get_by_role('button',name='Memory')).to_have_attribute('aria-pressed','true')
    expect(page.locator('.spotlight-copy').get_by_role('heading',name='Hold on to more.')).to_be_visible()
    page.locator('.spotlight-copy').get_by_role('link',name='Train Memory').click()
    expect(page.get_by_role('heading',name='Make it stick.')).to_be_visible()
    goto(page,'/train')
    length=page.get_by_role('group',name='Default session length')
    length.get_by_role('button',name='Standard · 16 rounds').click()
    expect(length.get_by_role('button',name='Standard · 16 rounds')).to_have_attribute('aria-pressed','true')
    page.locator('.studio-card').filter(has=page.get_by_role('heading',name='Focus',exact=True)).click()
    expect(page.get_by_role('button',name='Standard · 16 rounds')).to_have_attribute('aria-pressed','true')
    goto(page,'/train')
    page.get_by_role('group',name='Default session length').get_by_role('button',name='Quick · 8 rounds').click()
    expect(page.get_by_role('group',name='Default session length').get_by_role('button',name='Quick · 8 rounds')).to_have_attribute('aria-pressed','true')
    print('PASS landing discipline explorer and saved studio session controls',flush=True)

    cold = browser.new_context(viewport={'width':390,'height':844})
    cold_errors=[]
    cold_page=cold.new_page()
    cold_page.on('pageerror',lambda error: cold_errors.append(str(error)))
    cold_page.on('requestfailed',lambda request: cold_errors.append(request.url) if '.woff' in request.url else None)
    goto(cold_page,'/')
    cold_page.evaluate('() => navigator.serviceWorker.ready.then(() => true)')
    cold_page.wait_for_function('!!navigator.serviceWorker.controller')
    manifest=cold.request.get(BASE+'/manifest.json').json()
    assert manifest['display'] == 'standalone'
    assert cold.request.get(BASE+manifest['icons'][0]['src']).ok
    cold.set_offline(True)
    for route in ['/dashboard','/train','/train/focus','/train/memory','/train/reaction','/train/logic','/settings']:
        goto(cold_page,route)
        expect(cold_page.locator('h1')).to_be_visible()
        if route.startswith('/train/'):
            expect(cold_page.get_by_role('button',name='Begin Session')).to_be_enabled()
    cold_page.evaluate('() => document.fonts.ready.then(() => true)')
    # Verify shipped web fonts; OS fallback faces can legitimately be unavailable.
    fonts=cold_page.evaluate("""() => {
        const normalize=family=>family.replace(/['"]/g,'').trim();
        const style=getComputedStyle(document.documentElement);
        const required=['--font-body','--font-editorial'].map(name=>normalize(style.getPropertyValue(name).split(',')[0]));
        return { required, faces:Array.from(document.fonts).map(font=>({family:normalize(font.family),status:font.status})) };
    }""")
    assert all(any(face['family']==family and face['status']=='loaded' for face in fonts['faces']) for family in fonts['required']), fonts
    assert not cold_errors, cold_errors
    cold.close()
    print('PASS cold offline launch without warming training routes, install manifest and icons',flush=True)
    page.clock.pause_at("2026-12-11T06:30:00Z")
    for engine in ['focus','memory','reaction','logic']:
        complete(page,engine,pause_test=engine=='focus',early_test=engine=='reaction',retry_test=engine=='logic')
    saved=db(page)
    assert len(saved['sessions']) == 4
    assert len(saved['daily']) == 4
    assert saved['profile']['xp']['totalXp'] > 0
    assert saved['profile']['streak']['currentStreak'] == 1
    assert any(a['id']=='first-session' for a in saved['achievements'])
    goto(page,'/dashboard')
    expect(page.locator('.sessions-table tbody tr')).to_have_count(4)
    page.reload(); page.wait_for_load_state('networkidle')
    assert db(page)['profile']['xp'] == saved['profile']['xp']
    page.locator('#history-filter').select_option('focus')
    expect(page.locator('.sessions-table tbody tr')).to_have_count(1)
    page.locator('#history-filter').select_option('all')
    page.get_by_role('button',name='See all',exact=True).click()
    expect(page.locator('.achievement-item')).to_have_count(14)
    page.screenshot(path=str(OUTPUT/'dashboard-populated.png'),full_page=True)
    print('PASS persistence, aggregates, dashboard filters, achievements',flush=True)

    goto(page,'/settings')
    page.get_by_role('switch',name='Reduced motion').click()
    expect(page.get_by_role('switch',name='Reduced motion')).to_have_attribute('aria-checked','true')
    assert page.locator('html').get_attribute('data-reduced-motion') == 'true'
    page.get_by_role('switch',name='Sound effects').click()
    expect(page.get_by_role('switch',name='Sound effects')).to_have_attribute('aria-checked','false')
    page.locator('#session-length').select_option('16')
    expect(page.locator('.settings-status')).to_contain_text('Session preference saved.')
    page.reload(); page.wait_for_load_state('networkidle')
    expect(page.get_by_role('switch',name='Reduced motion')).to_have_attribute('aria-checked','true')
    expect(page.locator('#session-length')).to_have_value('16')
    goto(page,'/train/memory')
    expect(page.get_by_role('button',name='Standard · 16 rounds')).to_have_attribute('aria-pressed','true')
    goto(page,'/settings')
    with page.expect_download() as download_info: page.get_by_role('button',name='Export backup').click()
    download=download_info.value
    backup_path=OUTPUT/'test-backup.json'
    download.save_as(str(backup_path))
    backup=json.loads(backup_path.read_text())
    assert len(backup['sessions']) == 4 and len(backup['dailyAggregates']) == 4
    page.locator('input[type=file]').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':json.dumps({'version':1,'sessions':[]}).encode()})
    expect(page.locator('.settings-status[role=alert]')).to_be_visible()
    assert len(db(page)['sessions']) == 4
    page.locator('input[type=file]').set_input_files(str(backup_path))
    expect(page.get_by_role('dialog')).to_be_visible()
    page.get_by_role('button',name='Cancel',exact=True).click()
    assert len(db(page)['sessions']) == 4
    page.get_by_role('button',name='Clear training data',exact=True).click()
    page.get_by_role('dialog').get_by_role('button',name='Clear training data').click()
    expect(page.locator('.settings-status')).to_contain_text('Training data cleared.')
    assert len(db(page)['sessions']) == 0
    expect(page.get_by_role('switch',name='Reduced motion')).to_have_attribute('aria-checked','true')
    page.locator('input[type=file]').set_input_files(str(backup_path))
    page.get_by_role('button',name='Restore backup',exact=True).click()
    expect(page.locator('.settings-status')).to_contain_text('Imported 4 sessions.')
    assert db(page)['profile']['xp'] == saved['profile']['xp']
    print('PASS settings persistence, backup export, invalid import, clear and restore',flush=True)

    other=context.new_page()
    goto(other,'/settings')
    other.get_by_role('switch',name='Reduced motion').click()
    expect(page.get_by_role('switch',name='Reduced motion')).to_have_attribute('aria-checked','false')
    other.close()
    print('PASS shared progress across tabs',flush=True)

    # Reset difficulty uses a review step and keeps earned progress.
    goto(page,'/settings')
    page.get_by_role('button',name='Reset',exact=True).click()
    page.get_by_role('button',name='Cancel',exact=True).click()
    assert db(page)['profile']['xp'] == saved['profile']['xp']
    page.get_by_role('button',name='Reset',exact=True).click()
    page.get_by_role('button',name='Reset difficulty',exact=True).click()
    expect(page.locator('.settings-status')).to_contain_text('reset to 30')
    assert all(value == 30 for value in db(page)['profile']['difficulty'].values())
    assert len(db(page)['sessions']) == 4

    # Imported expired streaks must update immediately during client navigation.
    stale=json.loads(json.dumps(backup))
    stale['streak']={'currentStreak':7,'longestStreak':7,'lastActiveDate':'2020-01-01'}
    page.locator('input[type=file]').set_input_files({'name':'stale-streak.json','mimeType':'application/json','buffer':json.dumps(stale).encode()})
    page.get_by_role('button',name='Restore backup',exact=True).click()
    expect(page.locator('.settings-status')).to_contain_text('Imported 4 sessions.')
    page.locator('.desktop-nav').get_by_role('link',name='Overview',exact=True).click()
    expect(page.locator('.overview-stat').filter(has_text='Day streak').locator('strong')).to_have_text('0')

    # A multi-day backup exercises trend points, daily aggregates and pagination.
    historical=json.loads(json.dumps(backup))
    historical['sessions']=[]
    current_time=page.evaluate('Date.now()')
    for day in range(12):
        for index,original in enumerate(backup['sessions']):
            record={**original,'id':f'history-{day}-{index}','timestamp':current_time-day*86400000-index*1000,'score':45+day*3+index}
            historical['sessions'].append(record)
    goto(page,'/settings')
    page.locator('input[type=file]').set_input_files({'name':'history.json','mimeType':'application/json','buffer':json.dumps(historical).encode()})
    page.get_by_role('button',name='Restore backup',exact=True).click()
    expect(page.locator('.settings-status')).to_contain_text('Imported 48 sessions.')
    goto(page,'/dashboard')
    expect(page.locator('.trend-chart circle')).to_have_count(12)
    expect(page.locator('.sessions-table tbody tr')).to_have_count(8)
    page.get_by_role('button',name='Load more sessions').click()
    expect(page.locator('.sessions-table tbody tr')).to_have_count(16)
    page.locator('#history-filter').select_option('memory')
    expect(page.locator('.sessions-table tbody tr')).to_have_count(8)
    page.get_by_role('button',name='Load more sessions').click()
    expect(page.locator('.sessions-table tbody tr')).to_have_count(12)
    assert len(db(page)['daily']) == 48
    page.screenshot(path=str(OUTPUT/'dashboard-trends.png'),full_page=True)

    # A standard session reaches its active-time limit and cancellation leaves no records.
    goto(page,'/train/logic')
    page.get_by_role('button',name='Standard · 16 rounds').click()
    page.get_by_role('button',name='Begin Session').click()
    page.clock.run_for(302200)
    expect(page.get_by_role('heading',name='Session complete.')).to_be_visible()
    expect(page.get_by_text('Progress saved on this device',exact=False)).to_be_visible()
    timed=max(db(page)['sessions'],key=lambda session:session['timestamp'])
    assert timed['duration'] == 300000
    assert timed['score'] == 0
    count=len(db(page)['sessions'])
    goto(page,'/train/focus')
    page.get_by_role('button',name='Begin Session').click()
    page.locator('.desktop-nav').get_by_role('link',name='Overview',exact=True).click()
    page.clock.run_for(310000)
    assert len(db(page)['sessions']) == count
    goto(page,'/train/memory')
    page.get_by_role('button',name='Begin Session').click()
    page.clock.run_for(2200)
    page.get_by_role('button',name='Pause',exact=True).click()
    page.get_by_role('button',name='Discard session',exact=True).click()
    page.clock.run_for(310000)
    assert len(db(page)['sessions']) == count
    goto(page,'/settings')
    page.locator('input[type=file]').set_input_files(str(backup_path))
    page.get_by_role('button',name='Restore backup',exact=True).click()
    expect(page.locator('.settings-status')).to_contain_text('Imported 4 sessions.')
    print('PASS difficulty reset, expired streak restore, trends, pagination, session timeout and timer cleanup',flush=True)


    page.set_viewport_size({'width':390,'height':844})
    goto(page,'/train')
    page.get_by_role('button',name='Open navigation',exact=True).click()
    expect(page.locator('.sidebar-logo')).to_be_focused()
    page.keyboard.press('Escape')
    expect(page.get_by_role('button',name='Open navigation',exact=True)).to_be_focused()
    for width in [320,390,768,1440]:
        page.set_viewport_size({'width':width,'height':900})
        for route in ['/','/dashboard','/train','/settings','/train/focus','/train/memory','/train/reaction','/train/logic']:
            goto(page,route)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'Overflow {width}: {route}'
            if route == '/':
                bounds=page.locator('.hero-editorial').bounding_box()
                assert bounds and bounds['x'] >= 0 and bounds['x']+bounds['width'] <= width, f'Clipped hero at {width}px'
    page.set_viewport_size({'width':390,'height':844})
    goto(page,'/dashboard')
    page.screenshot(path=str(OUTPUT/'mobile-dashboard.png'),full_page=True)
    goto(page,'/settings')
    page.screenshot(path=str(OUTPUT/'mobile-settings.png'),full_page=True)
    print('PASS mobile menu, keyboard focus and responsive routes at four widths',flush=True)

    page.set_viewport_size({'width':1440,'height':1000})
    page.evaluate('() => navigator.serviceWorker.ready.then(() => true)')
    # Start from a new page so offline routes cannot rely on the old page DOM.
    offline=context.new_page()
    context.set_offline(True)
    for route in ['/dashboard','/train','/train/focus','/train/memory','/train/reaction','/train/logic','/settings','/']:
        offline.goto(BASE+route)
        offline.wait_for_load_state('networkidle')
        expect(offline.locator('h1')).to_be_visible()
    goto(offline,'/train')
    offline.locator('.studio-card').filter(has=offline.get_by_role('heading',name='Focus',exact=True)).click()
    expect(offline.get_by_role('heading',name='Find your focus.')).to_be_visible(timeout=15000)
    complete(offline,'focus')
    assert len(db(offline)['sessions']) == 5
    context.set_offline(False)
    offline.close()
    print('PASS offline launch, every route, internal navigation and completed session',flush=True)

    assert not errors, errors
    assert not external, external
    print('PASS no uncaught browser errors or external requests',flush=True)
    browser.close()
