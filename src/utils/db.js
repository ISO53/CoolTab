/**
 * A tiny wrapper for IndexedDB to store and retrieve images (Blobs).
 */

const DB_NAME = "CoolTabDB";
const STORE_NAME = "images";
const DB_VERSION = 1;

// Single shared connection promise: opening (and holding) one IndexedDB
// connection per operation leaked a handle each time and paid the open
// handshake on every get/set/remove.
let dbPromise = null;

/**
 * Opens the database (once) and caches the connection for the session.
 */
function openDB() {
    if (!dbPromise) {
        dbPromise = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME);
                }
            };

            request.onsuccess = (event) => resolve(event.target.result);
            request.onerror = (event) => {
                // Don't cache a failed open; let the next call retry fresh
                dbPromise = null;
                reject(event.target.error);
            };
        });
    }
    return dbPromise;
}

/**
 * Sets a value in the object store.
 * @param {string} key
 * @param {any} value
 */
export async function setItem(key, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put(value, key);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

/**
 * Gets a value from the object store.
 * @param {string} key
 */
export async function getItem(key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(key);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Deletes a value from the object store.
 * @param {string} key
 */
export async function removeItem(key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(key);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}
