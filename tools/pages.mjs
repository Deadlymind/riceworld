import { readFileSync, writeFileSync } from 'node:fs'
import { en } from '../src/en.js'

// Keep the first screen useful before the modules load, including with JS off.
const page=(body,missing=false)=>`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#171a19">
<title>${en.page}</title>
<link rel="icon" href="/icon.svg">
<link rel="stylesheet" href="/style.css">
${missing?'':'<style id="paper"></style>\n<script type="module" src="/src/main.js"></script>'}
</head>
<body>${body}
</body>
</html>
`
for (const [name,source] of [['index',page(en.template)],['404',page(en.missing,true)]]) {
  const path=new URL('../'+name+'.html',import.meta.url)
  if (process.argv.includes('--write')) writeFileSync(path,source)
  else if (source!==readFileSync(path,'utf8').replaceAll('\r\n','\n')) throw Error('Run node tools/pages.mjs --write')
}
