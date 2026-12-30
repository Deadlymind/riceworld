import { detect } from './grains.js'
import {copy} from './i18n.js'
import { scatter } from './scatter.js'

function fromImage(canvas, example) {
  const {width,height}=canvas
  const image=canvas.getContext('2d').getImageData(0,0,width,height)
  const {points}=detect(image)
  if (points.length>3200) throw Error(copy.cluttered)
  return {width,height,points,original:points,example,image:image.data,names:[],title:''}
}

export function examplePhoto(seed) {
  const canvas=document.createElement('canvas')
  canvas.width=960
  canvas.height=640
  scatter(canvas,seed)
  return fromImage(canvas,seed)
}

export function capture(source,w,h) {
  if (!w || !h || Math.max(w/h,h/w)>6 || w*h>60000000) throw Error(copy.dimensions)
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,960/Math.max(w,h))
  canvas.width=Math.round(w*scale)
  canvas.height=Math.round(h*scale)
  const c=canvas.getContext('2d')
  c.fillStyle='#111'
  c.fillRect(0,0,canvas.width,canvas.height)
  c.imageSmoothingQuality='high'
  c.drawImage(source,0,0,canvas.width,canvas.height)
  return fromImage(canvas,0)
}

export async function openPhoto(file) {
  if (file.size>25*1024*1024) throw Error(copy.large)
  if (!/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(file.type) && !/\.(png|jpe?g|webp|avif|heic|heif)$/i.test(file.name)) throw Error(copy.wrong)
  const img=new Image()
  const url=URL.createObjectURL(file)
  try {
    img.src=url
    try {await img.decode()} catch {throw Error(copy.wrong)}
    return capture(img,img.naturalWidth,img.naturalHeight)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function photo(canvas,state,cursor) {
  const {width,height,image,points}=state
  canvas.width=width
  canvas.height=height
  const c=canvas.getContext('2d')
  c.putImageData(new ImageData(image,width,height),0,0)
  if (cursor===false) return
  const r=Math.max(3,Math.max(width,height)*.012)
  c.lineWidth=r*.17
  c.strokeStyle='#ff995b'
  c.fillStyle='#e8794125'
  for (const p of points) {
    c.beginPath()
    c.arc(p.x,p.y,r*Math.max(.55,Math.sqrt(p.weight)),0,Math.PI*2)
    c.stroke()
    c.fill()
  }
  if (cursor) {
    c.strokeStyle='#111'
    c.lineWidth=r*.57
    c.beginPath()
    c.arc(cursor.x,cursor.y,r*1.5,0,Math.PI*2)
    c.stroke()
    c.strokeStyle='#fff'
    c.lineWidth=r*.3
    c.stroke()
  }
}

export function toggle(state,x,y,px) {
  let index=-1, best=Infinity
  state.points.forEach((p,i)=>{
    const d=Math.hypot(p.x-x,p.y-y)
    if (d<best && d<=Math.max(px,Math.max(state.width,state.height)*.013*Math.sqrt(p.weight))) {
      best=d
      index=i
    }
  })
  return index<0 ? [...state.points,{x,y,weight:1}] : state.points.filter((_,i)=>i!==index)
}
