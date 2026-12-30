import words from './words/en.js'

export const locale='en'
export const pseudo=typeof location!=='undefined' && new URLSearchParams(location.search).get('lang')==='zz'
const mark=value=>pseudo?'⟦'+value+'⟧':value
const mapValues=(entries,fn)=>Object.fromEntries(Object.entries(entries).map(([key,value])=>[key,fn(value)]))
export const copy=mapValues(words,mark)
export const escapeText=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const html=mapValues(copy,escapeText)

const numbers=new Intl.NumberFormat(locale)
const percent=new Intl.NumberFormat(locale,{style:'percent'})
const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'})
const names=new Intl.ListFormat(locale,{type:'unit',style:'short'})
const plurals=new Intl.PluralRules(locale)

export function t(key,fields) {
  return copy[key].replace(/\{(\w+)\}/g,(_,slot)=>{
    if (!Object.hasOwn(fields,slot)) throw Error(key+'.'+slot)
    return fields[slot]
  })
}
export function count(n) {
  const form=plurals.select(n)
  const key='marks'+form[0].toUpperCase()+form.slice(1)
  return t(Object.hasOwn(copy,key)?key:'marksOther',{count:numbers.format(n)})
}
export const town=n=>t('town',{number:numbers.format(n)})
export const zoomLevel=n=>t('zoomLevel',{percent:percent.format(n)})
export const savedDate=time=>t('date',{date:date.format(time)})
export const mapAlt=world=>world.towns.length?
  t('mapAlt',{title:world.title,towns:names.format(world.towns.map(p=>p.label))}):world.title
// Names are deterministic map content, excluded from translation.
export const invented=mark
