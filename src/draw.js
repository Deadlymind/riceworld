import { random } from './terrain.js'
import {copy,labelDirection} from './i18n.js'

import {palettes} from './palettes.js'
import {engraving,coast} from './engraving.js'

// The terrain grid and the seeded symbol placement are shared by every style.
export function draw(canvas,world,style='atlas',svg=null) {
  const {ink,paper,brass,red,grid,wave,river,forest,tree:needles,light,shadow,trim}=palettes[style]
  const parchment=style==='parchment',chart=style==='chart',winter=style==='winter'
  const {w,h,z,seed,towns,title,rivers}=world
  const rng=random(seed)
  let c=canvas.getContext('2d')
  const W=canvas.width=w*6, H=canvas.height=h*6
  c.setTransform(6,0,0,6,0,0)
  c.lineCap='round'
  c.lineJoin='round'
  function shape(path,fill,line=ink,size=.4) {
    if (svg) return c.path(path,fill,line,size)
    const p=new Path2D(path)
    if (fill) {c.fillStyle=fill;c.fill(p)}
    if (line) {c.strokeStyle=line;c.lineWidth=size;c.stroke(p)}
  }
  function local(x,y,s,paint) {
    c.save()
    c.translate(x,y)
    c.scale(s,s)
    paint()
    c.restore()
  }
  function ring(r,color,width=.35,fill) {
    c.beginPath()
    c.arc(0,0,r,0,7)
    if (fill) {c.fillStyle=fill;c.fill()}
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  }
  function terrainTint(v,shade) {
    if (parchment) {
      if (v<-.09) return Math.abs(v+.126)<.012 || Math.abs(v+.225)<.008 ? [152,109,64]:[203,162,103]
      if (v<0) return [164,128,78]
      if (v<.1) return [252,225,167]
      const t=Math.min(55,v*44)-shade
      return [249-t,227-t,177-t]
    }
    if (chart) {
      if (v<-.09) return Math.abs(v+.126)<.012 || Math.abs(v+.225)<.008?[143,191,212]:[211,239,244]
      if (v<0) return [113,189,212]
      if (v<.16) return [253,245,213]
      const t=Math.min(72,v*46)-shade
      return [226-t,235-t*.62,191-t*.4]
    }
    if (winter) {
      if (v<-.09) {
        const t=(v+.405)*162
        return Math.abs(v+.126)<.012 || Math.abs(v+.225)<.008?[66,135,165]:[19+t,49+t,88+t]
      }
      if (v<0) return [123,199,219]
      if (v<.18) return [240,255,255]
      const t=Math.min(45,v*47)-shade
      return [242-t,254-t*.6,255-t*.18]
    }
    if (v<0) {
      if (v>-.023) return [28,69,69]
      if (v>-.092) return [108,157,148]
      if (Math.abs(v+.126)<.012 || Math.abs(v+.225)<.008) return [96,154,153]
      const t=(v+.405)*108
      return [38+t,98+t,111+t*.65]
    }
    if (v<.025) return [84,71,37]
    if (v<.11) return [250,217,150]
    if (v<.2) return [249,229,170]
    const green=Math.max(0,1-Math.abs(v-.83)*1.3)
    const earth=Math.min(1,Math.max(v-1,0))
    return [232-63*green-30*earth+shade,211-26*green-46*earth+shade,150-33*green-39*earth+shade]
  }
  const pixels=c.createImageData(W,H)
  for(let y=0,k=0;y<H;y++) {
    const row=Math.min(h-2,Math.floor(y/6)), ry=y/6-row
    for (let x=0;x<W;x++,k+=4) {
      const col=Math.min(w-2,Math.floor(x/6)), rx=x/6-col
      const i=row*w+col
      const top=z[i]+(z[i+1]-z[i])*rx, bottom=z[i+w]+(z[i+w+1]-z[i+w])*rx
      const v=top+(bottom-top)*ry
      const shade=Math.max(-31,Math.min(31,(z[i+1]-z[i+w])*47))
      const [r,g,b]=terrainTint(v,shade)
      let grain=(rng()+rng()-1)*(parchment?35:chart?9:22) + Math.sin(x*.041+y*.07)*1.8
      if (parchment) grain-=Math.pow(Math.max(Math.abs(2*x/W-1),Math.abs(2*y/H-1)),8)*46
      pixels.data[k]=r+grain
      pixels.data[k+1]=g+grain
      pixels.data[k+2]=b+grain
      pixels.data[k+3]=255
    }
  }
  c.putImageData(pixels,0,0)
  if (svg) c=engraving(svg,c,w,h)
  coast(c,world,ink)

  // Etched currents and a web of faint navigation lines.
  c.save()
  c.beginPath()
  for (let i=0;i<11;i++) {
    c.moveTo(w-34,34)
    c.lineTo(w-34+680*Math.cos(i*Math.PI/16+1.4),34+680*Math.sin(i*Math.PI/16+1.4))
  }
  for (let x=18;x<w;x+=38) {c.moveTo(x,0);c.lineTo(x,h)}
  for (let y=18;y<h;y+=38) {c.moveTo(0,y);c.lineTo(w,y)}
  c.lineWidth=.16
  c.strokeStyle=grid
  c.stroke()
  if (chart) {
    c.beginPath()
    for (let x=10;x<w-8;x+=5) {
      const tick=x%20?2:4
      c.moveTo(x,6);c.lineTo(x,6+tick)
      c.moveTo(x,h-6);c.lineTo(x,h-6-tick)
    }
    for (let y=10;y<h-8;y+=5) {
      const tick=y%20?2:4
      c.moveTo(6,y);c.lineTo(6+tick,y)
      c.moveTo(w-6,y);c.lineTo(w-6-tick,y)
    }
    c.strokeStyle=ink
    c.lineWidth=.33
    c.stroke()
  }
  for (let i=0;i<w*h/78;i++) {
    const x=rng()*w,y=rng()*h
    if (z[Math.floor(y)*w+Math.floor(x)]>-.33) continue
    local(x,y,.45+rng()*.9,()=>shape(winter?'M-1.2 0H1.2M0-1.2V1.2':'M-1.5 0q1.1 .6 2 -.25q.7 .5 1.65 .05',null,wave,.27))
  }
  c.restore()

  // Rivers follow the downhill samples exactly.
  for (const path of rivers) {
    c.beginPath()
    path.forEach(i=>c.lineTo(i%w,Math.floor(i/w)))
    c.strokeStyle=paper
    c.lineWidth=1.9
    c.stroke()
    c.strokeStyle=river
    c.lineWidth=1.08
    c.stroke()
  }

  function tree() {
    shape('M-2 .1Q-.7 1 2.6 .4',null,'#5d724c',.35)
    shape('M0 0V-2',null,ink,.54)
    shape('M0-7L-1.5-4H-.9L-2.2-2.3H-1.4L-2.6-.6Q0-1 2.4-.5L1.2-2.3H2L.9-4H1.5Z',forest,ink,.43)
    shape('M-.1-6L-1.2-4.3H-.5L-1.7-2.6H-.7L-2-.95L-.3-1.4Z',needles,null)
  }
  function peak() {
    const top='M-10 0L-6-4L-4-8L-2-9L0-14L3-9L4-8L6-4L10 0'
    shape(top+'Q0-2-10 0',light,null)
    shape('M0-14L3-9L4-8L6-4L10 0L3-2L1-5L2-3L-1-5L0-9L-1-10Z',shadow,null)
    shape('M-4-8L-2-9L0-14L3-9L4-8L5-6L1-8L1.5-6L-.6-8L-3-6L-2.3-8L-5-6Z','#fffae0',null)
    shape(top,null,ink,.58)
    shape('M-7.5-.7L-4-4.8M-4-2L-1-6M0-7L2-4M2-6L5-3M4-5L8-1M-.2-4L1.4-2',null,ink,.43)
  }
  const terrainObjects=[], taken=new Uint8Array(w*h)
  for (let attempt=0;attempt<w*h*.22;attempt++) {
    const i=Math.floor(rng()*w*h), v=z[i]
    if (v<.40 || taken[i]) continue
    const x=i%w,y=Math.floor(i/w)
    if (x<10 || y<17 || x>w-10 || y>h-10) continue
    const mountain=v>1.59
    if (!mountain && rng()>(v-.25)*.44) continue
    const size=mountain?.61+Math.min(1.1,(v-1.59)*.43)+rng()*.52:.55+rng()*.45
    const r=Math.ceil(size*(mountain?10:3))
    terrainObjects.push({x,y,size,mountain})
    for (let j=-Math.ceil(r*.67);j<=r*.67;j++) taken.fill(1,Math.max(0,i+j*w-r),Math.max(0,i+j*w+r+1))
  }
  // Mark isolated spring peaks as well as the taller mountain ranges.
  for (const [i] of rivers) {
    const x=i%w,y=Math.floor(i/w)
    if (!terrainObjects.some(m=>m.mountain && Math.hypot(m.x-x,m.y-y)<14))
      terrainObjects.push({x,y,size:.72,mountain:true})
  }
  for (const m of terrainObjects.sort((a,b)=>a.y-b.y)) local(m.x,m.y,m.size,()=>{c.scale(.82+rng()*.31,.83+rng()*.32);if (m.mountain) peak(); else tree()})

  // Tiny square-rigged ship in the largest clear patch of water.
  function vessel() {
    shape('M-10 2L9 2L7 6Q4 8-5 7Z','#734c34',ink,.55)
    shape('M-10 3L8 3L6 5L-8 5Z',brass)
    shape('M-12 0L-7 3M-3 2V-13M4 2V-9',null,ink,.83)
    shape('M-7 -9H1Q-2-5 1.3.8H-8Q-5-4-7-9Z',paper,ink,.5)
    shape('M1-7H7Q6-4 8 1H2Q3-3 1-7Z','#f4d59d')
    shape('M-3-13Q2-15 3-12Q0-13-3-11Z',red)
    shape('M-13 7Q-9 9-6 7Q-3 9 0 7Q3 9 6 7Q9 9 12 7M-7 10H6',null,paper,.55)
    shape('M-4-8Q-2-5-4-1M4-6V0',null,'#ceb385',.4)
  }
  for (const side of [1,-1]) {
    let best=null, min=Infinity
    for(let i=0;i<300;i++) {
      const x=Math.floor((side===1?.54:.08)*w+rng()*w*.36)
      const y=Math.floor((side===1?.51:.21)*h+rng()*h*.33)
      let score=rng()
      for(let u=-14;u<=14;u+=3) for(let v=-16;v<=10;v+=3) {
        if (z[(y+v)*w+x+u]>-.25) score+=1
      }
      if (score<min) {min=score; best={x,y}}
    }
    if (min<1) local(best.x,best.y,side===1?1:.72,vessel)
  }
  // Each town is a red-roofed keep with a label and a visible ink halo.
  for (const town of towns) {
    const {x,y,label}=town
    local(x,y,1,()=>{
      shape('M-5 .8Q0 2 5 1L3-.5H-4Z','#745632',null)
      shape('M-4 0V-5H-1V-7H2V-4H4V0Z',paper,ink,.66)
      shape('M-5-5L-2.5-8L-.2-5ZM-1.8-7L.5-11L3-7ZM.3-4L2.7-6.6L5-4Z',red,ink,.54)
      shape('M-1 0V-1.8Q0-3 1-1.8V0M-3-4V-3M.5-6V-5M3-3V-2',ink,ink,.6)
    })
    c.textAlign='center'
    c.direction=labelDirection(label)
    c.font='bold 8.1px Georgia, serif'
    const max=Math.min(72,w*.225)
    town.labelWidth=Math.min(max,c.measureText(label).width)
    town.labelX=Math.min(w-town.labelWidth/2-8,Math.max(8+town.labelWidth/2,x))
    c.lineWidth=2.15
    c.strokeStyle=paper
    c.strokeText(label,town.labelX,y+9,max)
    c.fillStyle=ink
    c.fillText(label,town.labelX,y+9,max)
  }
  // Wind rose, formed from sixteen hand-coloured points.
  local(w-34,37,.88,()=>{
    ring(20,ink,.7,paper)
    ring(18,brass,.65)
    ring(15,ink,.53)
    for (let j=0;j<32;j++) {
      shape('M0-15L0-18',null,ink,j%4?.25:.65)
      c.rotate(Math.PI/16)
    }
    for (let j=0;j<8;j++) {
      const length=j%2===0?24:16
      shape('M0 0L-3-3L0-'+length+'Z',j===0?red:ink,ink)
      shape('M0 0L3-3L0-'+length+'Z',j===0?'#ee9665':brass,ink)
      c.rotate(Math.PI/4)
    }
    ring(3,ink,.65,brass)
    ring(1.3,ink,.6,paper)
    c.font='bold 7px Georgia, serif'
    c.fillStyle=parchment||chart?ink:paper
    c.textAlign='center'
    c.fillText(copy.north,0,-26)
  })
  local(w*.5,20,Math.min(1,w/355),()=>{
    c.direction=labelDirection(title)
    c.font='bold 13px Georgia, serif'
    c.textAlign='center'
    const span=Math.min(85,c.measureText(title).width*.5+9)
    for (const sign of [1,-1]) {
      c.save()
      c.scale(sign,1)
      c.translate(span,0)
      shape('M-10-6L16-4L10 3L15 11L-12 9V-5Z','#dab06d',ink,.72)
      shape('M-11 9L0 7L-11 3Z','#846035')
      c.restore()
    }
    for (const [d,color] of [[0,ink],[.74,paper],[2,brass],[2.45,paper]]) {
      c.fillStyle=color
      c.fillRect(-span+d,-11+d,span*2-d*2,19-d*2)
    }
    c.fillStyle=ink
    c.fillText(title,0,2.6,span*2-13)
  })
  // Double ruled frame with lozenges in the corners.
  for (const [margin,color,width] of [[0,ink,7],[2.6,brass,3.4],[3,paper,.61],[4.3,ink,.65],[6,trim,.53]]) {
    c.strokeStyle=color
    c.lineWidth=width
    c.strokeRect(margin,margin,w-2*margin,h-2*margin)
  }
  for (const [x,y] of [[5,5],[w-5,5],[w-5,h-5],[5,h-5]]) local(x,y,1,()=>{
    shape('M-4 0L0-4L4 0L0 4Z',paper)
    shape('M-2 0L0-2L2 0L0 2Z',red)
  })
}
