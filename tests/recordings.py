from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=320,height=680),is_mobile=True,has_touch=True)
    page.set_default_timeout(12000)
    page.add_init_script("""window.hits=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      hits.push([this.buffer.length,...args]);return start.apply(this,args)
    }""")
    url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/'
    page.goto(url)
    page.wait_for_function("document.querySelectorAll('.sample:enabled').length===8")
    assert not any(word in page.inner_text('body') for word in ('합성음','회목축','저소음 적축'))
    page.screenshot(path='/tmp/audio-gallery.png',full_page=True)
    page.locator('.sample').first.tap()
    page.wait_for_function('hits.length===6')
    assert page.evaluate("hits.every(h=>h[0]===30720)")
    page.keyboard.press('7')
    page.wait_for_selector('.info')
    def tap(name):
        page.get_by_role('button',name=name,exact=True).tap()
    for name,author in [('적축','handygaber'),('갈축','majod'),('청축','EricsSoundschmiede'),
                        ('흑축','ujonathan'),('게이트론 적축','IRF1010N'),('하코 바이올렛','grcekh'),
                        ('개조 황축','zrrion'),('갈축 FC660M','stu556')]:
        page.locator('.choose').tap()
        if name=='개조 황축':
            page.screenshot(path='/tmp/picker.png')
        tap(name)
        page.evaluate("hits=[]")
        page.keyboard.press('a')
        hits=page.evaluate('hits')
        print(name,hits)
        assert len(hits)==2 and all(h[0]==30720 and h[3]==0.08 for h in hits)
        assert abs(hits[1][2]-hits[0][2]-.08)<1e-5
        tap('스위치 녹음')
        assert author in page.inner_text('dialog')
        page.keyboard.press('Escape')
    page.evaluate("hits=[]")
    tap('키캡 교체')
    page.keyboard.press('f')
    tap('되돌리기')
    assert page.evaluate('hits.length===0')
    page.route('**/sounds/red.wav',lambda route:route.abort())
    page.goto(url+'#/keyboard/0')
    page.reload()
    page.wait_for_function("document.querySelector('.info')?.innerText.includes('녹음 오류')")
    page.keyboard.press('a')
    assert page.evaluate('hits.length===0')
    page.locator('.choose').tap()
    assert page.get_by_role('button',name='적축',exact=True).is_disabled()
    tap('청축')
    assert page.evaluate('hits.length===1')
    browser.close()
