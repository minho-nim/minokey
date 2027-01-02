from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=400, height=810), has_touch=True, is_mobile=True)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def tap(name):
        page.get_by_role('button', name=name, exact=True).tap()

    def check():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator('.keyboard').count()==1
        assert not page.locator('.overview,.zoom,.zoomed').count()
        assert page.evaluate('''()=>{
            const board=document.querySelector('.keyboard').getBoundingClientRect()
            return board.left>=0 && board.right<=innerWidth && board.top>=0 && board.bottom<=innerHeight
        }''')
        print(page.evaluate('[innerWidth,innerHeight,document.body.scrollHeight]'))

    import sys
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/')
    tap('독거미_AULA F87 Pro 스위치 녹음 미리 듣기')
    tap('독거미_AULA F87 Pro')
    page.wait_for_selector('.keyboard')
    page.wait_for_timeout(400)
    check()
    box=page.locator('[aria-label=KeyF]').bounding_box()
    session=page.context.new_cdp_session(page)
    point=dict(x=box['x']+box['width']/2,y=box['y']+box['height']/2)
    session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[point]))
    down=page.locator('.individual .down')
    assert down.count()==1 and down.bounding_box()['height']<box['height']*.9
    assert page.locator('[aria-label=KeyF]').bounding_box()==box
    session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    page.wait_for_timeout(200)
    assert not down.count()
    assert abs(page.locator('.individual .released').bounding_box()['height']-box['height'])<1

    tap('입력창')
    tap('KeyF')
    assert page.input_value('.entry') == 'f'
    tap('스위치')
    check()
    page.screenshot(path='/tmp/typing.png', full_page=True)
    tap('갈축')
    tap('키캡 교체')
    tap('Escape')
    tap('검은 고양이')
    tap('키캡 끼우기')
    page.wait_for_timeout(350)
    check()
    page.screenshot(path='/tmp/editor.png', full_page=True)
    tap('타건')
    page.reload()
    page.wait_for_selector('.keyboard')
    for width,height in [(320,568),(360,740),(390,844),(760,920),(768,1024),(1200,740)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.wait_for_timeout(180)
        check()
        tap('키캡 교체')
        check()
        tap('타건')
    assert not errors,errors
    browser.close()
