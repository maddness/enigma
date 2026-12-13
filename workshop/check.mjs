import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
await mkdir('qa',{recursive:true})
const br=await chromium.launch({executablePath:process.argv[2],args:['--disable-dev-shm-usage']})
const p=await br.newPage({reducedMotion:'reduce'})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,125))})
p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(new URL(req.url()).origin)})
const url=pathToFileURL('../dist/index.html').href
await p.goto(url)
await p.evaluate(async()=>{for(const i of document.images)if(i.src)i.loading='eager';await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.src).map(i=>i.decode()))})
for (let [w,h] of [[1440,900],[390,844],[1280,800],[1024,768],[768,1024],[667,375],[844,390],[375,667],[430,932],[320,640],[1600,900],[1920,1080]]){
 await p.setViewportSize({width:w,height:h})
 const r=await p.evaluate(()=>{
 const a=s=>document.querySelector(s).getBoundingClientRect()
 const outside=[...document.querySelectorAll('h1,h2,.cap,.samples,.partsList,.rangeRow,.route,.end,.out,.brand,footer p,footer a')].filter(e=>e.getBoundingClientRect().right>innerWidth+2||e.getBoundingClientRect().left< -2).map(e=>e.innerText.slice(0,30))
 return [document.body.scrollWidth-innerWidth,document.body.scrollHeight,outside,a('h1').width]
 })
 console.log(w,JSON.stringify(r))
 if(r[0]||r[2].length)errors.push([w,r])
 if(w===1440||w===390||w===768||w===1024||w===667){
  const shot=await p.screenshot({fullPage:true})
  const thumb=await sharp(shot).resize(w===390?316:670).png().toFile('qa/page'+w+'.png')
  await p.screenshot({path:'qa/top'+w+'.png'})
 }
}
await p.setViewportSize({width:1280,height:800})
await p.click('#join')
assert.equal(await p.inputValue('#separate'),'0')
await p.locator('.construction').screenshot({path:'qa/closed.png'})
await p.click('#split')
assert.equal(await p.inputValue('#separate'),'100')
await p.locator('.construction').screenshot({path:'qa/open.png'})
await p.locator('#compare').focus()
await p.keyboard.press('End')
assert.equal(await p.inputValue('#compare'),'100')
await p.keyboard.press('Home')
assert.equal(await p.inputValue('#compare'),'0')
for(let i=0;i<4;i++){await p.locator('.zoom').nth(i).click();await p.waitForFunction(()=>document.querySelector('#bigImage').naturalWidth>0);await p.keyboard.press('Escape')}
await p.click('#run')
await p.waitForFunction(()=>document.querySelector('#run i').textContent==='Ю')
console.log('errors',errors)
await br.close()
if(errors.length)process.exitCode=1
