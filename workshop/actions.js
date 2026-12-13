const $=s=>document.querySelector(s)
const quiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('print')
const spec=$('.specimen'),range=$('#separate')
function spread(p){
 range.value=Math.round(p*100)
 spec.style.setProperty('--depth',p)
 spec.style.setProperty('--fill',range.value+'%')
 range.setAttribute('aria-valuetext',p===0?'Клавиша собрана':p===1?'Все части раздвинуты':range.value+'%')
}
let job
function move(towards){
 cancelAnimationFrame(job)
 const from=+range.value/100
 if(quiet())return spread(towards)
 const start=performance.now()
 function frame(time){
   const f=Math.max(0,Math.min(1,(time-start)/900))
   spread(from+(towards-from)*f*f*(3-2*f))
   if(f<1)job=requestAnimationFrame(frame)
 }
 job=requestAnimationFrame(frame)
}
range.oninput=()=>{cancelAnimationFrame(job);spread(+range.value/100)}
$('#join').onclick=()=>move(0);$('#split').onclick=()=>move(1);spread(1)
const compare=$('#compare')
function updateWipe(){
 $('.compare').style.setProperty('--x',compare.value+'%')
 $('.before').style.visibility=compare.value<29?'hidden':'visible'
 $('.after').style.visibility=compare.value>68?'hidden':'visible'
 compare.setAttribute('aria-valuetext',compare.value+'% без отделки')
}
compare.oninput=updateWipe; updateWipe()
const modal=$('dialog')
document.querySelectorAll('.zoom').forEach(button=>{
 button.onclick=()=>{
  const photo=button.querySelector('img')
  $('#bigImage').src=photo.src;$('#bigImage').alt=photo.alt
  $('#bigTitle').textContent=button.closest('.sample').querySelector('h3').textContent
  modal.showModal()
 }
})
modal.onclick=e=>{if(e.target===modal||e.target.closest('button'))modal.close()}
const run=$('#run'),spot=$('#spark'),line=$('#wire')
const length=line.getTotalLength()
function travel(t){
 const p=line.getPointAtLength(t*length)
 spot.setAttribute('cx',p.x);spot.setAttribute('cy',p.y)
 spot.style.filter='drop-shadow(0 0 5px white) drop-shadow(0 0 22px '+(t<.53?'#4cdad1':'#ffb838')+')'
}
let flash,done=false
function launch(){
 cancelAnimationFrame(flash)
 const start=performance.now()
 const speed=quiet()?0:5450
 function frame(time){
   const t=speed?Math.min(1,Math.max(0,(time-start)/speed)):1
   travel(t)
   if(t<1) flash=requestAnimationFrame(frame)
   else {run.querySelector('i').textContent='Ю';run.querySelector('span').textContent='Повторить';done=true}
 }
 run.querySelector('span').textContent='С начала'
 run.querySelector('i').textContent='П'
 flash=requestAnimationFrame(frame)
}
run.addEventListener('click',launch)
if('IntersectionObserver' in window&&!quiet()){
 const watcher=new IntersectionObserver(items=>{
  for(const entry of items) if(entry.isIntersecting){
    if(entry.target===spec&&!spec.contains(document.activeElement)&&+range.value===100){spread(0);move(1)}
    if(entry.target===$('.gear')&&!done&&!flash)launch()
    watcher.unobserve(entry.target)
  }
 },{threshold:.52})
 watcher.observe(spec);watcher.observe($('.gear'))
}
window.addEventListener('beforeprint',()=>{cancelAnimationFrame(job);spread(1);compare.value=43;updateWipe()})
