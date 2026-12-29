import {random} from './terrain.js'

// Handfuls on dark woven cloth. This goes through the same detector as a photo.
export function scatter(canvas,seed) {
  const rng=random(seed), c=canvas.getContext('2d')
  const {width:w,height:h}=canvas
  const table=c.createImageData(w,h)
  for (let y=0,i=0;y<h;y++) for (let x=0; x<w;x++,i+=4) {
    const value=20+16*(1-x/w)+Math.cos((x-y)*.021)*2+Math.sin((x+y)*1.24)*2
      +Math.sin(x*2.5)*Math.cos(y*2.3)*7+rng()*10
    table.data.set([value*.91,value*.94,value,255],i)
  }
  c.putImageData(table,0,0)

  const centers=[[.21,.38,.052,.09],[.32,.37,.055,.052],[.66,.33,.061,.053],
    [.756,.425,.05,.086],[.58,.765,.049,.045],[.22,.605,.041,.048],[.45,.76,.039,.04],
    [.132,.47,.037,.048],[.735,.55,.047,.042],[.35,.305,.04,.04]]
  for (const p of centers) {
    p[0]+=(rng()-.5)*.057
    p[1]+=(rng()-.5)*.059
  }
  const grains=[]
  for (let i=0;i<230;i++) {
    const [cx,cy,rx,ry]=centers[(i%10)%centers.length]
    const a=rng()*Math.PI*2, d=Math.sqrt(-2*Math.log(1-rng()*.985))
    const x=i<10?.105+rng()*.78:cx+rx*Math.cos(a)*d
    const y=i<10?.19+rng()*.68:cy+ry*Math.sin(a)*d
    if (x<.06 || x>.93 || y<.155 || y>.905 || (x>.76 && y<.3) || (x<.21 && y>.72)) continue
    grains.push([x*w,y*h,rng()*Math.PI, .8+.44*rng()])
  }
  for (const [x,y,angle,size] of grains) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(size,size)
    c.shadowOffsetX=1.5
    c.shadowOffsetY=3
    c.shadowBlur=4
    c.shadowColor='#000e'
    const g=c.createLinearGradient(0,-5,0,5)
    g.addColorStop(0,'#c9b999')
    g.addColorStop(.32,'#fffdf0')
    g.addColorStop(.66,'#eae2c8')
    g.addColorStop(1,'#b19a70')
    c.fillStyle=g
    c.beginPath()
    c.moveTo(-13,0)
    c.bezierCurveTo(-13,-5, 5,-6,11,-2.8)
    c.bezierCurveTo(19,3.6,-12,8,-13,0)
    c.fill()
    c.shadowColor='transparent'
    c.fillStyle='#fff9ecaa'
    c.beginPath()
    c.ellipse(-3,-1,6,.85,-.06,0,7)
    c.fill()
    c.restore()
  }
}


