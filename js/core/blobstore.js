// Prosty magazyn plików użytkownika w IndexedDB (własne dźwięki przeżywają przeładowanie strony).
const DB = 'css-files', STORE = 'blobs';

function open() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function run(mode, fn) {
    const db = await open();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const r = fn(tx.objectStore(STORE));
        tx.oncomplete = () => { db.close(); resolve(r.result); };
        tx.onerror = () => { db.close(); reject(tx.error); };
    });
}

export const putFile = (key, value) => run('readwrite', s => s.put(value, key)).catch((e) => console.warn('blobstore', e));
export const getFile = (key) => run('readonly', s => s.get(key)).catch(() => undefined);
export const delFile = (key) => run('readwrite', s => s.delete(key)).catch(() => undefined);
