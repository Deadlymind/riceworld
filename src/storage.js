// Keep the original database, store and key so existing drafts open in place.
const storage=new Promise((resolve,reject)=>{
  const request=indexedDB.open('riceworld',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('atlas')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
  request.onblocked=()=>reject(Error())
})
let version
export class Conflict extends Error {}

// Compare and change the revision inside a single read-write transaction.
// A tombstone revision survives deletion. A stale tab cannot recreate the map.
async function write(value) {
  const db=await storage
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('atlas','readwrite')
    const store=tx.objectStore('atlas'), current=store.get('version')
    current.onsuccess=()=>{
      if ((current.result??0)!==version) {
        reject(new Conflict())
        tx.abort()
        return
      }
      try {
        if (value===null) store.delete('draft')
        else store.put(value,'draft')
        store.put((version||0)+1,'version')
      } catch(e) {reject(e);tx.abort()}
    }
    tx.oncomplete=()=>{version=(version||0)+1;resolve()}
    tx.onabort=tx.onerror=()=>reject(tx.error)
  })
}

let tail=Promise.resolve()
export async function draft(value) {
  if (value!==undefined) {
    const task=tail.then(()=>write(value))
    tail=task.catch(()=>{})
    return task
  }
  await tail
  const db=await storage
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('atlas','readonly'), store=tx.objectStore('atlas')
    const record=store.get('draft'), current=store.get('version')
    tx.oncomplete=()=>{
      if (version===undefined) version=current.result??0
      resolve(record.result)
    }
    tx.onabort=tx.onerror=()=>reject(tx.error)
  })
}
