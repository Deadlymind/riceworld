// Keep work in pixels. The photo is already scaled down before this step.
export function detect({width: w, height: h, data}) {
  const n = w*h, light = new Uint8Array(n), histogram = new Uint32Array(256)
  for (let k=0; k<n; ++k) {
    const i = k*4
    light[k] = (data[i]*3 + data[i+1]*6 + data[i+2])/10
    histogram[light[k]]++
  }
  function quantile(f) {
    let count = 0
    for (let i=0; i<256; ++i) if ((count += histogram[i]) >= f*n) return i
    return 255
  }

  // Estimate the cloth from a wide neighbourhood. Capping bright pixels
  // prevents a dense patch of rice from biasing the surrounding threshold.
  const cloth = quantile(.45), white = quantile(.999), cap = cloth + 24
  const mask = new Uint8Array(n), sum = new Uint32Array((w+1)*(h+1))
  const radius = Math.max(12, Math.round(Math.max(w,h)*.037))
  for (let y=0; y<h; ++y) {
    let row=0
    for (let x=0; x<w; ++x) {
      row += Math.min(light[y*w+x], cap)
      sum[(y+1)*(w+1)+x+1] = row + sum[y*(w+1)+x+1]
    }
  }
  const contrast = Math.min(74, Math.max(32, (white-cloth)*.34))
  for (let y=0; y<h; ++y) {
    const top = Math.max(y-radius,0), bottom = Math.min(y+radius+1,h)
    for (let x=0; x<w; ++x) {
      const left = Math.max(x-radius,0), right = Math.min(x+radius+1,w)
      const a = top*(w+1), b = bottom*(w+1)
      const background = (sum[b+right]-sum[b+left]-sum[a+right]+sum[a+left])/((right-left)*(bottom-top))
      if (light[y*w+x] >= background + contrast) mask[y*w+x] = 1
    }
  }

  const queue = new Int32Array(n), parts = []
  const minArea = Math.max(7, Math.round(Math.max(w,h)**2/60000))
  for (let k=0; k<n; ++k) {
    if (mask[k] !== 1) continue
    let head=0, tail=0, sx=0, sy=0
    function enqueue(i) {
      if (mask[i]===1) {
        mask[i]=2
        queue[tail++]=i
      }
    }
    enqueue(k)
    while (head<tail) {
      const i=queue[head++], x=i%w
      sx+=x
      sy+=Math.floor(i/w)
      if (x) enqueue(i-1)
      if (x<w-1) enqueue(i+1)
      enqueue(i-w)
      enqueue(i+w)
    }
    if (tail<minArea) {
      for (let j=0; j<tail; ++j) mask[queue[j]]=0
    } else {
      parts.push({x:sx/tail+.5, y:sy/tail+.5, area:tail, pixels:queue.slice(0,tail)})
    }
  }
  const typical = Math.min(Math.max(w,h)**2/1700, parts.map(p=>p.area).sort((a,b)=>a-b)[Math.floor(parts.length*.42)] || n/4500)
  const points=[]
  for (const p of parts) {
    if (p.area < typical*.22) {
      for (const i of p.pixels) mask[i]=0
      continue
    }
    if (p.area < typical*1.85) {
      points.push({x:p.x,y:p.y,weight:1})
      continue
    }
    // Merged grains are a mass, not a count. Partition by pixel position
    // so a winding heap does not collapse to one point in empty space.
    const cells = new Map(), step = Math.sqrt(typical*2.8)
    for (const i of p.pixels) {
      const x = i%w+.5, y = Math.floor(i/w)+.5
      const key = Math.floor(y/step)*w+Math.floor(x/step)
      if (!cells.has(key)) cells.set(key,{x:0,y:0,n:0})
      const cell = cells.get(key)
      cell.x+=x
      cell.y+=y
      cell.n++
    }
    for (const {x,y,n} of cells.values()) points.push({x:x/n, y:y/n, weight:n/typical})
  }
  return {points,mask,typical}
}
