// The relief is a colour wash. Print all the lines, symbols and labels above
// it as native SVG shapes, using the same coordinates and type as the atlas.
const ns='http://www.w3.org/2000/svg'
export function engraving(svg,measure,w,h,family='Georgia, serif') {
  svg.replaceChildren()
  svg.setAttribute('viewBox','0 0 '+w+' '+h)
  svg.setAttribute('stroke-linecap','round')
  svg.setAttribute('stroke-linejoin','round')
  svg.setAttribute('text-anchor','middle')
  function append(tag,attrs) {
    const node=document.createElementNS(ns,tag)
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value)
    svg.append(node)
    return node
  }
  const stack=[]
  let transform='',d=''
  let halo
  function label(value,x,y,max) {
    const size=parseFloat(measure.font.match(/[\d.]+px/)[0])
    const width=measure.measureText(value).width
    const text=append('text',{
      x,y,transform,direction:api.direction||'ltr','font-size':size,'font-family':family,'font-weight':'bold',
      ...width>max?{textLength:max,lengthAdjust:'spacingAndGlyphs'}:{},
      fill:api.fillStyle,...halo
    })
    text.textContent=value
    halo=undefined
  }
  const api={
    set font(value){measure.font=value},
    measureText:value=>measure.measureText(value),
    fillText:(...args)=>label(...args),
    strokeText:()=>{halo={stroke:api.strokeStyle,'stroke-width':api.lineWidth,'paint-order':'stroke fill'}},
    save(){stack.push([transform,api.strokeStyle,api.fillStyle,api.lineWidth,measure.font])},
    restore(){[transform,api.strokeStyle,api.fillStyle,api.lineWidth,measure.font]=stack.pop()},
    translate(x,y){transform+=' translate('+x+' '+y+')'},
    scale(x,y){transform+=' scale('+x+' '+y+')'},
    rotate(angle){transform+=' rotate('+angle*180/Math.PI+')'},
    beginPath(){d=''},
    moveTo(x,y){d+='M'+x+' '+y},
    lineTo(x,y){d+=(d?'L':'M')+x+' '+y},
    arc(x,y,r){d='M'+(x+r)+' '+y+'a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0a'+r+' '+r+' 0 1 0 '+(2*r)+' 0'},
    fillRect(x,y,width,height){append('rect',{x,y,width,height,transform,fill:api.fillStyle})},
    strokeRect(x,y,width,height){append('rect',{x,y,width,height,transform,fill:'none',stroke:api.strokeStyle,'stroke-width':api.lineWidth})},
    fill(){api.path(d,api.fillStyle)},
    stroke(){api.path(d,null,api.strokeStyle,api.lineWidth)},
    path(d,fill,line,width){
      append('path',{d,transform,fill:fill||'none',...line?{stroke:line,'stroke-width':width}:{}})
    }
  }
  return api
}

// Linear interpolation along each grid edge traces the actual shoreline.
// In saddle cells, connect the corners on the same side as the cell centre.
export function coast(c,{w,h,z},ink) {
  c.beginPath()
  const point=(x,y)=>[Math.round(x*100)/100,Math.round(y*100)/100]
  for(let y=0;y<h-1;y++) for(let x=0;x<w-1;x++) {
    const i=y*w+x,a=z[i],b=z[i+1],d=z[i+w],e=z[i+w+1]
    if (Math.min(a,b,d,e)>0 || Math.max(a,b,d,e)<=0) continue
    const pairs=[]
    if ((a>0)!==(b>0)) pairs.push(point(x+a/(a-b),y))
    if ((e>0)!==(b>0)) pairs.push(point(x+1,y+b/(b-e)))
    if ((d>0)!==(e>0)) pairs.push(point(x+d/(d-e),y+1))
    if ((a>0)!==(d>0)) pairs.push(point(x,y+a/(a-d)))
    if (pairs.length===4 && (a>0)!==(a+b+d+e>0)) pairs.unshift(pairs.pop())
    for(let j=0;j<pairs.length;j+=2) {
      c.moveTo(...pairs[j])
      c.lineTo(...pairs[j+1])
    }
  }
  c.strokeStyle=ink
  c.lineWidth=.32
  c.stroke()
}
