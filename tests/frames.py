from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport=dict(width=1400,height=900))
 page.on('pageerror',lambda e:print('ERROR',e))
 page.goto('http://localhost:3000/#/keyboard/5')
 page.wait_for_selector('.keyboard')
 page.click('[aria-label=KeyA]')
 page.wait_for_timeout(550)
 for opt in ['idle','normal','stress']:
  print(opt,page.evaluate("""async(opt)=>{
 let frames=[],latency=[],cost=[],start=performance.now(),last=start, n=0
 const f=()=>new Promise(r=>requestAnimationFrame(r))
 for(let i=0;i<100;i++){
 let stamp=performance.now()
 if(opt=='stress'||opt=='normal'&&i%3==0)for(let k of ['KeyA','KeyS','KeyD'])window.dispatchEvent(new KeyboardEvent(i%2?'keyup':'keydown',{code:k}))
 cost.push(performance.now()-stamp)
 await f();let end=performance.now();frames.push(end-last);latency.push(end-stamp);last=end
 }
 let p95=a=>a.sort((a,b)=>a-b)[94]
 return {fps:100000/(last-start),frame95:p95(frames),handler95:p95(cost),raf95:p95(latency),gpu:!!document.querySelector('[data-engine]')}
}""",opt))
