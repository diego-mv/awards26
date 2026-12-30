// Prueba completa contra la web ya desplegada, con votos simultáneos. Deja todo vacío al terminar.
// Uso (antes de cargar a tu gente): node prueba.mjs https://TU-URL.vercel.app TU_CLAVE
const [,,U,PASS]=process.argv;const call=async(a,d={})=>{const r=await fetch(U+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({a,...d})});return{st:r.status,...await r.json()}};
const ok=(n,c,x='')=>console.log(c?'OK ':'MAL',n,c?'':JSON.stringify(x));
if(!U||!PASS){console.log('Uso: node prueba.mjs URL CLAVE');process.exit(1)}
if((await call('load')).people?.length){console.log('Ya hay personas cargadas: no corro la prueba para no tocar tus datos.');process.exit(1)}
const T=(await call('login',{pass:PASS})).token;ok('login',!!T);
ok('clave mala',(await call('login',{pass:'malisima'})).st===403);
ok('guardar sin clave',(await call('save',{cfg:{}})).st===401);ok('resultados sin clave',(await call('results')).st===401);ok('token falso',(await call('results',{token:'9999999999999.abc'})).st===401);
let d=await call('load',{token:T});const P=[...Array(12)].map((_,i)=>({id:'pers'+String.fromCharCode(97+i),name:'P'+i})),ids=P.map(p=>p.id);
d=await call('save',{token:T,cfg:{rev:d.rev,title:'Prueba',open:true,people:P,cats:[{id:'cata',name:'Uno',kids:true,nom:ids},{id:'catb',name:'Dos',nom:ids}]}});ok('guardar',d.st===200&&d.people.length===12,d);
ok('rev vieja',(await call('save',{token:T,cfg:{rev:0,people:[]}})).st===412);
const pick=i=>({cata:ids[i<6?0:i<10?1:2],catb:ids[i%2]});
const t0=Date.now(),rs=await Promise.all(P.map((p,i)=>call('vote',{voter:p.id,key:'llave-'+p.id+'xxxx',picks:pick(i)})));ok('12 votos a la vez '+(Date.now()-t0)+'ms',rs.every(r=>r.st===200),rs);
const dup=await Promise.all([...Array(5)].map((_,k)=>call('vote',{voter:ids[0],key:'otro-telefono'+k,picks:pick(3)})));ok('5 dobles rechazados',dup.every(r=>r.st===409),dup);
ok('reintento igual',(await call('vote',{voter:ids[0],key:'llave-'+ids[0]+'xxxx',picks:pick(0)})).st===200);
let r=await call('results',{token:T});ok('marca de niños',r.cats[0].kids===true&&r.cats[1].kids===false&&d.cats[0].kids===true,r);ok('conteo',r.voters===12&&JSON.stringify(r.cats[0].places.map(p=>[p.votes,p.names[0].name]))==='[[6,"P0"],[4,"P1"],[2,"P2"]]'&&r.cats[1].places[0].names.length===2,r);
await call('unvote',{token:T,id:ids[0]});r=await call('results',{token:T});ok('borrar uno',r.voters===11,r);
const race=await Promise.all([...Array(6)].map((_,k)=>call('vote',{voter:ids[0],key:'carrera-'+k+'zzz',picks:{cata:ids[k],catb:ids[k]}})));ok('carrera: gana 1',race.filter(x=>x.st===200).length===1,race);
d=await call('load',{token:T});ok('load no filtra',!/picks|hash|secret|llave/.test(JSON.stringify(d))&&d.people.every(p=>p.voted),d);
d=await call('save',{token:T,cfg:{...d,open:false}});ok('cerrada',(await call('vote',{voter:ids[1],key:'llave-nuevaa',picks:pick(1)})).st===403);
const bk=await call('backup',{token:T});ok('respaldo',Object.keys(bk.votos).length===12&&!JSON.stringify(bk).includes('hash'));
const img=Buffer.concat([Buffer.from([0xff,0xd8,0xff]),Buffer.alloc(3000,7)]).toString('base64');d=await call('foto',{token:T,id:ids[2],img});const f=d.people.find(p=>p.id===ids[2]).foto,fr=await fetch(U+'/api/foto?f='+f);ok('foto',fr.status===200&&(await fr.arrayBuffer()).byteLength===3003,d);
const mf=(id,key)=>call('mifoto',{id,key,img});
ok('foto propia',(await mf(ids[3],'telefono-uno')).st===403&&(d=await call('save',{token:T,cfg:{...d,open:true}})).open&&(await mf(ids[3],'telefono-uno')).st===200,d);
ok('otro telefono no la cambia',(await mf(ids[3],'telefono-dos')).st===409);
ok('el mismo si',(await mf(ids[3],'telefono-uno')).st===200);
ok('editar mientras suben fotos',(d=await call('save',{token:T,cfg:d})).st===200&&!!d.people.find(p=>p.id===ids[3]).foto&&!JSON.stringify(d).includes('telefono'),d);
ok('dueño cambia foto inicial del admin',(await mf(ids[2],'telefono-tres')).st===200);
await call('foto',{token:T,id:ids[3],img});ok('admin corrige y queda fija',(await mf(ids[3],'telefono-uno')).st===409);
d=await call('save',{token:T,cfg:{...d,fotos:false}});ok('interruptor',(await mf(ids[4],'telefono-cinco')).st===403);
d=await call('foto',{token:T,id:ids[2],img});
ok('foto rara',(await fetch(U+'/api/foto?f=../estado.json')).status===404);
d=await call('save',{token:T,cfg:{...d,people:d.people.map(p=>p.id===ids[2]?{...p,name:'Nuevo Nombre'}:p)}});r=await call('results',{token:T});ok('renombrar conserva votos y foto',r.cats[0].places.flatMap(p=>p.names).some(x=>x.name==='Nuevo Nombre'&&!!x.foto),r.cats[0]);
await call('unvote',{token:T,id:'*'});r=await call('results',{token:T});ok('borrar todos',r.voters===0,r);
d=await call('load',{token:T});d=await call('save',{token:T,cfg:{rev:d.rev,title:'Premios Fin de Año',open:true,fotos:true,people:[],cats:[]}});ok('queda vacío',d.people?.length===0&&d.cats.length===0,d);
