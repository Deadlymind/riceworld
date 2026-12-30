import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {smooth,terrace} from '../src/new/terraces.js'
import {encode,decode} from '../src/map-file.js'
import {loadPack} from '../tools/packs.mjs'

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

assert.deepEqual(readdirSync(new URL('../_new/',import.meta.url)).sort(),['404.html','index.html'])
const grid={w:90,h:60,z:Float64Array.from({length:5400},(_,i)=>{
  const x=i%90,y=Math.floor(i/90)
  const ring=Math.abs(12-Math.hypot(x-23,y-29))
  const small=Math.hypot(x-65,y-22)
  return Math.min(ring,small*.48)<5?1:-1
})}
const original=grid.z.slice(),soft=smooth(grid)
assert.deepEqual(grid.z,original)
for (const angle of [1,.625]) {
  const outline=terrace(grid,soft,0,y=>y*angle)
  assert.equal(outline.match(/M/g)?.length,3,'two islands and a lagoon')
  assert.equal(outline.match(/Z/g)?.length,3,'closed contours')
  assert.doesNotMatch(outline,/NaN|Infinity/)
  assert.equal(terrace(grid,soft,2,y=>y*angle),'')
}
console.log('Both projection angles keep coastlines and lagoons closed')

// The group name can start with a vowel. The preview is an illustration
// of rice, not a photograph of an artificial substitute.
const [{words:fr},{words:bn},{words:ur}]=await Promise.all(['fr','bn','ur'].map(loadPack))
assert.deepEqual(['Iverbay','Rainport'].map(name=>fr.title.replace('{name}',name)),
  ['Les îles Iverbay','Les îles Rainport'])
assert.equal(bn.riceAlt,'অ্যাপের আঁকা চালের দানা')
assert.equal(ur.riceAlt,'ایپ میں بنائی گئی چاولوں کی تصویر')
const manifest=JSON.parse(readFileSync(new URL('../app.webmanifest',import.meta.url)))
assert.equal(manifest.name,'RiceWorld')
assert.equal(manifest.short_name,manifest.name)
assert(!Object.hasOwn(manifest,'description'))
console.log('French group names, Bengali and Urdu illustration labels and shared manifest passed')
