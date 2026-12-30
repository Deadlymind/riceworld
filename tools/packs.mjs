import English from '../src/words/en.js'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

export {English}
export const languages='en fr ar tr es de it pt nl pl ru uk hi bn id vi ja ko zh ur'.split(' ')
const slots=text=>(text.match(/\{\w+\}/g)||[]).sort()
export async function loadPack(lang) {
  assert(languages.includes(lang))
  if (lang==='en') return {lang,words:English,forms:{}}
  const pack=JSON.parse(await readFile(new URL('../locales/'+lang+'.json',import.meta.url)))
  assert.equal(pack.lang,lang)
  const check=(key,value)=>{
    const path=lang+'.'+key
    assert(typeof value==='string' && value.trim() && !/[⟦⟧\uFFFD]/.test(value),path)
    assert.deepEqual(slots(value),slots(English[key]),path)
  }
  assert.deepEqual(Object.keys(pack.words).sort(),Object.keys(English).sort(),lang)
  for (const [key,value] of Object.entries(pack.words)) check(key,value)
  const categories=new Intl.PluralRules(lang).resolvedOptions().pluralCategories
  for (const [key,forms] of Object.entries(pack.forms)) {
    assert.equal(key,'marksOther')
    for (const [form,value] of Object.entries(forms)) {
      assert(categories.includes(form))
      check(key,value)
    }
  }
  return pack
}
