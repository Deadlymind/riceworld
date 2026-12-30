// Keep the original database, store and key so existing drafts open in place.
// Open only when the caller can handle a synchronous storage denial.
let storage,version
function database() {
  return storage??=new Promise((resolve,reject)=>{
    const request=indexedDB.open('riceworld',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('atlas')
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
    request.onblocked=()=>reject(Error())
  })
}
export class Conflict extends Error {}

// Compare and change the revision inside a single read-write transaction.
// A tombstone revision survives deletion. A stale tab cannot recreate the map.
async function write(value) {
  const db=await database()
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
  const db=await database()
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

// Each shelf entry has a small preview and a separate full record.
// List only previews. Commit or remove both halves together.
async function shelf(action,entry) {
  const db=await database()
  return new Promise((resolve,reject)=>{
    const write=action==='save'||action==='delete'
    const tx=db.transaction('atlas',write?'readwrite':'readonly')
    const store=tx.objectStore('atlas')
    let request
    try {
      if (action==='list') request=store.getAll(IDBKeyRange.bound('card:','card:\uffff'))
      if (action==='open') request=store.get('map:'+entry)
      if (action==='save') {
        store.add(entry.card,'card:'+entry.card.id)
        store.add(entry.map,'map:'+entry.card.id)
      }
      if (action==='delete') {
        request=store.get('map:'+entry)
        store.delete('card:'+entry)
        store.delete('map:'+entry)
      }
    } catch(e){tx.abort();reject(e)}
    tx.oncomplete=()=>resolve(request?.result)
    tx.onabort=tx.onerror=()=>reject(tx.error)
  })
}
export const listMaps=()=>shelf('list')
export const getMap=id=>shelf('open',id)
export const saveMap=entry=>shelf('save',entry)
export const deleteMap=id=>shelf('delete',id)
