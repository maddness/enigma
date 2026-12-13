import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {emblem} from '../src/icons.mjs'
import sharp from 'sharp'
const read=f=>readFile(f,'utf8')
const fonts=[],licenses=[]
for(const [id,family,styles] of [['onest','Onest',['normal']],['cormorant-garamond','Cormorant',['normal','italic']]]){
 const where='../node_modules/@fontsource-variable/'+id+'/'
 licenses.push(await read(where+'LICENSE'))
 for(const style of styles) for(const [subset,ur] of [['latin','U+0000-00FF,U+0160-017F,U+2000-206F,U+20AC,U+2190-21FF,U+2212,U+FEFF'],['cyrillic','U+0301,U+0400-045F,U+0490-0491,U+2116']]){
   const src=await readFile(where+'files/'+id+'-'+subset+'-wght-'+style+'.woff2')
   fonts.push('@font-face{font-family:'+family+';font-weight:300 '+(family==='Onest'?900:700)+';font-style:'+style+';font-display:swap;unicode-range:'+ur+';src:url(data:font/woff2;base64,'+src.toString('base64')+') format("woff2")}')
 }
}
const data=[
 ['case','Шпон корпуса','Полосы древесины идут вдоль планок. Для боковых деталей я развернула текстуру на четверть оборота.','Dark Wood','dark_wood'],
 ['desk','Поверхность стола','Пятна и потёртости уже были на снимке старой столешницы. Я сделала её темнее, чтобы выделить машину.','Wood Table Worn','wood_table_worn'],
 ['desk-n','Рельеф стола','Синяя карта нормалей подсказывает, как наклонены крошечные участки дерева. Так свет проявляет царапины.','Wood Table Worn','wood_table_worn'],
 ['patina','Потёртый металл','Светлые участки карты шероховатости рассеивают блик, тёмные делают его резче. Эту же карту я использовала для мелкого рельефа.','Metal Plate 02','metal_plate_02']
]
const materials=data.map(([src,title,desc,credit,url])=>'<article class="sample"><button class="zoom" type="button" aria-label="Увеличить текстуру «'+title+'»"><figure><img loading="lazy" src="@@'+src+'@@" alt="'+title+'"><span class="mag"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15.5 15.5 21 21M7 10h6m-3-3v6"/></svg></span></figure></button><h3>'+title+'</h3><p>'+desc+'</p><a class="out" target="_blank" rel="noopener noreferrer" href="https://polyhaven.com/a/'+url+'">'+credit+' <svg><use href="#ext"/></svg></a></article>').join('')
const path=JSON.parse(await read('spark.json')).flat().map(([x,y],i)=>(i?'L':'M')+x+' '+y).join('')
const grain=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='174' height='174'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='.075'/%3E%3C/svg%3E")`
const css=':root{--grain:'+grain+'}'+await read('style.css')+'\n'+await read('small.css')
const js='\n'+await read('actions.js')
let html=(await read('layout.html')).replace('/*FONTS*/',()=>fonts.join('\n')).replace('/*CSS*/',()=>css).replace('/*JS*/',()=>js)
.replace('@@materials@@',materials).replaceAll('@@emblem@@',emblem()).replace('@@path@@',path)
.replace('<script>\n','<dialog aria-labelledby="bigTitle"><div class="top"><h3 id="bigTitle"></h3><button type="button" aria-label="Закрыть">×</button></div><img id="bigImage" alt=""></dialog>\n<script>\n')
.replace('</body>', '<!--\n'+licenses.join('\n').replaceAll('--','—')+'\n-->\n</body>')
for(const id of new Set(Array.from(html.matchAll(/@@([\w-]+)@@/g),m=>m[1]))){
 const original='../textures/'
 const src=id==='film'?await readFile(original+'imitation-game-ru.webp'):data.some(row=>row[0]===id)?await sharp(original+id+'.webp').resize(640).webp({quality:85}).toBuffer():await readFile('art/'+id+'.webp')
 html=html.replaceAll('@@'+id+'@@','data:image/webp;base64,'+src.toString('base64'))
}
if(html.includes('@@')||!html.includes('<dialog'))throw Error('Missing template elements')
await mkdir('../dist',{recursive:true})
await writeFile('../dist/index.html',html)
console.log(Buffer.byteLength(html)+' bytes')

