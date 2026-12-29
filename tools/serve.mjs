import {createReadStream,statSync} from 'node:fs'
import {createServer} from 'node:http'
import {extname,join,normalize,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=normalize(join(fileURLToPath(import.meta.url),'..','..'))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'}
const port=4401

export const server=createServer((req,res)=>{
  let path
  try {path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}
  catch {return res.writeHead(400).end()}
  let file=normalize(join(root,path==='/'?'index.html':path))
  let status=200
  if (!(file.startsWith(root+sep) && /^\/(?:index\.html|404\.html|icon\.svg|sw\.js|style\.css|src\/[a-z]+\.js)?$/.test(path) && statSync(file,{throwIfNoEntry:false})?.isFile())) {
    status=404
    file=join(root,'404.html')
  }
  res.writeHead(status,{'content-type':types[extname(file)],'cache-control':'no-cache'})
  createReadStream(file).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('RiceWorld at http://127.0.0.1:'+port+'/'))

