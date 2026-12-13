import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import fs from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const code=await build({entryPoints:['studio.mjs'],bundle:true,format:'iife',loader:{'.webp':'dataurl'},write:false,minify:true})
await fs.writeFile('scene.html','<!doctype html><button id="filmPrint"></button><script>'+code.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')+'</script>')
const browser=await chromium.launch({executablePath:process.argv[2],args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage()
page.on('pageerror',console.error)
page.on('console',m=>{if(!m.text().includes('ReadPixels'))console.log(m.text().slice(0,350))})
await page.goto(pathToFileURL('scene.html').href)
await page.waitForFunction(()=>document.title==='ready')
const jobs={
 hero:{width:1840,height:1336,size:11.92,phi:.735,yaw:-.395,shift:.037},
 live:{width:1680,height:906,size:11.87,yaw:-.425,phi:.764,progress:0},
 clay:{width:1680,height:906,size:11.87,yaw:-.425,phi:.764,progress:0,mode:'clay'},
 poster:{width:956,height:1044,size:5.7,phi:1.05,yaw:-.28,progress:0,target:[-6.19,.08,-4.03]},
 gear:{width:1560,height:840,size:7.08,phi:.35,yaw:.55,depth:2,target:[.85,2.37,0]},
 keys:{width:1060,height:740,size:3.72,target:[0,2.1,.61],yaw:-.45,phi:.678},
 time:{width:960,height:720,size:3.2,target:[7.39,.235,-4.75],yaw:-.37,phi:.825},
 cable:{width:960,height:720,size:3.49,target:[-.08,.965,2.8],yaw:.315,phi:.3,progress:0},
}
for(const [name,opts] of Object.entries(jobs)){
 if(process.argv.length>3&&!process.argv.includes(name))continue
 const data=await page.evaluate(opts=>window.shot(opts),opts)
 const buf=Buffer.from(data.split(',')[1],'base64')
 await fs.writeFile('art/'+name+'.webp',buf)
 if(name==='gear')await fs.writeFile('spark.json',JSON.stringify(await page.evaluate(()=>window.spark)))
 console.log(name,buf.length)
}
for(let i=0;i<4;i++){
 const data=await page.evaluate(i=>window.key(i),i)
 await fs.writeFile('art/k'+i+'.webp',Buffer.from(data.split(',')[1],'base64'))
}
await browser.close()
