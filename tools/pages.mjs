import { readFileSync, writeFileSync } from 'node:fs'
import {copy,html} from '../src/i18n.js'
import {template,missing} from '../src/page.js'
import {template as studio} from '../src/new/studio.js'

// Keep the first screen useful before the modules load, including with JS off.
const url='https://riceworld.deadlymind.com/'
const meta=`
<meta name="description" content="${html.description}">
<link rel="canonical" href="${url}">
<link rel="manifest" href="/app.webmanifest">
<link rel="apple-touch-icon" href="/icon-180.png">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${html.brand}">
<meta property="og:description" content="${html.description}">
<meta property="og:image" content="${url}share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${html.description}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${html.brand}">
<meta name="twitter:description" content="${html.description}">
<meta name="twitter:image" content="${url}share.png">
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
const page=(body,missing=false,modern=false)=>`<!doctype html>
<html lang="en"${modern?' data-look="new"':''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="${modern?'#ffffff':'#171a19'}">
<title>${missing?html.missingTitle:html.page}</title>${missing?'\n<meta name="robots" content="noindex">':meta}
<link rel="icon" href="/icon.svg">
<link rel="stylesheet" href="/style.css">${modern?modernHead:''}
${missing?'<script type="module" src="/src/missing.js"></script>':'<style id="paper"></style>\n<script type="module" src="/src/main.js"></script>'}
</head>
<body>${body}
</body>
</html>
`
for (const [name,source] of [['index.html',page(template)],['404.html',page(missing,true)],['_new/index.html',page(studio,false,true)],['_new/404.html',page(missing.replace('href="/"','href="/?look=new"'),true,true)],['app.webmanifest',manifest]]) {
  const path=new URL('../'+name,import.meta.url)
  if (process.argv.includes('--write')) writeFileSync(path,source)
  else if (source!==readFileSync(path,'utf8').replaceAll('\r\n','\n')) throw Error('Run node tools/pages.mjs --write')
}
