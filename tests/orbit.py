import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=1280,height=800),has_touch=True)
    page.set_default_timeout(15000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print(m.text[:250]) if m.type=='error' else None)
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/')
    page.wait_for_selector('.product')
    page.keyboard.press('7')
    def btn(name):
        page.get_by_role('button',name=name,exact=True).click()
    def shot(name):
        page.wait_for_timeout(600)
        return page.screenshot(path='/tmp/orbit-'+name+'.png')
    btn('키캡 교체')
    page.keyboard.press('a')
    btn('검은 고양이')
    page.keyboard.press('a')
    btn('3D 보기')
    canvas=page.locator('.inspect canvas')
    canvas.wait_for()
    first=shot('open')
    box=canvas.bounding_box()
    x,y=box['x']+box['width']/2, box['y']+box['height']/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+170,y-60,steps=4)
    page.mouse.up()
    assert first!=shot('drag')
    btn('밑면')
    shot('back')
    btn('초기화')
    page.keyboard.press('Escape')
    page.wait_for_selector('dialog',state='detached')
    assert page.locator('.caps [aria-pressed=true]').count()==1
    btn('타건')
    page.set_viewport_size(dict(width=360,height=740))
    shot('header')
    page.locator('.inspectButton').tap()
    canvas.wait_for()
    before=shot('phone')
    page.keyboard.press('ArrowLeft')
    assert before!=shot('left')
    session=page.context.new_cdp_session(page)
    for event,points in [('touchStart',[dict(x=135,y=310)]),('touchMove',[dict(x=225,y=355)]),('touchEnd',[])]:
        session.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=points))
    assert shot('touch')!=open('/tmp/orbit-left.png','rb').read()
    btn('닫기')
    page.keyboard.down('s')
    assert page.locator('.individual .down').count()==1
    page.keyboard.up('s')
    if '--all' in sys.argv:
        for model in range(8):
            page.goto('http://localhost:3000/#/keyboard/'+str(model))
            page.reload()
            page.locator('.inspectButton').tap()
            canvas.wait_for()
            btn('밑면')
            btn('윗면')
            btn('닫기')
            print('viewer',model+1)
    assert not errors,errors
    print('3D viewer passed',page.url)
    browser.close()
