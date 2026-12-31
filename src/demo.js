{
  // vista previa: la gente de la web real con votos inventados
  const G=['Allisson','Angela','Carla','Carola','Diego','Emilia','Guagua','Mati','Nelson','Paz','Pepe','Philippe','Renata','Tenny','Titi','Vale','Yota'];
  const pid=n=>'p'+n.toLowerCase();
  // [categoría, nominados (null = todos), votos inventados]
  const AD=['Angela','Carla','Carola','Diego','Guagua','Mati','Nelson','Pepe','Tenny','Vale','Yota'];
  const CT=[['copete','El más bueno pal copete',AD,{Tenny:8,Carola:5,Yota:3,Diego:1}],['disperso','El más disperso/a',AD],['prendido','El más prendido/a',AD,{Mati:6,Vale:6,Pepe:3,Carla:2}],['influencer','El más influencer',AD],['hambriento','El más hambriento/a',AD],['cachondo','El más cachondo/a',AD],['dramatico','El más dramático/a',AD],['regalon','El más regalón/a',AD],['whatsapp','El que nunca contesta whatsapp',AD],['casa','El que se raja con la casa',AD],
    ['chascona','La más chascona/o',null,null,1],['enamorada','La más enamorada/o',null,null,1],['bailarina','La más bailarina',null,null,1],['prendida','La más prendida',null,null,1],['regalonn','El más regalón',null,null,1],['quico','El más quico',null,null,1]];
  const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  const PAT=[0,1,0,2,0,1,0,1,2,3];
  const fill=n=>{const cs=n.cats.filter(c=>c.nom.length).map(c=>{const t=CT.find(t=>t[0]===c.id),V=n.people.length;
      const fijo=t&&t[3]&&Object.entries(t[3]).flatMap(([k,q])=>Array(q).fill(pid(k))),m=mix(c.nom);
      return[c.id,mix(fijo&&fijo.length===V&&fijo.every(i=>c.nom.includes(i))?fijo:n.people.map((_,v)=>m[PAT[v%10]%m.length]))]});n.votes={};if(!cs.length)return;
    n.people.forEach((p,v)=>n.votes[p.id]={key:'ejemplo-'+p.id,picks:Object.fromEntries(cs.map(([id,l])=>[id,l[v]]))})};
  const seed=()=>{const s=empty();s.auth='gala2026';s.people=G.map(name=>({id:pid(name),name,foto:'fotos/'+name.toLowerCase()+'.jpg'}));
    s.cats=CT.map(([id,name,nom,,k])=>({id,name,kids:!!k,nom:(nom||G).map(pid)}));fill(s);return s};
  let s=LS.get('demo4')||seed();LS.set('demo',null);LS.set('lleno',null);
  if(s.rev==null)s.rev=0;
  api=async(a,d={})=>{await new Promise(r=>setTimeout(r,120));const n=structuredClone(s),see=()=>view(structuredClone(n),new Set(Object.keys(n.votes)));
    const adm=()=>{if(!LS.get('token'))throw new Fail(401,'Vuelve a entrar con tu contraseña.')};
    try{switch(a){
      case'load':return see();
      case'vote':{const picks=ballotOf(n,{...d,key}),old=n.votes[d.voter];if(old)sameBallot(old,key,picks);else n.votes[d.voter]={key,picks};break}
      case'login':if(d.pass!==n.auth)throw new Fail(403,'Contraseña incorrecta.');return{token:'demo'};
      case'save':adm();save(n,structuredClone(d.cfg));break;
      case'foto':adm();setFoto(n,d.id,'data:image/jpeg;base64,'+d.img);break;
      case'mifoto':{const f='data:image/jpeg;base64,'+d.img;setMine(n,d.id,key,f);s=n;LS.set('demo4',s);return{foto:f}}
      case'unvote':adm();if(d.id==='*')n.votes={};else delete n.votes[d.id];break;
      case'fill':adm();fill(n);break;
      case'backup':adm();return{estado:{title:n.title,people:n.people,cats:n.cats},votos:n.votes,resultados:results(n,n.votes)};
      case'results':adm();return results(n,n.votes)}}
    catch(e){if(e instanceof Fail)e.status=e.code;throw e}
    s=n;LS.set('demo4',s);return see()};
}
