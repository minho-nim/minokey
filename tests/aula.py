from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=1400,height=900),has_touch=True)
    page.set_default_timeout(8000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/')
    page.wait_for_selector('.brandName')
    assert page.locator('.product').count()==8
    page.screenshot(path='/tmp/all8.png',full_page=True)
    for n,model,count in [(7,'F75',80),(8,'F99',99)]:
        page.keyboard.press(str(n))
        page.wait_for_selector('.target')
        assert model in page.inner_text('h1')
        assert page.locator('.target[tabindex]').count()==count
        assert page.evaluate("""()=>{
          const keys=[...document.querySelectorAll('.target')].map(el=>el.getBoundingClientRect())
          return keys.every((a,i)=>keys.slice(i+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1))
        }""")
        page.wait_for_timeout(550)
        page.screenshot(path='/tmp/'+model+'.png',full_page=True)
        if n==7:
            page.get_by_label('볼륨 노브').click()
            assert page.input_value('input[type=range]')=='0'
            page.get_by_label('볼륨 노브').click()
        else:
            page.locator('.toggle').click()
            page.keyboard.down('Numpad1')
            if page.locator('.individual').count():
                assert page.locator('.individual .down').count()==1
            page.keyboard.up('Numpad1')
            page.get_by_label('입력 지우기').tap()
            for code in ['Numpad1','NumpadAdd','Numpad3']:
                page.get_by_label(code,exact=True).tap()
            assert page.input_value('.entry')=='1+3'
            page.locator('.modes button').last.click()
            page.keyboard.press('NumpadEnter')
            page.get_by_label('검은 고양이').click()
            page.keyboard.press('NumpadEnter')
            assert page.locator('.guide button').count()==0
        print(model,count)
        page.go_back()
        page.wait_for_selector('.product')
    page.set_viewport_size(dict(width=360,height=740))
    page.screenshot(path='/tmp/8mobile.png',full_page=True)
    page.keyboard.press('8')
    page.wait_for_selector('.overview')
    page.locator('.overview').tap(position=dict(x=310,y=90))
    page.locator('.toggle').tap()
    page.get_by_label('NumpadDecimal',exact=True).tap()
    assert page.input_value('.entry')=='.'
    assert not errors,errors
    browser.close()
