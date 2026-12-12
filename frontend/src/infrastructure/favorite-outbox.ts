export interface PendingFavorite {
  accountKey: string;
  contentId: string;
  favorite: boolean;
  revision: string;
  queuedAt: number;
}

type SaveFavorite = (contentId: string, favorite: boolean) => Promise<unknown>;

const databaseName = "aluna-offline-favorites";
const storeName = "changes";
let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined")
    return Promise.reject(new Error("Este navegador no permite guardar favoritos offline."));
  if (databasePromise) return databasePromise;

  const opening = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore(storeName, {
        keyPath: ["accountKey", "contentId"],
      });
      store.createIndex("accountKey", "accountKey", { unique: false });
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => {
        database.close();
        databasePromise = undefined;
      };
      resolve(database);
    };
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir el almacenamiento offline."));
    request.onblocked = () => reject(new Error("Cierra otras pestañas de ALUNA para habilitar el almacenamiento offline."));
  }).catch((error: unknown) => {
    databasePromise = undefined;
    throw error;
  });
  databasePromise = opening;
  return opening;
}

async function accountPartition(accountId: string): Promise<string> {
  if (!accountId) throw new Error("Inicia sesión para guardar favoritos.");
  if (!globalThis.crypto?.subtle)
    throw new Error("El navegador no ofrece almacenamiento local protegido para favoritos.");
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`aluna-favorites-v1:${accountId}`),
  );
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("No se pudo completar el cambio de favorito."));
    transaction.onerror = () => reject(transaction.error ?? new Error("No se pudo guardar el cambio de favorito."));
  });
}

async function readChanges(accountKey: string): Promise<PendingFavorite[]> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readonly");
  const complete = transactionComplete(transaction);
  const request = transaction.objectStore(storeName).index("accountKey").getAll(IDBKeyRange.only(accountKey));
  const changes = await new Promise<PendingFavorite[]>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as PendingFavorite[]);
    request.onerror = () => reject(request.error ?? new Error("No se pudieron leer los favoritos pendientes."));
  });
  await complete;
  return changes.sort((left, right) => left.queuedAt - right.queuedAt);
}

async function removeIfUnchanged(change: PendingFavorite): Promise<boolean> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const complete = transactionComplete(transaction);
  const store = transaction.objectStore(storeName);
  const key: IDBValidKey = [change.accountKey, change.contentId];
  const request = store.get(key);
  const matched = await new Promise<boolean>((resolve, reject) => {
    request.onsuccess = () => {
      if (request.result?.revision !== change.revision) {
        resolve(false);
        return;
      }
      store.delete(key);
      resolve(true);
    };
    request.onerror = () => reject(request.error ?? new Error("No se pudo confirmar la sincronización del favorito."));
  });
  await complete;
  return matched;
}

export async function queueFavoriteChange(
  accountId: string,
  contentId: string,
  favorite: boolean,
): Promise<void> {
  if (!contentId) throw new Error("No se pudo identificar el cuento seleccionado.");
  const accountKey = await accountPartition(accountId);
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const complete = transactionComplete(transaction);
  transaction.objectStore(storeName).put({
    accountKey,
    contentId,
    favorite,
    revision: crypto.randomUUID(),
    queuedAt: Date.now(),
  } satisfies PendingFavorite);
  await complete;
}

export async function pendingFavoriteChanges(accountId: string): Promise<PendingFavorite[]> {
  return readChanges(await accountPartition(accountId));
}

export async function synchronizeFavoriteChanges(
  accountId: string,
  saveFavorite: SaveFavorite,
  isOnline: () => boolean = () => navigator.onLine,
): Promise<number> {
  const accountKey = await accountPartition(accountId);
  let synchronized = 0;
  while (isOnline()) {
    const [change] = await readChanges(accountKey);
    if (!change) break;
    await saveFavorite(change.contentId, change.favorite);
    if (await removeIfUnchanged(change)) synchronized++;
  }
  return synchronized;
}
