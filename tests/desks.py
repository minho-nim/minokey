import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=1400,height=900),has_touch=True)
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/')
    def btn(label):
        page.get_by_role('button',name=label,exact=True).tap()
    def snap(name):
        page.wait_for_timeout(300)
        page.screenshot(path='/tmp/desk-'+name+'.png')
    def check(kind):
        page.wait_for_selector('.app[data-desk='+kind+']')
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
    check('fabric')
    btn('배경 선택')
    snap('choices')
    btn('원목 책상')
    check('oak')
    snap('oak')
    page.keyboard.press('6')
    page.wait_for_selector('.keyboard')
    snap('board')
    btn('키캡 교체')
    page.keyboard.press('a')
    btn('검은 고양이')
    page.keyboard.press('a')
    for w in [1301,1081,1051,901,768,400,320,360]:
        page.set_viewport_size(dict(width=w,height=740))
        page.wait_for_timeout(120)
        check('oak')
        assert page.evaluate("[...document.querySelectorAll('header button')].every(el=>el.getBoundingClientRect().right<=innerWidth)"),w
    btn('배경 선택')
    snap('small')
    btn('화이트 데스크')
    check('white')
    snap('white')
    assert page.locator('.caps [aria-pressed=true]').count()==1
    btn('3D 보기')
    page.wait_for_selector('.inspect canvas')
    snap('3d')
    btn('닫기')
    page.reload()
    check('white')
    btn('목록으로')
    page.wait_for_selector('.gallery')
    snap('home')
    btn('배경 선택')
    btn('패브릭 매트')
    check('fabric')
    assert not errors,errors
    print('Desktop, mobile, 3D and persistence passed')
    browser.close()
