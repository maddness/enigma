import * as T from 'three'
import {makeMachine} from '../src/machine.mjs'
import {makeDesk,loadMaps} from '../src/desk.mjs'
import {makeRotors,makeSignal} from '../src/rotors.mjs'
import {trace,cords} from '../src/cipher.mjs'
import {studio,V,group,mat,disc,ring,cylinder,steel,gold,brass,ebony,glyph} from '../src/shapes.mjs'
import {makeLighting} from '../src/lighting.mjs'
async function main(){
await loadMaps()
const scene=new T.Scene(), r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
const sun=studio(scene,r), m=makeMachine(scene), d=makeDesk(scene), w=makeRotors(scene), wire=makeSignal(scene,m,w.data), light=makeLighting(r)
const cam=new T.PerspectiveCamera(29,1,.61,159)
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:36})
sun.shadow.normalBias=.021;sun.shadow.bias=-.00015
const normal=new Map(),clay=new T.MeshStandardMaterial({color:0xb8b3a5,metalness:.015,roughness:.72})
scene.traverse(o=>{if(o.isMesh&&!o.material.transparent)normal.set(o,o.material);if(o.isMesh&&o.material.isMeshStandardMaterial){
o.castShadow=!o.userData.floor&&!o.userData.filmPrint;o.receiveShadow=true}})
const frame=trace('П','ААА',cords)[0]
const exposure=({dim=false})=>{sun.intensity=dim?.74:1.75;scene.environmentIntensity=dim?.13:.315}
window.shot=(opt)=>{
const {width,height,depth=0,mode='color',target=[0,2.52,0],yaw=-.33,phi=.72,size=11,progress=1,shift=0}=opt
const s={frame,amount:progress,lit:progress,pulse:.63,signal:progress,hover:null,rotations:frame.pos,opening:1,depth,time:0,delivery:0,reduce:true,playing:true,plugged:true}
m.update(s);d.update(s);w.update(s);wire.update(s)
r.setSize(width,height,false)
cam.aspect=width/height;cam.zoom=15.6/size;cam.userData.size=size
const aim=V(...target)
cam.position.copy(aim).addScaledVector(V(Math.cos(phi)*Math.sin(yaw),Math.sin(phi),Math.cos(phi)*Math.cos(yaw)),15.6/(2*Math.tan(29*Math.PI/360)))
cam.lookAt(aim);cam.setViewOffset(width,height,-shift*width,0,width,height);cam.updateMatrixWorld()
for(const [o,original] of normal)o.material=mode==='clay'?clay:original
d.poster.prop.visible=true;d.poster.prop.position.set(-6.19,.008,-4.035);d.poster.prop.rotation.y=-.088
scene.background=new T.Color(0x0b0908)
exposure({dim:mode==='clay'})
d.light.intensity=mode==='clay'?0:98
d.desk.traverse(o=>{if(o.isSprite)o.visible=mode!=='clay'})
light.uniforms.isolate.value=depth>=2?1:0
light.draw(scene,cam)
if(depth===2) window.spark=wire.tracks.map(tr=>Array.from({length:45},(_,j)=>{const a=tr.point(j/44).clone().project(cam);return [Math.round((a.x+1)*width/2),Math.round((1-a.y)*height/2)]}))
return r.domElement.toDataURL('image/webp',.94)
}
const other=new T.Scene()
studio(other,r);other.environmentIntensity=.58
other.add(new T.DirectionalLight(0xffdfb1,1.3))
const k=group(other), parts=[]
const brassCap=group(k);parts.push(brassCap)
ring(brassCap,brass,0,.044,0,.301,.027,'y',104,24)
cylinder(brassCap,gold,0,-.011,0,.324,.099,'y',118,.327)
const enamel=group(k);parts.unshift(enamel)
cylinder(enamel,ebony,0,.042,0,.287,.044,'y',100)
disc(enamel,glyph('П','#191c24','#fff5dc',110),0,.068,0,.268,true,100)
parts.push(cylinder(k,mat(0x12141b,.69),0,-.071,0,.316,.101,'y',110,.291))
parts.push(cylinder(k,steel,0,-.228,0,.108,.188,'y',80))
const kk=new T.OrthographicCamera(-.39,.39,.255,-.255,.02,6)
kk.position.set(-.58,1.32,2.33);kk.lookAt(V())
r.setClearColor(0,0)
window.key=(i)=>{
r.setSize(740,484,false)
k.position.y=-[.048,0,-.071,-.228][i]
parts.forEach((v,j)=>v.visible=j===i)
r.render(other,kk)
return r.domElement.toDataURL('image/webp',.98)
}
document.title='ready'
}
main().catch(e=>console.log(e.message,e.stack))
