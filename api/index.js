import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { Fail, ballotOf, canFoto, empty, results, sameBallot, save, setFoto, setMine, view } from '../lib/core.js';
import { store } from '../lib/store.js';

const STATE = 'estado.json', V = 'votos/';
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
const nap = ms => new Promise(r => setTimeout(r, ms));

async function state(edit) {
  const r = await (edit ? store.readForUpdate(STATE) : store.read(STATE));
  return r ? { s: JSON.parse(r.text), etag: r.etag, text: r.text } : { s: empty(), etag: null };
}
// Cambia estado.json sin pisar cambios ajenos; con hist deja antes una copia en historial/.
async function change(fn, hist) {
  for (let i = 0; ; i++) {
    const { s, etag, text } = await state(true);
    fn(s);
    try {
      const body = JSON.stringify(s);
      if (etag) {
        if (hist && !i) await store.create(`historial/estado-${stamp()}-${randomBytes(3).toString('hex')}.json`, text);
        await store.replace(STATE, body, etag);
      } else await store.create(STATE, body);
      memo = null;
      return s;
    } catch (e) { if (e instanceof Fail || i >= 6) throw e; await nap(80 + Math.random() * 200 * (i + 1)); }
  }
}

const readVote = async id => { const r = await store.read(V + id + '.json'); return r && JSON.parse(r.text); };
async function votesOf(s) {
  const out = {};
  await Promise.all(s.people.map(async p => { const v = await readVote(p.id); if (v) out[p.id] = v; }));
  return out;
}
const votedNow = async () => new Set((await store.names(V)).map(n => n.slice(V.length, -5)));

// La portada se consulta mucho: se recuerda unos segundos para cuidar el límite gratis de Blob.
let memo = null;
async function full(s) { const voted = await votedNow(); memo = { at: Date.now(), d: view(s, voted) }; return memo.d; }
async function load(fresh) {
  if (!fresh && memo && Date.now() - memo.at < 4000) return memo.d;
  return full((await state()).s);
}

const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const hash = (p, salt) => scryptSync(p, salt, 32).toString('hex');
const sign = (s, exp) => createHmac('sha256', s.auth.secret).update('admin' + exp).digest('hex');
const token = s => { const exp = Date.now() + 7 * 864e5; return exp + '.' + sign(s, exp); };
function admin(s, t) {
  const [exp, sig] = String(t || '').split('.');
  if (!s.auth || !sig || !(+exp > Date.now()) || !same(sig, sign(s, exp))) throw new Fail(401, 'Vuelve a entrar con tu contraseña.');
}
const json = (d, status = 200) => Response.json(d, { status, headers: { 'cache-control': 'no-store' } });

async function keepFoto({ id, img }) {
  const buf = Buffer.from(String(img || ''), 'base64');
  if (buf.length < 100 || buf.length > 1e6 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new Fail(400, 'No pude leer esa foto. Prueba con otra.');
  const f = `${id}-${Date.now()}.jpg`;
  await store.create('fotos/' + f, buf, 'image/jpeg');
  return f;
}
export async function POST(req) {
  try {
    const b = await req.json().catch(() => ({}));
    switch (b.a) {
      case 'load': return json(await load(!!b.token));

      case 'vote': {
        const { s } = await state(), picks = ballotOf(s, b);
        const body = JSON.stringify({ voter: b.voter, name: s.people.find(p => p.id === b.voter).name, key: b.key, picks, at: new Date().toISOString() });
        try { await store.create(V + b.voter + '.json', body); }
        catch (e) { const old = await readVote(b.voter); if (!old) throw e; sameBallot(old, b.key, picks); }
        memo = null;
        return json({ ok: true });
      }

      case 'login': {
        const pass = String(b.pass || ''), { s } = await state();
        if (!s.auth) {
          if (pass.length < 6) throw new Fail(400, 'Usa al menos 6 caracteres.');
          const salt = randomBytes(16).toString('hex'), auth = { salt, hash: hash(pass, salt), secret: randomBytes(32).toString('hex') };
          return json({ token: token(await change(s => { if (s.auth) throw new Fail(409, 'La contraseña ya fue creada.'); s.auth = auth; })) });
        }
        if (!same(hash(pass, s.auth.salt), s.auth.hash)) { await nap(900); throw new Fail(403, 'Contraseña incorrecta.'); }
        return json({ token: token(s) });
      }

      case 'save': return json(await full(await change(s => { admin(s, b.token); save(s, b.cfg || {}); }, true)));

      case 'foto': {
        const { s } = await state(); admin(s, b.token);
        if (!s.people.some(p => p.id === b.id)) throw new Fail(400, 'Esa persona ya no está en la lista.');
        const f = await keepFoto(b);
        return json(await full(await change(s => setFoto(s, b.id, f))));
      }

      // La sube la propia persona desde su teléfono
      case 'mifoto': {
        canFoto((await state()).s, b.id, b.key);
        const f = await keepFoto(b);
        await change(s => setMine(s, b.id, b.key, f));
        return json({ foto: f });
      }

      // Borrar votos no destruye: la papeleta pasa a borrados/
      case 'unvote': {
        const { s } = await state(); admin(s, b.token);
        const ids = b.id === '*' ? [...await votedNow()] : [s.people.find(p => p.id === b.id)?.id].filter(Boolean);
        for (const id of ids) if (await store.read(V + id + '.json')) await store.move(V + id + '.json', `borrados/${id}-${stamp()}.json`);
        return json(await full(s));
      }

      case 'results': { const { s } = await state(); admin(s, b.token); return json(results(s, await votesOf(s))); }

      case 'backup': {
        const { s } = await state(); admin(s, b.token);
        const { auth, ...pub } = s; pub.people = s.people.map(({ fk, fn, ...p }) => p);
        return json({ fecha: new Date().toISOString(), estado: pub, votos: await votesOf(s), resultados: results(s, await votesOf(s)) });
      }
    }
    throw new Fail(400, 'Acción desconocida.');
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.code);
    console.error(e);
    return json({ error: 'No se pudo guardar ni leer. Intenta de nuevo. (' + (e?.name || 'Error') + ')' }, 500);
  }
}
