// One draft on this device, with the downscaled pixels only.
const storage=new Promise((resolve,reject)=>{
  const request=indexedDB.open('riceworld',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('atlas')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
  request.onblocked=()=>reject(Error())
})

export async function draft(value) {
  const db=await storage
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('atlas',value===undefined?'readonly':'readwrite')
    const store=tx.objectStore('atlas')
    const action=value===undefined?store.get('draft'):value===null?store.delete('draft'):store.put(value,'draft')
    tx.oncomplete=()=>resolve(action.result)
    tx.onabort=tx.onerror=()=>reject(tx.error)
  })
}
