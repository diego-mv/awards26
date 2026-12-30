import { readFileSync as r, writeFileSync as w, mkdirSync, copyFileSync } from 'node:fs';
for (const d of ['demo', 'public']) mkdirSync(d + '/snd', { recursive: true });
const src = r('src/index.html', 'utf8'), core = r('lib/core.js', 'utf8').replace(/^export /gm, '');
const put = (t, a, b) => { if (!t.includes(a)) throw Error('falta ' + a); return t.replace(a, () => b); };
w('demo/index.html', put(put(src, '/*CORE*/', core), '{/*DEMO*/}', r('src/demo.js', 'utf8').trim()));
w('public/index.html', put(put(put(src, '/*CORE*/', ''), '/*LIVE*/false', 'true'), 'else{/*DEMO*/}', ''));
for (const d of ['demo', 'public']) {
  for (const n of ['redoble', 'tercero', 'segundo', 'ganador']) copyFileSync(`snd/${n}.mp3`, `${d}/snd/${n}.mp3`);
}
