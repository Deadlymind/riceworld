import {random} from '../terrain.js'
import {copy,labelDirection} from '../i18n.js'
import {engraving} from '../engraving.js'
import {smooth,terrace} from './terraces.js'

const palettes={
  atlas: {
    sea:'#a6e3e2',water:'#54b6bf',deep:'#207f9a',foam:'#f6ffff',ink:'#122f32',
    levels:['#ffe5a5','#d1db7e','#a7ce6d','#75bc66','#44a56a','#2d865f','#286951'],
    rock:'#aca891',shade:'#676d61',fir:'#11543f',leaf:'#29754e',sun:'#5b9e46',roof:'#df5031'
  },
  parchment: {
    sea:'#f0dbaf',water:'#d0aa77',deep:'#8b6846',foam:'#fff9d7',ink:'#3a271c',
    levels:['#f4c276','#daa253','#cc8547','#bc6d40','#a75934','#8d4727','#794327'],
    rock:'#b47b50',shade:'#744836',fir:'#604228',leaf:'#93763d',sun:'#bb9644',roof:'#8e2a18'
  },
  chart: {
    sea:'#d5e8ef',water:'#84b8d4',deep:'#1b68a9',foam:'#ffffff',ink:'#103059',
    levels:['#fff5d8','#f7e2a0','#e1d587','#b6ca9a','#84bba1','#599fa6','#307d99'],
    rock:'#96afb6',shade:'#476981',fir:'#1c5971',leaf:'#488e8f',sun:'#78b5aa',roof:'#c43230'
  },
  winter: {
    sea:'#6795bc',water:'#83b5d7',deep:'#275f8c',foam:'#fbfcff',ink:'#112b4a',
    levels:['#cff1fc','#f7ffff','#e4f5fe','#c5e0f0','#a9cce2','#8ebac9','#73a6c7'],
    rock:'#9ebbd4',shade:'#597a94',fir:'#204565',leaf:'#6395ab',sun:'#fcfeff',roof:'#aa263b'
  }
}
const levels=[0,.12,.32,.59,.93,1.34,1.76]
const f=n=>Math.round(n*100)/100
export function draw(canvas,world,style='atlas',svg=null) {
  const {w,h,seed,rivers,towns,title}=world
  if(!svg)world.compact=matchMedia('screen and (max-width:700px)').matches
  const compact=world.compact
  const height=compact?h:Math.round(h*.625)
  const project=y=>13+y*(height-19)/h
  const {sea,water,deep,foam,ink,levels:colours,rock,shade,fir,leaf,sun,roof}=palettes[style]
  const z=smooth(world)
  const rng=random(seed)
  const base=canvas.getContext('2d')
  canvas.width=w*6
  canvas.height=height*6
  base.setTransform(6,0,0,6,0,0)
  const c=svg?engraving(svg,base,w,height,'Arial, sans-serif'):base
  c.fillStyle=sea
  c.fillRect(0,0,w,height)
  c.lineJoin=c.lineCap='round'
  if(svg) svg.setAttribute('fill-rule','evenodd')
  function path(d,fill,stroke,width=.33) {
    if(!d)return
    if(svg) return c.path(d,fill,stroke,width)
    const p=new Path2D(d)
    if(fill){c.fillStyle=fill;c.fill(p,'evenodd')}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  function place(x,y,scale,draw) {
    c.save()
    c.translate(f(x),f(y))
    c.scale(f(scale),f(scale))
    draw()
    c.restore()
  }
  function label(text,x,y,size,max,colour=ink,halo=foam) {
    c.font='bold '+size+'px Arial, sans-serif'
    c.direction=labelDirection(text)
    c.textAlign='center'
    if(halo) {
      c.lineWidth=size*.31
      c.strokeStyle=halo
      c.strokeText(text,x,y,max)
    }
    c.fillStyle=colour
    c.fillText(text,x,y,max)
    return Math.min(max,c.measureText(text).width)
  }

  // Ripple bands, tiny sun reflections, and shallow water round the shore.
  let glints='',dots=''
  for(let n=0;n<w*height/45;n++) {
    const x=f(rng()*w),y=f(rng()*height)
    if (n%4) glints+='M'+x+' '+y+'h'+f(.25+rng()**3*6)
    else dots+='M'+x+' '+y+'h'+f(.5+rng()*2)
  }
  path(glints,null,foam+'97',.42)
  path(dots,null,deep+'55',.32)
  if(style==='chart'){
    c.lineWidth=.14
    c.strokeStyle=deep+'6b'
    c.beginPath()
    for(let x=14;x<w;x+=26){c.moveTo(x,0);c.lineTo(x,height)}
    for(let y=14;y<height;y+=20){c.moveTo(0,y);c.lineTo(w,y)}
    c.stroke()
  }
  const coast=terrace(world,z,0,project)
  for(const [line,colour] of [[14,foam+'85'],[13,water+'68'],[8,foam+'b3'],[7,water],[3,foam]]){
    path(coast,null,colour,line)
  }
  place(1.3,1.35,1,()=>path(coast,ink+'50'))
  // The successive paper edges show each step of elevation.
  const step=.98, lift=v=>Math.max(0,levels.filter(t=>v>t).length-1)*step
  for(let n=0;n<levels.length;n++){
    const d=n===0?coast:terrace(world,z,levels[n],project)
    if(!d) continue
    const y=-n*step
    place(.5,y+1.4,1,()=>path(d,ink+'4b'))
    place(0,y+.9,1,()=>{path(d,colours[n]);path(d,ink+'53')})
    place(0,y,1,()=>path(d,colours[n],'#ffffee95',.28))
  }
  function elevation(index) {
    return project(Math.floor(index/w))-lift(z[index])
  }
  // Thin rivers keep every sampled turn and cross each raised edge.
  for(const river of rivers) {
    const d=river.map((i,n)=>(n?'L':'M')+i%w+' '+f(elevation(i))).join('')
    path(d,null,foam,1.25)
    path(d,null,deep,.78)
  }

  const tree=()=>{
    path('M-1.1 0q0-1 4-.6L6 .4Q-.5 2-1.1 0',ink+'48')
    path('M-.28 0V-1.8H.3V0Z','#64472f')
    path('M0-6.8-1.55-3.6h.8L-2.1-1.3Q-.2-.2 2-1.2L.9-3.6h.7Z',fir)
    path('M0-6.8-1.55-3.6h.8L-2.1-1.3 0-1Z',leaf)
    path('M0-6.8-1.55-3.6l.86.22L0-4Z',sun)
  }
  const grove=()=>{
    path('M-1 .2q1-1 4-.7L6 .3Q1 2-1 .2',ink+'3b')
    path('M-.32 0V-2.8H.32V0Z','#564923')
    path('M-2.2-3Q-2.9-4.8-1.3-5.3-.8-7.4.9-6.2Q3-5.8 2.1-3.2Q1.6-1-1-1.4Z',leaf)
    path('M-2.2-3Q-2.9-4.8-1.3-5.3-.8-7.4.9-6.2L.6-4.2Q.7-2.5-2-2.9Z',sun)
  }
  const mountain=()=>{
    path('M-9 0Q-3-3 9-2l10 2-9 2z',ink+'2b')
    path('M-12 0-6-7-5-7 0-16 6-7 12 1 4-.22 1 1Z',rock)
    path('M0-16 6-7 12 1 6-.5 3-5 4 0-1 1 1-5-1-6Z',shade)
    path('M-12 0-6-7-5-7 0-16-3-7-5-6-6-3Z','#222d332b')
    path('M-5-7 0-16 6-7 2-9 .7-7.2-.5-10-1.8-8-2.6-9Z','#fffdf5')
    path('M0-16 6-7 2-9 .7-7.2-.5-10Z','#d9eced')
    path('M-4.8-6-8-2M-3-5-5-2M-1-7-2.5-4M4-7 7-3',null,'#fff9ef96',.32)
  }
  const buildings=()=>{
    path('M-8 0Q-7-2 5-2L12 .4Q4 3-8 0',ink+'5f')
    for(const [x,y,k] of [[-4,-2,.9],[.7,-3,1.2],[4,-.6,.96],[-1,.7,1]]) place(x,y,k,()=>{
      path('M-2.4-3v3l2 .45V-3Z','#c98459')
      path('M-.4.45V-3l1.5-2L3-3v3Z','#fff5cf')
      path('M-3-3 .1-5.4 1.6-5.2-.5-2.4Z',roof)
      path('M-.6-2.4 1.6-5.2 3.5-3',null,'#953928',.48)
      path('M.85.1v-1.65h.85V0ZM-.1-2.5h.55v.65h-.55Zm2 0h.55v.65H2Z',ink)
    })
  }

  const pieces=[],occupied=new Uint8Array(w*h)
  const nearTown=(x,y)=>towns.some(t=>Math.abs(t.x-x)<8&&Math.abs(t.y-y)<12)
  const highest=[]
  for(let i=w;i<z.length-w;i++) {
    if(z[i]>1.37 && z[i]>=z[i-1]&&z[i]>=z[i+1]&&z[i]>=z[i+w]&&z[i]>=z[i-w]) highest.push(i)
  }
  const peaks=[]
  for(const i of highest.sort((a,b)=>z[b]-z[a])) {
    const x=i%w, y=elevation(i)
    if (nearTown(x,Math.floor(i/w)) || x<9 || x>w-9 || y<20) continue
    if(peaks.some(p=>Math.abs(p.x-x)<11 && Math.abs(p.y-y)<8))continue
    const size=Math.min(y/18,.7+Math.min(1.35,(z[i]-1.37)*.7)+rng()*.34)
    const p={x,y,size,draw:mountain}
    peaks.push(p)
    pieces.push(p)
  }
  for(let n=0;n<w*h*.09;n++){
    const i=Math.floor(rng()*z.length)
    if(z[i]<.32 || occupied[i] || rng()>.46 || z[i]>1.95)continue
    const x=i%w,y=elevation(i)
    if(nearTown(x,Math.floor(i/w)) || peaks.some(p=>Math.abs(p.x-x)<p.size*6 && Math.abs(p.y-y)<4)) continue
    const size=.44+rng()*.62
    pieces.push({x,y,size,draw:z[i]<.62 && i%2===1?grove:tree})
    for(let j=-3;j<=3;j++) occupied.fill(1,i+j*w-2,i+j*w+3)
  }
  for(const town of towns) {
    const y=elevation(town.y*w+town.x)
    pieces.push({x:town.x,y,size:1.1,draw:buildings})
  }
  for(const p of pieces.sort((a,b)=>a.y-b.y))place(p.x,p.y,p.size,()=>{
    if(p.draw===mountain)c.scale(f(.75+(p.x%13)*.035),1)
    if(p.draw===buildings && p.x%2)c.scale(-1,1)
    p.draw()
  })

  function boat(){
    path('M-10 2Q-4 4 7 1M-5 3Q0 5 6 3',null,foam,.7)
    path('M-6 0Q-2 .9 6 0L4 2Q1 3-4 2Z',ink)
    path('M0-10V0',null,ink,.32)
    path('M-.5-9Q-4-5-6-1L-.5-.4Z','#ffffff')
    path('M.5-8Q4-4 4.5-1L.5-.6Z','#fff3c2')
    path('M0-10H-3L0-8Z',roof)
  }
  const boats=[]
  for(const [a,b] of [[.09,.65],[.89,.72],[.67,.24]]) {
    for(let i=0;i<90;i++){
      const x=Math.floor((a+(rng()-.5)*.12)*w),y=Math.floor((b+(rng()-.5)*.28)*h)
      if(x<14||x>w-14||project(y)<32||project(y)>height-8)continue
      let clear=true
      for(let j=-20;j<12;j+=3) for(let k=-11;k<=11;k+=3) if(z[(y+j)*w+x+k]>-.3) clear=false
      if(!clear||boats.some(p=>Math.hypot(p.x-x,p.y-y)<45))continue
      place(x,project(y),.72+rng()*.32,boat)
      boats.push({x,y})
      break
    }
  }
  const placed=[]
  for(const t of towns) {
    const y=elevation(t.y*w+t.x)
    const max=Math.min(70,w*.235)
    const fontSize=compact?9:7
    c.font='bold '+fontSize+'px Arial, sans-serif'
    const length=Math.min(max,c.measureText(t.label).width)
    const x=Math.max(length/2+5,Math.min(w-length/2-5,t.x))
    const collide=v=>placed.some(r=>Math.abs(r.x-x)<(length+r.length)/2+2 && Math.abs(r.y-v)<9)
    const dy=compact?11:9
    const line=[y+dy,y-12,y+20,y-22].find(v=>v>20 && v<height-3 && !collide(v))??Math.min(height-3,y+9)
    placed.push({x,y:line,length})
    t.labelX=x
    t.labelY=(line-2)*h/height
    t.labelWidth=label(t.label,x,line,fontSize,max,ink,'#fffefa')
  }
  place(w-15,18,1,()=>{
    path('M0-6-4 5 0 2 4 5Z',roof)
    path('M0-6 0 2 4 5Z',ink)
    label(copy.north,0,-7,5,16,ink,foam)
  })
  const size=Math.min(compact?12:10,w*.033)
  c.font='bold '+size+'px Arial, sans-serif'
  const max=w*.61
  const width=Math.min(max,c.measureText(title).width)
  label(title,width/2+10,15,size,max,ink,foam)
}
