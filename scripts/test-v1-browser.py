"""Run against public/ served on localhost:8558. Isolated UI fixtures only."""
from playwright.sync_api import sync_playwright
from datetime import date
errors = []
def respond(route):
    path = route.request.url.split('/api/')[1].split('?')[0]
    fixtures = {
        'session':dict(scope='write',owner=False),
        'folders':[dict(id=str(n),name='Dossier '+str(n),parent_id=None) for n in range(32)],
        'nodes':[],
        'overview':dict(counts=[dict(type=t,status='active',total=i+1) for i,t in enumerate(
            ['project','task','document','knowledge','skill','note'])] if populated else [],projects=[],upcoming=[]),
        'memory-evolution':dict(rows=[dict(day=date(2026,12,i+1).isoformat(),node_count=n,partial=i==6)
            for i,n in reversed(list(enumerate([0,8,7,9,14,18,21])))] if populated else [])
    }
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
        if populated:
            assert page.inner_text('.ring b')=='21'
            assert page.inner_text('.columns li:last-child b')=='≥21'
            assert page.locator('.columns li:last-child div').bounding_box()['height']>60
            assert page.locator('.columns li:first-child div').bounding_box()['height']==0
        else:
            assert page.locator('.columns,.ring').count()==0
        assert page.locator('.home-dashboard > .stats button').count()==4
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path='/tmp/sb%d-%s.png'%(width,populated))
        if width<700:
            page.click('#menu-btn')
            page.locator('#nav button').last.scroll_into_view_if_needed()
            assert page.locator('#nav button').last.bounding_box()['y']<900
            page.click('#menu-btn')
        page.locator('.home-dashboard > .stats button').nth(1).click()
        page.wait_for_selector('.home-dashboard',state='detached')
        assert page.inner_text('#page-title')=='Tâches'
        page.close()
        print(width,populated,'OK')
    assert not errors,errors
    browser.close()
