import { readFileSync, writeFileSync } from 'node:fs'
import { en } from '../src/en.js'

// Keep the first screen useful before the modules load, including with JS off.
const url='https://riceworld.deadlymind.com/'
const meta=`
<meta name="description" content="${en.description}">
<link rel="canonical" href="${url}">
<link rel="manifest" href="/app.webmanifest">
<link rel="apple-touch-icon" href="/icon-180.png">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${en.brand}">
<meta property="og:description" content="${en.description}">
<meta property="og:image" content="${url}share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${en.description}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${en.brand}">
<meta name="twitter:description" content="${en.description}">
<meta name="twitter:image" content="${url}share.png">
<meta name="twitter:image:alt" content="${en.description}">`
const manifest=JSON.stringify({
  name:en.brand,short_name:en.brand,description:en.description,
  start_url:'/',scope:'/',display:'standalone',background_color:'#171918',theme_color:'#171918',
  icons:[192,512].map(n=>({src:'/icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))
},null,2)+'\n'
const page=(body,missing=false)=>`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#171a19">
<title>${en.page}</title>${missing?'<meta name="robots" content="noindex">':meta}
<link rel="icon" href="/icon.svg">
<link rel="stylesheet" href="/style.css">
${missing?'':'<style id="paper"></style>\n<script type="module" src="/src/main.js"></script>'}
</head>
<body>${body}
</body>
</html>
`
for (const [name,source] of [['index.html',page(en.template)],['404.html',page(en.missing,true)],['app.webmanifest',manifest]]) {
  const path=new URL('../'+name,import.meta.url)
  if (process.argv.includes('--write')) writeFileSync(path,source)
  else if (source!==readFileSync(path,'utf8').replaceAll('\r\n','\n')) throw Error('Run node tools/pages.mjs --write')
}
