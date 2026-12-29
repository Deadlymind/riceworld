export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Priority flood from the sea inward. Raise trapped hollows to just above
// their spill point and retain a strictly descending route for every cell.
function drainage(z,w,h) {
  const parent = new Int32Array(z.length).fill(-1)
  const heap = [], steps = [1,-1,w,-w,w+1,w-1,1-w,-1-w]
  // Ocean is the four-connected region touching the border. Reclaim
  // enclosed basins before filling them to their drainage elevation.
  const ocean = new Uint8Array(z.length)
  const queue = new Int32Array(z.length)
  let size=1
  ocean[0]=1
  for (let k=0;k<size;k++) {
    const i=queue[k]
    for (const d of [1,-1,w,-w]) {
      const j=i+d
      if (!ocean[j] && z[j]<=0 && Math.abs(j%w-i%w)<=1) {
        ocean[j]=1
        queue[size++]=j
      }
    }
  }
  for (let i=0;i<z.length;i++) if (!ocean[i] && z[i]<=0) z[i]=.05
  function push(i) {
    let k=heap.length
    while (k>0 && z[i]<z[heap[(k-1)>>1]]) {
      heap[k]=heap[(k-1)>>1]
      k=(k-1)>>1
    }
    heap[k]=i
  }
  function pop() {
    const top=heap[0], tail=heap.pop()
    if (heap.length) {
      let k=0
      while (k*2+1<heap.length) {
        let j=k*2+1
        if (j+1<heap.length && z[heap[j+1]]<z[heap[j]]) ++j
        if (z[tail]<=z[heap[j]]) break
        heap[k]=heap[j]
        k=j
      }
      heap[k]=tail
    }
    return top
  }
  for (let y=1; y<h-1; ++y) for (let i=y*w+1; i<(y+1)*w-1; ++i) {
    if (z[i]<=0) continue
    for (const d of steps) {
      if (z[i+d]<=0) {
        parent[i]=i+d
        push(i)
        break
      }
    }
  }
  while (heap.length) {
    const i=pop()
    for (const d of steps) {
      const j=i+d
      if (z[j]>0 && parent[j]===-1) {
        parent[j]=i
        z[j]=Math.max(z[i]+.0001,z[j])
        push(j)
      }
    }
  }
  return parent
}

function noise(rng) {
  const values = Float32Array.from({length:65536},()=>rng()-.5)
  const mix = (a,b,x) => a+(b-a)*x*x*(3-2*x)
  return (x,y) => {
    const a=Math.floor(x), b=Math.floor(y), i=(b*256+a)&65535
    return mix(mix(values[i],values[(i+1)&65535],x-a),
      mix(values[(i+256)&65535],values[(i+257)&65535],x-a),y-b)
  }
}

export function terrain(points,width,height) {
  const s=420/Math.max(width,height), w=Math.max(216, Math.round(width*s)), h=Math.max(216, Math.round(height*s))
  const z = new Float64Array(w*h), scale=s*.9
  const offsetX=(w-width*scale)*.5, offsetY=(h-height*scale)*.5
  const radius= Math.min(w,h)*.042
  let seed=131
  for (const {x,y,weight} of points) {
    const cx=x*scale+offsetX, cy=y*scale+offsetY
    seed=(Math.imul(seed,31)+Math.round(x*16)+Math.round(y*16)*131)>>>0
    const reach=radius*3.5
    for (let b=Math.max(1,Math.floor(cy-reach)); b<Math.min(h-1,cy+reach); ++b) {
      for (let a=Math.max(1,Math.floor(cx-reach)); a<Math.min(w-1,cx+reach); ++a) {
        const d=((a-cx)**2+(b-cy)**2)/(radius**2)
        z[b*w+a]+=weight*(.68*Math.exp(-.42*d)+.32*Math.exp(-2*d))
      }
    }
  }
  const rng=random(seed), n=noise(rng)
  for (let y=0; y<h; ++y) for (let x=0; x<w; ++x) {
    const i=y*w+x, edge=Math.min(x,y,w-1-x,h-1-y)
    const rough=n(x/14,y/14)*.64+n(x/6,y/6)*.39+n(x/2.3,y/2.3)*.19+n(x,y)*.1
    z[i]=Math.log1p(z[i])*Math.min(1,edge/10)*(1+rough)-.405
  }
  const parent=drainage(z,w,h)
  const options=[]
  for (let i=0;i<z.length;++i) if (z[i]>.94 && z[i]>=z[i+1] && z[i]>=z[i-1] && z[i]>=z[i-w] && z[i]>=z[i+w]) options.push(i)
  options.sort((a,b)=>z[b]-z[a])
  const rivers=[]
  for (const source of options) {
    if (rivers.some(path => path.some(i=> Math.hypot(i%w-source%w, Math.floor(i/w)-Math.floor(source/w))<36))) continue
    const path=[source]
    let i=source
    while (z[i]>0) {
      i=parent[i]
      if (i<0 || path.length>=z.length) throw Error('Disconnected watershed')
      path.push(i)
    }
    if (path.length>=10) rivers.push(path)
    if (rivers.length===7) break
  }
  return {w,h,z,rivers,seed,scale,offsetX,offsetY}
}
