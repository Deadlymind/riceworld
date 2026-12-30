import {copy,pseudo} from './i18n.js'
if (pseudo) {
  const {missing}=await import('./page.js')
  document.title=copy.missingTitle
  document.body.innerHTML=missing
}
