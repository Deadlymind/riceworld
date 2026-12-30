// A gentle blur joins tiny pits from individual grains into broad terraces.
// The elevation and river data themselves remain unchanged.
export function smooth({w,h,z}) {
  const a=z.slice(),b=new Float64Array(a.length)
  for (let pass=0;pass<3;pass++) {
    b.set(a)
    for(let i=1;i<a.length-1;i++) b[i]=(a[i-1]+2*a[i]+a[i+1])/4
    for(let i=w;i<a.length-w;i++) a[i]=(b[i-w]+2*b[i]+b[i+w])/4
  }
  return a
}

// Crossings on adjacent squares share an integer edge ID. Join them into
// loops and trace a smooth, closed SVG path for every island and lagoon.
export function terrace({w,h},grid,level,project) {
  const segments=new Map()
  function pair(a,b) {
    if (!segments.has(a[0])) segments.set(a[0],{p:a,next:[]})
    if (!segments.has(b[0])) segments.set(b[0],{p:b,next:[]})
    segments.get(a[0]).next.push(b[0])
    segments.get(b[0]).next.push(a[0])
  }
  for (let y=0;y<h-1;y++) for (let x=0;x<w-1;x++) {
    const i=y*w+x,a=grid[i]-level,b=grid[i+1]-level,c=grid[i+w+1]-level,d=grid[i+w]-level
    if(Math.min(a,b,c,d)>0 || Math.max(a,b,c,d)<=0) continue
    const p=[]
    if((a>0)!==(b>0)) p.push([2*i,x+a/(a-b),y])
    if((b>0)!==(c>0)) p.push([2*i+3,x+1,y+b/(b-c)])
    if((d>0)!==(c>0)) p.push([2*(i+w),x+d/(d-c),y+1])
    if((a>0)!==(d>0)) p.push([2*i+1,x,y+a/(a-d)])
    if(p.length===4 && (a>0)!==(a+b+c+d>0)) p.unshift(p.pop())
    pair(p[0],p[1])
    if(p.length===4) pair(p[2],p[3])
  }
  let d=''
  const xy=(x,y)=>Math.round(x*10)/10+' '+Math.round(y*10)/10
  const mid=(a,b)=>xy((a[0]+b[0])/2,(a[1]+b[1])/2)
  for(const [key] of segments) {
    let next=key,item
    const ring=[]
    while((item=segments.get(next))) {
      const [,x,y]=item.p
      const last=ring.at(-1)
      if(!last || Math.hypot(last[0]-x,last[1]-project(y))>=.85) ring.push([x,project(y)])
      segments.delete(next)
      next=segments.has(item.next[0])?item.next[0]:item.next[1]
    }
    if(ring.length<3) continue
    d+='M'+mid(ring.at(-1),ring[0])
    for(let j=0;j<ring.length;j++) d+='Q'+xy(...ring[j])+' '+mid(ring[j],ring[(j+1)%ring.length])
    d+='Z'
  }
  return d
}
