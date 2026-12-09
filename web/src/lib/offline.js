const DB = "daily-traveling";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
      if (!db.objectStoreNames.contains("queue")) db.createObjectStore("queue", { keyPath: "id" });
      if (!db.objectStoreNames.contains("conflicts")) db.createObjectStore("conflicts", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function cacheTrip(trip) {
  const db = await openDb();
  const tx = db.transaction("kv", "readwrite");
  tx.objectStore("kv").put({ ...trip, cachedAt: new Date().toISOString() }, "trip");
  await txDone(tx);
}

export async function cachedTrip() {
  const db = await openDb();
  return new Promise((resolve) => {
    const req = db.transaction("kv").objectStore("kv").get("trip");
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => resolve(null);
  });
}

export async function enqueue(item) {
  const db = await openDb();
  const tx = db.transaction("queue", "readwrite");
  tx.objectStore("queue").put({ id: item.id || crypto.randomUUID(), ...item, at: new Date().toISOString() });
  await txDone(tx);
}

export async function queued() {
  const db = await openDb();
  return new Promise((resolve) => {
    const req = db.transaction("queue").objectStore("queue").getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });
}

export async function dropQueued(id) {
  const db = await openDb();
  const tx = db.transaction("queue", "readwrite");
  tx.objectStore("queue").delete(id);
  await txDone(tx);
}

export async function saveConflict(row) {
  const db = await openDb();
  const tx = db.transaction("conflicts", "readwrite");
  tx.objectStore("conflicts").put(row);
  await txDone(tx);
}

export async function conflicts() {
  const db = await openDb();
  return new Promise((resolve) => {
    const req = db.transaction("conflicts").objectStore("conflicts").getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });
}
