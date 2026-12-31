"""Run against public/ served on localhost:8558. Isolated UI fixtures only."""
from playwright.sync_api import sync_playwright
from datetime import date
from urllib.parse import parse_qs, urlsplit
errors = []
def respond(route):
    path = route.request.url.split('/api/')[1].split('?')[0]
    fixtures = {
        'session':dict(scope='write',owner=False),
        'folders':[dict(id='knowledge',name='Connaissances',parent_id=None)]+[dict(id=str(n),name='Dossier '+str(n),parent_id=None) for n in range(32)],
        'nodes':[],
        'overview':dict(counts=[dict(type=t,status='active',total=i+1) for i,t in enumerate(
            ['project','task','document','knowledge','skill','note'])] if populated else [],projects=[],upcoming=[]),
        'memory-evolution':dict(rows=[dict(day=date(2026,12,i+1).isoformat(),node_count=n,partial=i==6)
            for i,n in reversed(list(enumerate([0,8,7,9,14,18,21])))] if populated else [])
    }
    if path == 'nodes' and populated and parse_qs(urlsplit(route.request.url).query).get('folder_tree')==['knowledge']:
        route.fulfill(json=[dict(id='fixture-note',title='Fixture connaissance',type='knowledge',status='active',content='Texte de test isolé',tags=['fixture'],updated_at='2026-12-30T12:00:00Z')])
        return
    if path == 'galaxy':
        kind = parse_qs(urlsplit(route.request.url).query)['kind'][0]
        nodes = [dict(id=str(n),title='Fixture '+str(n),type='project' if n==0 else 'knowledge',importance=3,project_id='0' if n else None,created_at='2026-12-%02dT12:00Z'%(n+1)) for n in range(21)] if populated else []
        edges = [dict(id=str(n),source_id='0',target_id=str(n),status='confirmed',type='fixture') for n in range(1,len(nodes))]
        route.fulfill(json=dict(kind=kind,revision='r-fixture',rows=nodes if kind=='nodes' else edges,next=None))
        return
    assert path in fixtures,path
    route.fulfill(json=fixtures[path])
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,populated in [(390,True),(320,True),(1440,True),(390,False)]:
        page=browser.new_page(viewport=dict(width=width,height=900),reduced_motion='reduce')
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.route('**/api/**',respond)
        page.goto('http://127.0.0.1:8558/')
        if page.is_visible('#boot-skip'): page.click('#boot-skip')
        page.fill('#token','local-fixture')
        page.click('#login-submit')
        page.wait_for_selector('.ring' if populated else '.mix p')
        page.wait_for_selector('.studio-mode-strip')
        assert page.inner_text('#page-title')=='Observatoire'
        assert page.inner_text('.command-metrics .metric:first-child b')==('21' if populated else '0')
        assert page.locator('.observatory-scene .galaxy-stage').bounding_box()['height']>=350
        assert page.locator('.studio-mode-strip button').first.get_attribute('aria-pressed')=='true'
        page.get_by_role('button',name='⌘ Neural',exact=True).click()
        assert page.locator('.studio-mode-strip button').nth(1).get_attribute('aria-pressed')=='true'
        page.get_by_role('button',name='✳ Galaxy 3D',exact=True).click()
        assert page.locator('.studio-mode-strip button').first.get_attribute('aria-pressed')=='true'
        assert page.locator('.studio-mode-strip button').count()==9
        for mode in ['sphere','orbit','matrix','command','timeline','focus','cinematic']:
            b=page.locator('.studio-mode-strip button[data-mode="'+mode+'"]')
            b.click()
            assert b.get_attribute('aria-pressed')=='true'
            assert page.locator('.observatory-scene .galaxy-stage').get_attribute('data-projection')==('galaxy' if mode=='cinematic' else mode)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('.studio-mode-strip button[data-mode="galaxy"]').click()
        page.get_by_role('button',name='Immersion',exact=True).click()
        assert page.locator('.galaxy-immersive').is_visible()
        page.get_by_role('button',name='Quitter l’immersion',exact=True).click()
        assert page.locator('.galaxy-immersive').count()==0
        if populated:
            assert page.inner_text('.ring b')=='21'
            assert page.inner_text('.columns li:last-child b')=='≥21'
            assert page.locator('.columns li:last-child div').bounding_box()['height']>60
            assert page.locator('.columns li:first-child div').bounding_box()['height']==0
        else:
            assert page.locator('.columns,.ring').count()==0
        assert page.locator('.home-dashboard > .stats button').count()==5
        assert page.locator('.home-dashboard > .command-metrics .metric').count()==6
        assert page.locator('.home-dashboard > section').first.get_attribute('class')=='galaxy-panel observatory-scene'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path='/tmp/sb%d-%s.png'%(width,populated))
        if width<700:
            page.click('#menu-btn')
            page.locator('#nav button').last.scroll_into_view_if_needed()
            assert page.locator('#nav button').last.bounding_box()['y']<900
            page.click('#menu-btn')
        page.locator('.home-dashboard > .stats button').nth(2).click()
        page.wait_for_selector('.home-dashboard',state='detached')
        assert page.inner_text('#page-title')=='Tâches'
        if width<700:
            page.click('#menu-btn')
        page.locator('#nav button').filter(has_text='Connaissances').click()
        page.wait_for_selector('#catalog-switch',state='visible')
        assert page.locator('#items').get_attribute('data-presentation')=='catalog'
        assert page.locator('.catalog-card').count()==int(populated)
        page.click('#catalog-list')
        assert page.locator('#items').get_attribute('data-presentation')=='list'
        page.click('#catalog-grid')
        assert page.locator('#items').get_attribute('data-presentation')=='catalog'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.close()
        print(width,populated,'OK')
    assert not errors,errors
    browser.close()
