{
  const seed=()=>{const s=empty();s.votes={};s.auth='gala2026';
    const P=['Amparo','Benja','Cata','Dani','Fran','Ignacio','Javi','Maca','Nico','Pancha'].map((name,i)=>({id:'pers'+i,name}));s.people=P;const all=P.map(p=>p.id);
    s.cats=['El más bueno pa la talla','Mejor anfitrión','Siempre llega tarde','Rey o reina de la pista','La mejor foto del año'].map((name,i)=>({id:'cate'+i,name,nom:all.filter((_,k)=>i!==1||k%2===0)}));
    P.slice(3).forEach((p,v)=>{s.votes[p.id]={key:'ejemplo-'+v,picks:Object.fromEntries(s.cats.map((c,i)=>[c.id,c.nom[([0,0,0,0,1,1,2][v]+i*2)%c.nom.length]]))}});return s};
  // votos de prueba para todos: un podio limpio, uno con empates en 2.º y 3.º, y uno con empate en 1.º
  const PAT=[[0,1,0,2,0,1,0,1,2,3],[0,1,0,2,0,1,0,2,3,4],[0,1,0,1,2,0,1,2,3,0],[0,1,0,1,2,0,1,2,3,4]];
  const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  // «El más bueno pa la talla» siempre con empate en 1.º, sea cual sea el número de personas
  const tie=(V,L)=>{const k=Math.max(V>3?2:1,V/3|0),r=Math.max(0,V-2*k),q=Math.min(k-1,Math.ceil(r/2)),o=[];for(let i=0;i<k;i++)o.push(0,1);for(let i=0;i<q;i++)o.push(2);for(let i=0;o.length<V;i++)o.push(3+i%Math.max(1,L-3));return o};
  const fill=n=>{const cs=n.cats.filter(c=>c.nom.length).map(c=>({id:c.id,nom:mix(c.nom),tie:/talla/i.test(c.name)}));n.votes={};if(!cs.length)return;
    n.people.forEach((p,v)=>n.votes[p.id]={key:'ejemplo-'+p.id,at:Date.now(),picks:Object.fromEntries(cs.map((c,i)=>[c.id,c.nom[(c.tie?tie(n.people.length,c.nom.length)[v]:PAT[i%4][v%10])%c.nom.length]]))})};
  let s=LS.get('demo')||seed();
  if(LS.get('lleno')!==2){fill(s);LS.set('demo',s);LS.set('lleno',2)}
  if(s.rev==null)s.rev=0;
  api=async(a,d={})=>{await new Promise(r=>setTimeout(r,120));const n=structuredClone(s),see=()=>view(structuredClone(n),new Set(Object.keys(n.votes)));
    const adm=()=>{if(!LS.get('token'))throw new Fail(401,'Vuelve a entrar con tu contraseña.')};
    try{switch(a){
      case'load':return see();
      case'vote':{const picks=ballotOf(n,{...d,key}),old=n.votes[d.voter];if(old)sameBallot(old,key,picks);else n.votes[d.voter]={key,picks};break}
      case'login':if(d.pass!==n.auth)throw new Fail(403,'Contraseña incorrecta.');return{token:'demo'};
      case'save':adm();save(n,structuredClone(d.cfg));break;
      case'foto':adm();setFoto(n,d.id,'data:image/jpeg;base64,'+d.img);break;
      case'mifoto':{const f='data:image/jpeg;base64,'+d.img;setMine(n,d.id,key,f);s=n;LS.set('demo',s);return{foto:f}}
      case'unvote':adm();if(d.id==='*')n.votes={};else delete n.votes[d.id];break;
      case'fill':adm();fill(n);break;
      case'backup':adm();return{estado:{title:n.title,people:n.people,cats:n.cats},votos:n.votes,resultados:results(n,n.votes)};
      case'results':adm();return results(n,n.votes)}}
    catch(e){if(e instanceof Fail)e.status=e.code;throw e}
    s=n;LS.set('demo',s);return see()};
}
