from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=1280, height=800),has_touch=True)
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto("http://localhost:3000/")
    for i in reversed(range(8)):
        page.locator('.product').nth(i).evaluate('el=>el.click()')
        page.wait_for_selector('.target')
        count = page.locator('.target').count()
        assert count == [88,87,87,87,87,87,81,99][i]
        print(page.inner_text('h1'), count)
        page.locator('.choose').click()
        page.get_by_role('button',name='갈축',exact=True).click()
        page.keyboard.down('a')
        page.keyboard.down('s')
        assert page.locator('.individual .down').count()==2
        page.keyboard.up('a')
        page.keyboard.up('s')
        page.locator('[aria-label=KeyA]').tap()
        page.go_back()
        page.wait_for_selector('.product')
    browser.close()
    assert not errors,errors
