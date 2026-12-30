import { BlobNotFoundError, copy, del, get, head, list, put } from '@vercel/blob';

// Acceso a Vercel Blob (almacén privado). Siempre se lee la última versión, sin caché.
const P = { access: 'private' };
export const store = globalThis.__store ?? {
  async read(path) {
    const r = await get(path, { ...P, useCache: false });
    return r?.stream ? { text: await new Response(r.stream).text() } : null;
  },
  // Para modificar: la versión se pide a la API antes que el contenido. No sirve la que viene en la descarga,
  // porque cuando el archivo crece llega comprimido con una versión "débil" (W/"…") y Blob rechaza el cambio.
  // Si alguien escribe entre medio, la versión queda vieja, replace falla y se reintenta.
  async readForUpdate(path) {
    let etag;
    try { etag = (await head(path)).etag; } catch (e) { if (e instanceof BlobNotFoundError) return null; throw e; }
    const r = await store.read(path);
    return r && { ...r, etag };
  },
  // Falla si el archivo ya existe: así nadie vota dos veces ni pisa otro voto.
  create: (path, body, type = 'application/json') => put(path, body, { ...P, contentType: type, addRandomSuffix: false, allowOverwrite: false }),
  // Falla si alguien lo cambió desde que se leyó.
  replace: (path, body, etag) => put(path, body, { ...P, contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true, ifMatch: etag }),
  move: async (a, b) => { await copy(a, b, { ...P, addRandomSuffix: false }); await del(a); },
  async names(prefix) {
    const out = []; let cursor;
    do { const r = await list({ prefix, cursor, limit: 1000 }); out.push(...r.blobs.map(b => b.pathname)); cursor = r.hasMore ? r.cursor : null; } while (cursor);
    return out;
  },
  file: path => get(path, P)
};
