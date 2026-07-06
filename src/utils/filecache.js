// const DB_NAME = 'chatroom-app'
// const STORE_NAME = 'files'
const MAX_CACHE_BYTES = 10000 * 1024 * 1024   // total budget across ALL cached files
const MAX_SINGLE_FILE_BYTES = 1000 * 1024 * 1024 // hard skip above this, never even attempt
import AsyncHandler from "./AsyncHandler"

const dbInstances = {}

const getDB = (DB_NAME, STORE_NAME) => new Promise((resolve, reject) => {
    if (dbInstances[DB_NAME]) return resolve(dbInstances[DB_NAME])
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = (e) => {
        if (!STORE_NAME) throw new Error('getDB: STORE_NAME is required')
        if (STORE_NAME === 'filesize') throw new Error('getDB: STORE_NAME filesize is reserved')
        const db = e.target.result
         if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = e.target.result.createObjectStore(STORE_NAME, { keyPath: 'key' })
            store.createIndex('byTimestamp', 'timestamp')
        }
         if (!db.objectStoreNames.contains('filesize')) {
            db.createObjectStore('filesize', { keyPath: 'key' })
        }
    }
    req.onsuccess = (e) => { dbInstances[DB_NAME] = e.target.result; resolve(dbInstances[DB_NAME]) }
    req.onerror = (e) => reject(e.target.error)
})

const getCachedTotal = async (DB_NAME) => {
    const db = await getDB(DB_NAME)
    return new Promise((resolve, reject) => {
        const req = db.transaction('filesize', 'readonly').objectStore('filesize').get(0)
        req.onsuccess = () => resolve(req.result ? req.result.total : 0)
        req.onerror = (e) => reject(e.target.error)
    })
}

const evictFIFO = async (size, DB_NAME, STORE_NAME) => {
    let total = (await getCachedTotal(DB_NAME)) + size // O(1)
    if (total <= MAX_CACHE_BYTES) return
    const db = await getDB(DB_NAME, STORE_NAME)
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        const index = tx.objectStore(STORE_NAME).index('byTimestamp')
        const c = index.openCursor()
        c.onsuccess = (e) =>{
            const cursor = e.target.result
            if(total > MAX_CACHE_BYTES && cursor){
                total-= cursor.value.size
                cursor.delete()
                cursor.continue()
            }
            else resolve()
        }
        c.onerror = (e) => reject(e.target.error)
    })
}

export const saveFile = AsyncHandler(async (key, blob, DB_NAME, STORE_NAME) => {
    if (blob.size > MAX_SINGLE_FILE_BYTES) return false
        await evictFIFO(blob.size, DB_NAME, STORE_NAME)
        const db = await getDB(DB_NAME, STORE_NAME)
        return new Promise((resolve, reject) => {
            const tx = db.transaction([STORE_NAME, 'filesize'], 'readwrite')
            const fileStore = tx.objectStore(STORE_NAME)
            const sizeStore = tx.objectStore('filesize')
            const existing = fileStore.get(key)
             existing.onsuccess = () => {
                const oldSize = existing.result ? existing.result.size : 0
                fileStore.put({ key, blob, size: blob.size, timestamp: Date.now() })
                const s = sizeStore.get(0)
                s.onsuccess = () => {
                    const tot = s.result ? s.result.total : 0
                    sizeStore.put({ key: 0, total: tot -oldSize+ blob.size })
            }}
            tx.oncomplete = () => resolve(true)
            tx.onerror = (e) => reject(e.target.error)
        })
})

export const getFile = async (key, DB_NAME, STORE_NAME) => {
    const db = await getDB(DB_NAME, STORE_NAME)
    return new Promise((resolve, reject) => {
        const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key)
        req.onsuccess = () => resolve(req.result ? req.result.blob : null)
        req.onerror = (e) => reject(e.target.error)
    })
}

export const deleteFile = async (key, DB_NAME, STORE_NAME) => {
    const db = await getDB(DB_NAME, STORE_NAME)
    return new Promise((resolve, reject) => {
        const tx = db.transaction([STORE_NAME, 'filesize'], 'readwrite')
        const fileStore = tx.objectStore(STORE_NAME)
        const sizeStore = tx.objectStore('filesize')
        const f = fileStore.get(key)
        f.onsuccess = () => {
        if (!f.result) return
        const s = sizeStore.get(0)
        s.onsuccess = () =>{
            const tot = s.result ? s.result.total : 0
            sizeStore.put({ key: 0, total: Math.max(0, tot - f.result.size) })
        }}
        fileStore.delete(key)
        tx.oncomplete = resolve
        tx.onerror = (e) => reject(e.target.error)
    })
}

export const clearAllFiles = async (DB_NAME, STORE_NAME) => {
    const db = await getDB(DB_NAME, STORE_NAME)
    return new Promise((resolve, reject) => {
        const tx = db.transaction([STORE_NAME, 'filesize'], 'readwrite')
        const fileStore = tx.objectStore(STORE_NAME)
        const sizeStore = tx.objectStore('filesize')
        fileStore.clear()
        sizeStore.clear()
        tx.oncomplete = resolve
        tx.onerror = (e) => reject(e.target.error)
     })
}