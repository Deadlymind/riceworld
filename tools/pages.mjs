import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {English as copy,languages,loadPack} from './packs.mjs'
import {template,missing,html} from '../src/page.js'
import {template as studio} from '../src/new/studio.js'

// Keep the first screen useful before the modules load, including with JS off.
const url='https://riceworld.deadlymind.com/'
const address=(modern,lang)=>{
  const link=new URL(url)
  if (modern) link.searchParams.set('look','new')
  if (lang!=='en') link.searchParams.set('lang',lang)
  return escape(link.href)
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const image=lang=>url+(lang==='en'?'share.png':'social/'+lang+'.jpg')
const meta=(modern,lang)=>`
<meta name="description" content="${html.description}">
<link rel="canonical" href="${address(modern,lang)}">
${[...languages,'x-default'].map(code=>'<link rel="alternate" hreflang="'+code+'" href="'+address(modern,code==='x-default'?'en':code)+'">').join('\n')}
<link rel="manifest" href="/app.webmanifest">
<link rel="apple-touch-icon" href="/icon-180.png">
<meta property="og:type" content="website">
<meta property="og:url" content="${address(modern,lang)}">
<meta property="og:title" content="${html.brand}">
<meta property="og:description" content="${html.description}">
<meta property="og:image" content="${image(lang)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${html.description}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${html.brand}">
<meta name="twitter:description" content="${html.description}">
<meta name="twitter:image" content="${image(lang)}">
<meta name="twitter:image:alt" content="${html.description}">`
const manifest=JSON.stringify({
  name:copy.brand,short_name:copy.brand,description:copy.description,
  start_url:'/',scope:'/',display:'standalone',background_color:'#171918',theme_color:'#171918',
  icons:[192,512].map(n=>({src:'/icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))
},null,2)+'\n'
const modernHead=`
<link rel="preload" href="/fonts/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/new.css">
<script>try{document.documentElement.dataset.theme=localStorage.getItem("loadout.theme")||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light")}catch{}</script>`
const page=(body,missing,modern,lang)=>`<!doctype html>
<html lang="${lang}" dir="${['ar','ur'].includes(lang)?'rtl':'ltr'}"${modern?' data-look="new"':''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="${modern?'#ffffff':'#171a19'}">
<script src="/language-start.js"></script>
<title>${missing?html.missingTitle:html.page}</title>${missing?'\n<meta name="robots" content="noindex">':meta(modern,lang)}
<link rel="icon" href="/icon.svg">
<link rel="stylesheet" href="/style.css">${modern?modernHead:''}
<link rel="stylesheet" href="/locale.css">
<script type="module" src="/src/i18n.js"></script>
${missing?'<script type="module" src="/src/missing.js"></script>':'<style id="paper"></style>\n<script type="module" src="/src/main.js"></script>'}
</head>
<body>${body}
</body>
</html>
`

// Mark only the text node next to an icon. A live switch can then translate
// labels in place without replacing open dialogs, canvases or file inputs.
function localize(source,words) {
  let labels=0
  const marked=source
    .replace(/(aria-label|alt|title|content)="\{\{(\w+)\}\}"/g,(_,attr,key)=>{
      labels++
      return 'data-'+attr+'="'+key+'" '+attr+'="{{'+key+'}}"'
    })
    .replace(/(<[a-z][^<>]*?)(>(?:<img [^>]+>|<svg\b(?:(?!<\/svg>)[^])*<\/svg>)?)\{\{(\w+)\}\}/g,(_,tag,icon,key)=>{
      labels++
      return tag+' data-text="'+key+'"'+icon+'{{'+key+'}}'
    })
  return marked.replace(/\{\{(\w+)\}\}/g,(_,key)=>{
    if (--labels<0 || !Object.hasOwn(words,key)) throw Error('Missing binding for '+key)
    return escape(words[key])
  })
}

const packing=process.argv.includes('--pack')
const writing=process.argv.includes('--write')
function put(folder,file,source) {
  if (packing) {
    mkdirSync(join('site',folder),{recursive:true})
    writeFileSync(join('site',folder,file),source)
  } else if (!folder.includes('_localized')) {
    const path=new URL('../'+(folder?folder+'/':'')+file,import.meta.url)
    if (writing) writeFileSync(path,source)
    else if (source!==readFileSync(path,'utf8').replaceAll('\r\n','\n')) throw Error('Run node tools/pages.mjs --write')
  }
}
for (const lang of languages) {
  const {words}=await loadPack(lang)
  for (const modern of [false,true]) {
    const folder=[modern?'_new':'',lang==='en'?'':'_localized/'+lang].filter(Boolean).join('/')
    const home=address(modern,lang).slice(url.length-1)
    put(folder,'index.html',localize(page(modern?studio:template,false,modern,lang),words))
    put(folder,'404.html',localize(page(missing.replace('href="/"','href="'+home+'"'),true,modern,lang),words))
  }
}
put('','app.webmanifest',manifest)
