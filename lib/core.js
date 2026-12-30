// Reglas de la votación. Las usa el servidor (api/) y también la vista previa.
const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const okId = v => typeof v === 'string' && /^[a-z][a-z0-9]{3,20}$/.test(v);
export class Fail extends Error { constructor(code, msg) { super(msg); this.code = code; } }

export const empty = () => ({ rev: 0, title: 'Premios Fin de Año', open: true, people: [], cats: [], auth: null });

// Lo que puede ver cualquiera: quién votó, nunca por quién.
export const view = (s, voted) => ({
  rev: s.rev || 0, title: s.title, open: s.open, ready: !!s.auth, cats: s.cats,
  people: s.people.map(p => ({ id: p.id, name: p.name, foto: p.foto || null, voted: voted.has(p.id) }))
});

// Valida una papeleta completa y devuelve solo los votos que corresponden.
export function ballotOf(s, { voter, key, picks }) {
  if (!s.open) throw new Fail(403, 'La votación está cerrada.');
  if (!s.people.some(p => p.id === voter)) throw new Fail(400, 'Esa persona ya no está en la lista.');
  if (typeof key !== 'string' || key.length < 8 || key.length > 60) throw new Fail(400, 'Recarga la página e intenta de nuevo.');
  const out = {};
  for (const c of s.cats) {
    if (!c.nom.length) continue;
    const p = picks?.[c.id];
    if (!c.nom.includes(p)) throw new Fail(400, `Falta tu voto en «${c.name}».`);
    out[c.id] = p;
  }
  if (!Object.keys(out).length) throw new Fail(400, 'Todavía no hay categorías.');
  return out;
}

// Una papeleta enviada no se cambia. Reenviar la misma desde el mismo teléfono (se cortó internet) no es error.
export function sameBallot(old, key, picks) {
  const k = Object.keys(picks);
  if (old && old.key === key && k.length === Object.keys(old.picks).length && k.every(c => old.picks[c] === picks[c])) return true;
  throw new Fail(409, 'Esa persona ya votó. Si fue un error, el admin puede borrar esos votos.');
}

export function save(s, cfg) {
  if (cfg.rev !== (s.rev || 0)) throw new Fail(412, 'Hubo cambios desde otra pestaña o dispositivo. Actualiza la página antes de seguir.');
  const people = [], seen = new Set();
  for (const p of (cfg.people || []).slice(0, 200)) {
    const name = clean(p.name, 40);
    if (okId(p.id) && name && !seen.has(p.id)) { seen.add(p.id); people.push({ id: p.id, name, foto: s.people.find(x => x.id === p.id)?.foto || null }); }
  }
  const cats = [], cs = new Set();
  for (const c of (cfg.cats || []).slice(0, 60)) {
    const name = clean(c.name, 80);
    if (okId(c.id) && name && !cs.has(c.id)) {
      cs.add(c.id);
      cats.push({ id: c.id, name, nom: [...new Set(c.nom || [])].filter(i => seen.has(i)) });
    }
  }
  s.title = clean(cfg.title, 60) || s.title;
  s.open = cfg.open !== false;
  s.people = people; s.cats = cats; s.rev = (s.rev || 0) + 1;
}

export function setFoto(s, id, foto) {
  const p = s.people.find(p => p.id === id);
  if (!p) throw new Fail(400, 'Esa persona ya no está en la lista.');
  p.foto = foto; s.rev = (s.rev || 0) + 1;
}

// Cuenta las papeletas de quienes están en la lista. Los empates comparten lugar.
export function results(s, votes) {
  const who = id => { const p = s.people.find(p => p.id === id); return { name: p.name, foto: p.foto || null }; };
  const all = s.people.map(p => votes[p.id]).filter(Boolean);
  return {
    title: s.title, open: s.open, voters: all.length, total: s.people.length,
    cats: s.cats.filter(c => c.nom.length).map(c => {
      const n = {};
      for (const v of all) { const p = v.picks[c.id]; if (c.nom.includes(p)) n[p] = (n[p] || 0) + 1; }
      const marks = [...new Set(Object.values(n))].sort((a, b) => b - a).slice(0, 3);
      return { id: c.id, name: c.name, places: marks.map((m, i) => ({ place: i + 1, votes: m, names: Object.keys(n).filter(k => n[k] === m).map(who) })) };
    })
  };
}
