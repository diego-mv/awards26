import { store } from '../lib/store.js';

// Cada foto tiene un nombre único, así que se puede guardar en caché para siempre.
export async function GET(req) {
  const f = new URL(req.url).searchParams.get('f') || '';
  if (!/^[a-z][a-z0-9]{3,20}-\d{10,16}\.jpg$/.test(f)) return new Response('No existe', { status: 404 });
  const r = await store.file('fotos/' + f);
  if (!r?.stream) return new Response('No existe', { status: 404 });
  return new Response(r.stream, { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, s-maxage=31536000, immutable' } });
}
