import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {encode,decode} from '../src/map-file.js'

const point={x:12.1,y:19,weight:1.234}
const map={width:60,height:40,image:new Uint8ClampedArray(60*40*4).map((_,i)=>i%251),
  example:0,title:'米 🌾 أرز',names:['<img src=x>','Árr'],points:[point],original:[],style:'winter'}
const file=encode(map)
assert.deepEqual(await decode(file),map)
for (const wrong of [{width:4000},{height:0},{image:[]},{title:'A'.repeat(33)},{names:['A'.repeat(19)]},
  {points:[]},{points:[{...point,x:-1}]},{points:[{...point,weight:1e9}]},{style:'__proto__'}]){
  await assert.rejects(decode(encode({...map,...wrong})))
}
for(const invalid of [new Blob(),new Blob(['text']),file.slice(1),file.slice(0,-1),new Blob([file,file])]){
  await assert.rejects(decode(invalid))
}
for(const [name,width,height] of [['share',1200,630],...[180,192,512].map(n=>['icon-'+n,n,n])]){
  const data=readFileSync(new URL('../'+name+'.png',import.meta.url))
  assert.equal(data.readUInt32BE(16),width)
  assert.equal(data.readUInt32BE(20),height)
}
console.log('Map round trip, 14 invalid cases and four image sizes passed')
