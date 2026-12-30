import english from './words/en.js'

const browser=typeof document!=='undefined'
export const pseudo=browser && new URLSearchParams(location.search).get('lang')==='zz'
const mark=value=>pseudo?'⟦'+value+'⟧':value
export const invented=mark
// Bidirectional text affects the inscription alone, never the map coordinates.
export function labelDirection(text) {
  const initial=text.match(/\p{L}/u)?.[0]
  return initial && /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(initial)?'rtl':'ltr'
}
export const copy={}
export let locale='en'
let forms,numbers,percent,date,names,plurals

function setLocale(pack) {
  locale=pack?.lang||'en'
  forms=pack?.forms||{}
  for (const [key,value] of Object.entries(pack?.words||english)) copy[key]=mark(value)
  numbers=new Intl.NumberFormat(locale)
  percent=new Intl.NumberFormat(locale,{style:'percent'})
  date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'})
  names=new Intl.ListFormat(locale,{type:locale==='zh'?'conjunction':'unit',style:'short'})
  plurals=new Intl.PluralRules(locale)
}

function phrase(text,fields) {
  return text.replace(/\{(\w+)\}/g,(_,slot)=>{
    if (!Object.hasOwn(fields,slot)) throw Error('Missing '+slot)
    return fields[slot]
  })
}
export const t=(key,fields)=>phrase(copy[key],fields)
export function count(n) {
  const form=plurals.select(n)
  const key=form==='one'?'marksOne':'marksOther'
  return phrase(forms[key]?.[form]??copy[key],{count:numbers.format(n)})
}
export const town=n=>t('town',{number:numbers.format(n)})
export const zoomLevel=n=>t('zoomLevel',{percent:percent.format(n)})
export const savedDate=time=>t('date',{date:date.format(time)})
export const mapAlt=world=>world.towns.length?
  t('mapAlt',{title:world.title,towns:names.format(world.towns.map(p=>p.label))}):world.title

function translate() {
  const page=document.documentElement
  page.lang=locale
  page.dir=['ar','ur'].includes(locale)?'rtl':'ltr'
  for (const el of document.querySelectorAll('[data-text]')) {
    const node=[...el.childNodes].find(n=>n.nodeType===3 && n.data.trim())
    if (node) node.data=node.data.replace(/\S[\s\S]*\S|\S/,()=>copy[el.dataset.text])
  }
  for (const attr of ['alt','title','content','aria-label']) {
    for (const el of document.querySelectorAll('[data-'+attr+']'))
      el.setAttribute(attr,copy[el.getAttribute('data-'+attr)])
  }
  const home=new URL('https://riceworld.deadlymind.com/')
  if (page.dataset.look==='new') home.searchParams.set('look','new')
  if (locale!=='en') home.searchParams.set('lang',locale)
  const missing=document.querySelector('.missing a')
  if (missing) missing.href='/'+home.search
  else {
    document.querySelector('[rel=canonical]').href=home.href
    document.querySelector('[property="og:url"]').content=home.href
    const picture=new URL(locale==='en'?'share.png':'social/'+locale+'.jpg',home)
    for (const el of document.querySelectorAll('[property="og:image"],[name="twitter:image"]')) el.content=picture.href
  }
}

let request=0
export async function changeLanguage(lang) {
  const current=++request
  if (lang===locale) return
  let pack
  if (lang!=='en') {
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),800)
    try {
      const response=await fetch('/locales/'+lang+'.json',{credentials:'omit',signal:controller.signal})
      pack=await response.json()
      if (!response.ok || pack.lang!==lang || !pack.words) return
    } catch {return}
    finally {clearTimeout(timeout)}
  }
  if (current!==request) return
  const previous={...copy}
  setLocale(pack)
  try {localStorage.setItem('loadout.language',locale)} catch {}
  const url=new URL(location.href)
  url.searchParams.set('lang',locale)
  history.replaceState(history.state,'',url)
  translate()
  window.dispatchEvent(new CustomEvent('loadout-language',{detail:previous}))
}

setLocale(browser && !pseudo?await window.loadoutWords:null)
if (browser) {
  if (pseudo || window.pageLanguage!==locale) translate()
  window.loadoutShow?.()
}
