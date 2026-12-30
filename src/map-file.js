// A self-contained map. The header holds the version, edits and style.
// The remaining bytes are raw, already reduced RGBA. No third-party
// decoder or external URL is involved, and pixels survive a round trip.
import {palettes} from './palettes.js'
export const maxMarks=3200
const signature='RiceWorld/1'
export function encode(state) {
  const {image,width,height,points,original,example,names,title,style='atlas'}=state
  const info={signature,width,height,points,original,example,names,title,style}
  return new Blob([JSON.stringify(info),'\n',image],{type:'application/octet-stream'})
}

function check(ok) {
  if (!ok) throw Error('Invalid RiceWorld data')
}

export async function decode(file) {
  check(file.size>0 && file.size<=5*1024*1024)
  const data=new Uint8Array(await file.arrayBuffer())
  const end=data.indexOf(10)
  check(end>0 && end<=1024*1024)
  const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,end)))
  const {signature:kind,width,height,example,names,title,style}=raw
  check(kind===signature && typeof style==='string' && Object.hasOwn(palettes,style))
  check([width,height].every(n=>Number.isInteger(n)&&n>0&&n<=960))
  check(Math.max(width,height)<=6*Math.min(width,height)+3)
  check(Number.isSafeInteger(example)&&example>=0&&example<=4294967295)
  const image=new Uint8ClampedArray(data.buffer,end+1)
  check(image.length===width*height*4)
  const string=(s,max)=>typeof s==='string'&&s.length<=max&&!/[\u0000-\u001f]/u.test(s)
  check(string(title,32)&&Array.isArray(names)&&names.length<=6&&names.every(n=>string(n,18)))
  function marks(list) {
    check(Array.isArray(list)&&list.length<=maxMarks)
    return list.map(({x,y,weight})=>{
      check([x,y,weight].every(Number.isFinite)&&x>=0&&x<=width&&y>=0&&y<=height&&weight>0&&weight<=8)
      return {x,y,weight}
    })
  }
  const points=marks(raw.points),original=marks(raw.original)
  check(points.length>0)
  return {width,height,example,names,title,style,image,points,original}
}
