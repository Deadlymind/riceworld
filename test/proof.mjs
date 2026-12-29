import assert from 'node:assert/strict'
import {detect} from '../src/grains.js'
import {random, terrain} from '../src/terrain.js'

const w=720, h=480

// Two passes of a fractional box filter: sigma is the desired optical blur.
function blur(a,sigma) {
  const r=Math.sqrt(1.5*sigma*sigma+.25)-.5
  const width=Math.floor(r), f=r-width, count=2*r+1
  const b=new Float32Array(a.length)
  for (let pass=0;pass<2;pass++) {
    for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
      let sum=0, i=y*w+x
      for (let j=-width;j<=width;j++) sum+=a[i+j]||0
      b[i]=(sum+((a[i-width-1]||0)+(a[i+width+1]||0))*f)/count
    }
    for (let i=0;i<a.length;i++) {
      let sum=0
      for (let j=-width;j<=width;j++) sum+=b[i+j*w]||0
      a[i]=(sum+((b[i-(width+1)*w]||0)+(b[i+(width+1)*w]||0))*f)/count
    }
  }
}

function photograph(index, count) {
  const rng=random(9227+index*129)
  const base=24+24*rng(), slope=(index%2?1:-1)*(.32+rng()*.38)
  const lx=rng()*w, ly=rng()*h
  const a=new Float32Array(w*h), light=new Float32Array(w*h)
  const roll= rng()*6.28, thread=rng()*1.5+2, fleck=rng()*10+9
  for (let y=0,i=0;y<h;++y) for (let x=0;x<w;++x,++i) {
    const warp=Math.sin(thread*x+.22*Math.sin(y*.07))*7, weft=Math.cos(y*thread*1.13)*6
    const fold=Math.cos(x*.034+y*.014+roll)*.09
    light[i]=Math.max(.51, Math.min(1.22, 1.04+slope*(x/w-.5)+fold-.33*((x-lx)**2+(y-ly)**2)/w**2))
    a[i]=(base+warp+weft+(rng()-.5)*fleck)*light[i]
  }

  // Overlapping elliptical grains with uneven lengths, orientation, relief,
  // cast shadows and surface variation. Ground truth predates optical blur.
  const truth=[], covered=new Uint16Array(w*h), near = new Uint16Array(w*h)
  const heaps=Array.from({length:1+index%4},()=>[w*(.2+.6*rng()),h*(.2+.6*rng())])
  const size=.8+.42*rng()
  for (let j=0; j<count; ++j) {
    let x=18+rng()*(w-36),y=18+rng()*(h-36)
    if (j<Math.max(8,count*(.24+.19*index%0.33))) {
      const [cx,cy]=heaps[j%heaps.length], dir=rng()*6.28, dist=rng()**.75*(12+Math.sqrt(count)*1.7)
      x=cx+Math.cos(dir)*dist
      y=cy+Math.sin(dir)*dist
    }
    const theta=rng()*Math.PI, cs=Math.cos(theta), sn=Math.sin(theta)
    const length=size*(7+4*rng()), radius=size*(2.6+1.55*rng()), albedo=182+62*rng()
    const grain={x,y,id:j+1,pixels:[],heap:false}
    for (let py=Math.floor(y-length);py<=y+length;++py) for(let px=Math.floor(x-length);px<=x+length;++px) {
      const dx=px+.5-x,dy=py+.5-y
      const u=(dx*cs+dy*sn)/length, v=(dx*sn-dy*cs)/radius
      if (u*u+v*v>1) continue
      const i=py*w+px
      grain.pixels.push(i)
      const value=(albedo-18*v-14*u*u+(rng()-.5)*15)*light[i]
      grain.values??=[]
      grain.values.push(value)
      a[i+2*w+3]*=.53
      if (near[i]) {
        truth[near[i]-1].heap=true
        grain.heap=true
      }
      covered[i]=grain.id
    }
    truth.push(grain)
    for (const i of grain.pixels) for (let dy=-3;dy<=3;++dy) for(let dx=-3;dx<=3;++dx) {
      if (dy*dy+dx*dx<=9) near[i+dy*w+dx]=grain.id
    }
  }
  for (const g of truth) g.pixels.forEach((i,j)=>{a[i]=g.values[j]})
  blur(a,.38+1.28*(index%10)/9)
  const data=new Uint8ClampedArray(w*h*4)
  for (let i=0;i<a.length;++i) {
    const v=a[i]+(rng()-.5)*12
    data[i*4]=v*1.04
    data[i*4+1]=v
    data[i*4+2]=v*.91
    data[i*4+3]=255
  }
  return {image:{width:w,height:h,data},truth,covered,near}
}

let total=0, apart=0, hits=0, extra=0, overlap=0, union=0, riverCount=0, steps=0, wet=0, minHeap=1
for(let f=0;f<50;++f) {
  const count=20+Math.round(f*380/49)
  const {image,truth,covered,near}=photograph(f,count)
  const {points,mask}=detect(image)
  total+=count

  // Account for every positive. Ignore point count only inside the merged
  // footprint (with a three-pixel blur tolerance). Score its mask separately.
  const singles=truth.filter(g=>!g.heap)
  apart+=singles.length
  const unused=new Set(points)
  for (const {x,y} of singles) {
    let best, distance=3.5
    for(const p of unused) {
      const d=Math.hypot(x-p.x,y-p.y)
      if (d<distance) {best=p; distance=d}
    }
    if (best) {unused.delete(best); hits++}
  }
  for(const p of unused) {
    if (!truth[near[Math.floor(p.y)*w+Math.floor(p.x)]-1]?.heap) extra++
  }
  let common=0, either=0
  for(let i=0;i<covered.length;++i) {
    if (!truth[(covered[i] || near[i])-1]?.heap) continue
    if (mask[i] && covered[i]) common++
    if (mask[i] || covered[i]) either++
  }
  if (either) minHeap=Math.min(minHeap,common/either)
  overlap+=common
  union+=either

  const {rivers,z,w:cols}=terrain(points,w,h)
  const reachesCoast=new Set([0])
  for(const i of reachesCoast) {
    for(const j of [i-cols,i+cols,i+1,i-1]) {
      if (z[j]<=0 && Math.abs(j%cols-i%cols)<=1) reachesCoast.add(j)
    }
  }
  if (rivers.length) ++wet
  for (const path of rivers) {
    ++riverCount
    assert.ok(path.length>1 && z[path[0]]>.94 && z[path.at(-1)]<=0,'from mountain to sea')
    assert.ok(reachesCoast.has(path.at(-1)),'the sea must reach the edge')
    for (let i=1; i<path.length;++i) {
      const a=path[i-1], b=path[i]
      assert.ok(z[a]>0 && z[b]<z[a],'strictly downhill')
      assert.ok(Math.abs(a%cols-b%cols)<=1 && Math.abs(Math.floor(a/cols)-Math.floor(b/cols))<=1,'adjacent')
      ++steps
    }
  }
}
console.log({photos:50,total,apart,hits,extra,recall:hits/apart,falsePer100:extra/apart*100,
  heapIoU:overlap/union,worstHeapIoU:minHeap,riverCount,wet,steps})
assert.ok(total===10500 && apart>4000 && union>10000)
assert.ok(hits/apart>=.95 && extra/apart<=.03)
assert.ok(overlap/union>=.8 && minHeap>.6)
assert.ok(riverCount>=50 && wet>=40,'must produce rivers, not just avoid failing')

