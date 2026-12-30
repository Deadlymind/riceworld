import {modern} from './frame.mjs'
import {copy,pseudo} from './i18n.js'
if (pseudo) {
  const {missing}=await import('./page.js')
  document.title=copy.missingTitle
  document.body.innerHTML=missing
  if (modern) document.querySelector('.missing a').href='/?look=new'
}
