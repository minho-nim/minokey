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
    page.wait_for_function("document.querySelectorAll('.product').length===8 && document.querySelectorAll('.product small:not(.brandName)').length===8 && [...document.querySelectorAll('.product')].filter(p=>p.innerText.includes('스위치 녹음')).length===4")
    page.screenshot(path='/tmp/audio-gallery.png',full_page=True)
    page.locator('.sample').first.tap()
    page.wait_for_timeout(550)
    assert page.evaluate("hits.length===6 && hits.every(h=>h[0]===30720)")
    page.keyboard.press('7')
    page.wait_for_selector('.info')
    for name,author in [('적축','handygaber'),('갈축','majod'),('청축','EricsSoundschmiede'),('저소음 적축',None),('회목축',None)]:
        page.locator('.choose').tap()
        page.get_by_role('button',name=name,exact=True).tap()
        page.evaluate("hits=[]")
        page.keyboard.press('a')
        hits=page.evaluate('hits')
        print(name,hits)
        assert len(hits)==2
        if author:
            assert all(h[0]==30720 and h[3]==0.08 for h in hits)
            assert abs(hits[1][2]-hits[0][2]-.08)<1e-5
            page.get_by_role('button',name='스위치 녹음').tap()
            assert author in page.inner_text('dialog')
            page.keyboard.press('Escape')
        else:
            assert all(h[0]!=30720 for h in hits)
            assert page.inner_text('.info')=='합성음'
    page.route('**/sounds/red.wav',lambda route:route.abort())
    page.reload()
    page.wait_for_selector('.info')
    page.locator('.choose').tap()
    page.get_by_role('button',name='적축',exact=True).tap()
    assert page.inner_text('.info')=='합성음'
    browser.close()
