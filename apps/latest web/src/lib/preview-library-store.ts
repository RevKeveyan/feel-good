import type { LibraryDocument } from "@/components/ClinicLibraryView";

export type PreviewLibraryRecord = { document: LibraryDocument; file: Blob };

/** Browser-only preview storage, completely separate from the client Library. */
async function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("feel-good-preview-library", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("pdfs", { keyPath: "document.id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Unable to open local preview storage."));
  });
}

async function operation<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("pdfs", mode);
    const request = run(transaction.objectStore("pdfs"));
    transaction.oncomplete = () => { db.close(); resolve(request.result); };
    transaction.onabort = () => { db.close(); reject(new Error("Unable to save preview files in this browser. Check available storage.")); };
    transaction.onerror = () => { db.close(); reject(new Error("Local preview storage is unavailable.")); };
  });
}

export function readPreviewLibrary(): Promise<PreviewLibraryRecord[]> {
  return operation("readonly", (store) => store.getAll());
}
export async function savePreviewLibrary(record: PreviewLibraryRecord): Promise<void> {
  await operation("readwrite", (store) => store.put(record));
}
export async function removePreviewLibrary(id: string): Promise<void> {
  await operation("readwrite", (store) => store.delete(id));
}