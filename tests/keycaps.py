import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium',
                                args=['--no-sandbox', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=1280, height=800))
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/')
    page.wait_for_selector('.product')

    def click(name):
        page.get_by_role('button', name=name, exact=True).click()

    for number, profile in [('1','OSA'), ('4','OEM'), ('6','Cherry')]:
        page.keyboard.press(number)
        page.locator('.info').click()
        info = page.inner_text('dialog')
        assert profile in info and '실제 타건 녹음' in info
        click('닫기')
        click('키캡 교체')
        page.keyboard.press('f')
        click('3D 보기')
        viewer=page.locator('.inspect canvas')
        viewer.wait_for()
        page.wait_for_timeout(550)
        removed=viewer.screenshot(path='/tmp/exposed-'+number+'.png')
        click('닫기')
        click('되돌리기')
        click('3D 보기')
        viewer.wait_for()
        page.wait_for_timeout(550)
        assert removed!=viewer.screenshot()
        click('닫기')
        click('목록으로')
        page.wait_for_selector('.product')
        print(profile, 'passed')
    assert not errors,errors
    browser.close()
