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
        print(page.evaluate('[innerWidth,innerHeight,document.body.scrollHeight]'))

    page.goto('http://localhost:3000/')
    tap('독거미_AULA F87 Pro 합성음 미리 듣기')
    tap('독거미_AULA F87 Pro')
    page.wait_for_selector('.overview')
    page.wait_for_timeout(400)
    assert page.locator('.viewport').bounding_box()['height'] < 200
    tap('입력창')
    tap('KeyF')
    assert page.input_value('.entry') == 'f'
    tap('스위치')
    check()
    page.screenshot(path='/tmp/typing.png', full_page=True)
    tap('갈축')
    tap('키캡 교체')
    page.locator('.overview').tap(position=dict(x=8,y=8))
    tap('Escape')
    tap('검은 고양이')
    tap('키캡 끼우기')
    page.wait_for_timeout(350)
    check()
    page.screenshot(path='/tmp/editor.png', full_page=True)
    tap('확대')
    assert not page.locator('.overview').count()
    tap('타건')
    page.reload()
    page.wait_for_selector('.keyboard')
    assert not page.locator('.overview').count()
    tap('확대')
    page.wait_for_selector('.overview')
    for width,height in [(320,568),(360,740),(390,844),(760,920),(768,1024),(1200,740)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.wait_for_timeout(180)
        check()
        tap('키캡 교체')
        check()
        tap('타건')
    assert not errors,errors
    browser.close()
