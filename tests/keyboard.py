import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=1400, height=900))
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/')
    page.wait_for_selector('.shortcut')
    keys = page.keyboard

    def activate(selector):
        for _ in range(45):
            if page.locator(selector).evaluate('el=>document.activeElement===el'):
                keys.press('Enter')
                return
            keys.press('Tab')
        raise AssertionError(selector)

    keys.press('6')
    page.wait_for_selector('.individual')
    assert ' '.join(page.inner_text('h1').split()) == '독거미_AULA F87 Pro'
    keys.down('a')
    keys.down('s')
    assert page.locator('.individual .down').count() == 2
    keys.up('a')
    keys.up('s')
    assert page.locator('.individual .down').count() == 0
    activate('.toggle')
    keys.type('hello world')
    assert page.input_value('.entry') == 'hello world'
    activate('.modes button:last-child')
    keys.press('a')
    activate('[aria-label="검은 고양이"]')
    page.wait_for_selector('.guide button')
    keys.press('a')
    assert page.locator('.guide button').count() == 0
    activate('.tools .segment button:last-child')
    keys.press('s')
    keys.press('d')
    assert page.locator('.target.selected').count() == 2
    assert not errors,errors
    print('Keyboard-only flow passed',page.url)
    browser.close()
