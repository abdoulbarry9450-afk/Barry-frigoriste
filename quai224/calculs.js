// Les calculs, séparés de l'affichage pour pouvoir les tester seuls.
{
const STAGES=['Préparation','En mer','Au port','En douane','Sorti du port','Terminé'];
const OLD=['Fret maritime','Douane','Frais de port','Transport','Manutention','Autre'];
const CFG={name:'Mon entreprise',tel:'',franchise:7,
 cats:['Quittance','NIF','Liquidation','Frais de circuit','Compagnie (Bolloré)','Compagnie internationale','Stationnement','Fret maritime','Transport','Manutention','Autre'],
 docs:['Connaissement (BL)','BESC / ECTN','Facture d\'achat','Titre ou certificat de cession','Contrôle avant embarquement','Déclaration en douane','Bon à enlever'],
 msgDue:'Bonjour {client}, il reste {montant} à payer pour le conteneur {conteneur}. Merci. {entreprise}',
 msgStage:'Bonjour {client}, des nouvelles de ton conteneur {conteneur} : {etape}. {entreprise}',
 msgPaid:'Bonjour {client}, nous avons bien reçu {montant} le {date} pour le conteneur {conteneur}. Reste à payer : {reste}. Merci. {entreprise}',saved:''};
const uid=p=>p+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const parts=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s);return m&&[+m[1],m[2]-1,+m[3]]};
const addDays=(s,n)=>{const p=parts(s);return p?iso(new Date(p[0],p[1],p[2]+n)):''};
const between=(a,b)=>{const x=parts(a),y=parts(b);return x&&y?Math.round((Date.UTC(...y)-Date.UTC(...x))/864e5):NaN};
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’`]/g,"'");
// Montant tapé à la française : 1 500 000, 1.500.000 ou 1500,50. Le franc guinéen n'a pas de centimes.
const num=(s,c)=>{s=String(s).replace(/\s/g,'');
 if(c==='GNF'){if(!/^\d+$|^\d{1,3}([.,]\d{3})+$/.test(s))return NaN;s=s.replace(/[.,]/g,'')}
 else if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');
 else s=s.replace(',','.');
 const n=/^\d+(\.\d+)?$/.test(s)?+s:NaN;return n>0&&n<1e13?n:NaN};
// Clé de contrôle ISO 6346 : le dernier chiffre d'un numéro de conteneur se calcule à partir des dix autres signes.
const isoKey=s=>{let t=0;for(let i=0;i<10;i++){const c=s[i];let v;if(/\d/.test(c))v=+c;else{v=c.charCodeAt(0)-55;v+=v>=31?3:v>=21?2:v>=11?1:0}t+=v*2**i}return t%11%10};
const isoCheck=s=>{s=s.toUpperCase().replace(/[\s-]/g,'');if(!/^[A-Z]{4}\d{7}$/.test(s))return null;return isoKey(s)===+s[10]};

const g=m=>m.a*(m.c==='GNF'?1:m.r);
const total=l=>l.reduce((s,m)=>s+g(m),0);
const money=(db,cid)=>{const l=db.mvs.filter(m=>m.cid===cid),i=total(l.filter(m=>m.t==='in')),o=total(l.filter(m=>m.t==='out'));return{i,o,r:i-o}};
// Ce qu'un client doit pour un conteneur. Si tout est dans la même monnaie, on compte dans cette monnaie : le taux ne crée pas de fausse dette.
const due=(db,kid,cid)=>{const it=db.items.filter(x=>x.kid===kid&&x.cid===cid&&x.a>0),pay=db.mvs.filter(x=>x.t==='in'&&x.kid===kid&&x.cid===cid);
 if(!it.length)return null;const cs=new Set([...it,...pay].map(x=>x.c));
 if(cs.size===1){const c=it[0].c,p=it.reduce((s,x)=>s+x.a,0),d=Math.round((p-pay.reduce((s,x)=>s+x.a,0))*100)/100;return{a:d,c,g:Math.round(d*(total(it)/p))}}
 const d=Math.round(total(it)-total(pay));return{a:d,c:'GNF',g:d}};
const dues=(db,f=()=>true)=>{const seen=new Set(),out=[];for(const x of db.items){const k=x.kid+'|'+x.cid;if(!x.kid||seen.has(k)||!f(x))continue;seen.add(k);const d=due(db,x.kid,x.cid);if(d&&d.a>0)out.push({kid:x.kid,cid:x.cid,...d})}return out};
const deadline=(db,c)=>c.arr?addDays(c.arr,c.fr):'';
// Jours de stationnement payant : après la franchise, jusqu'à la sortie du port ou aujourd'hui.
const over=(db,c,day)=>c.arr?Math.max(0,between(deadline(db,c),c.out||day)):0;
// Dates d'une étape : la première fois qu'on y passe, on note le jour. On ne remplace jamais une date déjà écrite.
const setStage=(c,s,day)=>{c.st=s;if(s===1&&!c.dep)c.dep=day;if(s>=2&&s<=3&&!c.arr)c.arr=day;if(s===4&&!c.out)c.out=day};

const alerts=(db,day,cur)=>{const o=[],name=id=>db.clients.find(k=>k.id===id)?.n||'Client';
 for(const c of db.conts){const m=money(db,c.id),add=(lv,t,s,x)=>o.push({lv,t:c.n+' : '+t,s,href:'#'+c.id,...x});
  if(c.st<5){
   if(c.st<2&&c.eta){const d=between(day,c.eta);
    if(d<0)add(2,'arrivée prévue dépassée de '+-d+' j','Vérifie auprès de la compagnie, puis passe à « Au port ».');
    else if(d<=10){const b=db.cfg.docs.filter(x=>/besc|ectn/i.test(x)&&!c.docs.includes(x));add(b.length?3:1,'arrive dans '+d+' j',b.length?b.join(', ')+' manque : à valider avant l\'arrivée du navire.':'Prépare la douane et préviens les clients.')}}
   if((c.st===2||c.st===3)&&c.arr){const l=between(day,deadline(db,c));
    if(l<0)add(4,'franchise dépassée de '+-l+' j',c.pen>0?'Stationnement estimé : '+cur(-l*c.pen,'GNF')+'.':'Écris le prix par jour pour estimer le stationnement.');
    else if(l<=4)add(3,l?'encore '+l+' j avant le stationnement payant':'dernier jour avant le stationnement payant','Sors le conteneur du port avant la fin de la franchise.')}
   if(c.st===4&&!c.ret)add(1,'conteneur vide à rendre','Note la date de retour quand c\'est fait.')}
  if(m.r<0&&m.i>0)add(2,'dépenses plus fortes que l\'argent reçu','Il manque '+cur(-m.r,'GNF')+' pour couvrir les dépenses.');
  if(c.st>=2)for(const d of dues(db,x=>x.cid===c.id))o.push({lv:c.st>=4?3:2,t:name(d.kid)+' doit '+cur(d.a,d.c),s:c.n+', '+STAGES[c.st].toLowerCase(),href:'#'+d.kid,due:[d.kid,d.cid]})}
 if(db.mvs.some(x=>!x.ex)){const n=db.cfg.saved?between(db.cfg.saved,day):99;if(n>=7)o.push({lv:1,t:'Sauvegarde à faire',s:db.cfg.saved?'La dernière date de '+n+' jours.':'Tu n\'en as encore jamais fait.',href:'#reglages'})}
 return o.sort((a,b)=>b.lv-a.lv)};

const SYN=[[/fret|bateau|navire|armateur/,/fret/],[/stationnement|surestarie|parking|magasinage/,/stationnement/],[/circuit/,/circuit/],[/bollore|terminal|\bport\b/,/bollore|port\b/],[/compagnie/,/internationale/],[/camion|chauffeur|carburant|gasoil|livraison|transport/,/transport/],[/dechargement|manutention|manoeuvre|docker/,/manut/]];
// Comprend une phrase comme « reçu 5 millions de Mamadou pour EXMU1042217 ». Le résultat est toujours montré avant d'être enregistré.
const parse=(db,s)=>{let x=' '+norm(s)+' ',cid='',kid='',who='';
 for(const c of [...db.conts].sort((a,b)=>b.n.length-a.n.length)){const n=norm(c.n).trim(),sq=n.replace(/[^a-z0-9]/g,''),flat=[...sq].map(ch=>ch+'[\\s-]*').join('');
  const m=sq&&new RegExp('(?<![a-z0-9])'+flat+'(?![a-z0-9])').exec(x);if(m){cid=c.id;x=x.replace(m[0],' ');break}}
 if(!cid){const w=/\bconteneur\s+([a-z0-9]{3,})/.exec(x);if(w){const l=db.conts.filter(c=>norm(c.n).replace(/[^a-z0-9]/g,'').includes(w[1]));if(l.length===1){cid=l[0].id;x=x.replace(w[0],' ')}}}
 for(const k of [...db.clients].sort((a,b)=>b.n.length-a.n.length)){const n=norm(k.n).trim();if(n&&x.includes(n)&&!/[a-z0-9]/.test(x[x.indexOf(n)-1])&&!/[a-z0-9]/.test(x[x.indexOf(n)+n.length])){kid=k.id;who=k.n;x=x.replace(n,' @ ');break}}
 const m=/(\d[\d\s.,]*\d|\d)\s*(milliards?|millions?|mille|m\b|k\b)?\s*(d'|de )?\s*(eur\b|euros?|€|usd\b|dollars?|\$|gnf|francs?|fg)?/.exec(x);
 let a=NaN,c='GNF';if(m){c=/eur|€/.test(m[4])?'EUR':/usd|doll|\$/.test(m[4])?'USD':'GNF';
  a=m[2]?Math.round(num(m[1],'EUR')*(/milliard/.test(m[2])?1e9:/^m(illions?)?$/.test(m[2])?1e6:1e3)):num(m[1],c)}
 const inn=/recu|encaiss|avance|verse|@\s+(m'|nous )?a (paye|regle|donne)|m'a (paye|regle|donne)/.test(x);
 let k='';const names=db.cfg.cats.map(norm);for(const [a1,b1] of SYN)if(!k&&a1.test(x)){const i=names.findIndex(n=>b1.test(n));if(i>=0)k=db.cfg.cats[i]}
 for(let i=0;i<names.length;i++)if(names[i]!=='autre'&&new RegExp('(?<![a-z0-9])'+names[i].replace(/[^a-z0-9 ]/g,'\\$&')+'(?![a-z0-9])').test(x))k=db.cfg.cats[i];
 const t=inn?'in':'out';
 if(t==='in'&&!who){const p=/(?:\bde|\bpar)\s+((?:\p{Lu}[\p{L}'-]*\s*)+)/u.exec(s)||/^\s*((?:\p{Lu}[\p{L}'-]*\s+)+)(?:m['’])?a (?:pay|vers|donn|r[ée]gl)/u.exec(s);if(p)who=p[1].trim()}
 return{t,a,c,k:t==='out'?k:'',cid,kid:t==='in'?kid:'',who:t==='in'?who:''}};
// Moyenne des dépenses par type, sur les conteneurs qui ont déjà eu cette dépense.
const averages=db=>db.cfg.cats.map(k=>{const by={};for(const m of db.mvs)if(m.t==='out'&&m.k===k&&m.cid)by[m.cid]=(by[m.cid]||0)+g(m);const v=Object.values(by);return{k,n:v.length,a:v.length?Math.round(v.reduce((s,x)=>s+x,0)/v.length):0}});
const price=(cost,pct)=>pct>=0&&pct<100?Math.ceil(cost/(1-pct/100)):NaN;

// Relit des données enregistrées ou importées. Renvoie null si ce n'est pas une sauvegarde valable.
const clean=x=>{if(!x||typeof x!=='object'||!['conts','clients','items','mvs'].every(k=>Array.isArray(x[k])))return null;
 const S=v=>v==null?'':String(v).slice(0,2000),D=v=>parts(S(v))?v:'',ok=(v,p)=>new RegExp('^'+p+'-[a-z0-9]+$').test(v),C=['GNF','EUR','USD'];
 const cash=v=>v&&+v.a>0&&isFinite(v.a)&&C.includes(v.c)&&(v.c==='GNF'||(+v.r>0&&isFinite(v.r)));
 const cfg={...CFG};for(const k in CFG){const v=x.cfg?.[k];if(v==null)continue;if(Array.isArray(CFG[k])){if(Array.isArray(v)&&v.length)cfg[k]=v.map(S)}else if(k==='franchise')cfg[k]=Math.max(0,Math.min(365,Math.round(+v)||0));else cfg[k]=S(v)}
 if(cfg.cats.join()===OLD.join())cfg.cats=[...CFG.cats];
 const db={v:1,cfg,conts:[],clients:[],items:[],mvs:[]};
 for(const c of x.conts){if(!c||!ok(c.id,'c')||!S(c.n))return null;db.conts.push({id:c.id,n:S(c.n),ty:S(c.ty),d:S(c.d),bl:S(c.bl),co:S(c.co),from:S(c.from),dep:D(c.dep),eta:D(c.eta),arr:D(c.arr),out:D(c.out),ret:D(c.ret),fr:Math.max(0,Math.round(+c.fr)||0),pen:Math.max(0,+c.pen||0),st:Math.max(0,Math.min(5,Math.round(+c.st)||0)),docs:Array.isArray(c.docs)?c.docs.map(S):[],ex:!!c.ex})}
 for(const k of x.clients){if(!k||!ok(k.id,'k')||!S(k.n))return null;db.clients.push({id:k.id,n:S(k.n),tel:S(k.tel),note:S(k.note),ex:!!k.ex})}
 const cs=new Set(db.conts.map(c=>c.id)),ks=new Set(db.clients.map(k=>k.id));
 for(const i of x.items){if(!i||!ok(i.id,'i')||!cs.has(i.cid)||(+i.a>0&&!cash(i)))return null;db.items.push({id:i.id,cid:i.cid,kid:ks.has(i.kid)?i.kid:'',ty:S(i.ty),d:S(i.d),vin:S(i.vin),q:Math.max(1,Math.round(+i.q)||1),a:Math.max(0,+i.a||0),c:C.includes(i.c)?i.c:'GNF',r:+i.r>0?+i.r:1,done:!!i.done,ex:!!i.ex})}
 for(const m of x.mvs){if(!m||!ok(m.id,'m')||!cash(m)||!['in','out'].includes(m.t)||(m.cid&&!cs.has(m.cid)))return null;db.mvs.push({id:m.id,cid:m.cid||'',kid:ks.has(m.kid)?m.kid:'',t:m.t,a:+m.a,c:m.c,r:+m.r>0?+m.r:1,k:S(m.k),w:S(m.w),d:D(m.d),ex:!!m.ex})}
 return db};

const sample=day=>{const D=n=>addDays(day,n),N=s=>s+isoKey(s),E={ex:true},db={v:1,cfg:{...CFG},conts:[],clients:[],items:[],mvs:[]};
 const K=n=>{const k={id:uid('k'),n,tel:'',note:'',...E};db.clients.push(k);return k.id};
 const [a,b,c,d,e]=['Mamadou Exemple','Aïssatou Exemple','Ibrahima Exemple','Fatou Exemple','Garage Exemple'].map(K);
 const X=(n,o,items,mvs)=>{const id=uid('c');db.conts.push({id,n,ty:'40 pieds HC',d:'',bl:'',co:'',from:'',dep:'',eta:'',arr:'',out:'',ret:'',fr:7,pen:0,st:0,docs:[],...E,...o});
  for(const [kid,ty,ds,a,c,done] of items)db.items.push({id:uid('i'),cid:id,kid,ty,d:ds,vin:'',q:1,a,c,r:c==='GNF'?1:10000,done:!!done,...E});
  for(const [t,who,a,c,n] of mvs)db.mvs.push({id:uid('m'),cid:id,kid:t==='in'?who:'',t,a,c,r:c==='GNF'?1:10000,k:t==='out'?who:'',w:'',d:D(n),...E})};
 const doc=CFG.docs;
 X(N('EXMU104221'),{st:3,from:'Valence',co:'Compagnie exemple',bl:'BL-EX-001',dep:D(-27),eta:D(-5),arr:D(-5),pen:900000,docs:doc.slice(0,5),d:'3 voitures et des colis'},[[a,'Véhicule','Toyota RAV4',85000000,'GNF'],[b,'Véhicule','Hyundai Tucson',4500,'EUR'],[c,'Véhicule','Toyota Corolla',60000000,'GNF']],[['in',a,60000000,'GNF',-30],['in',b,4500,'EUR',-28],['in',c,60000000,'GNF',-26],['out','Fret maritime',3200,'EUR',-27],['out','Liquidation',52000000,'GNF',-2],['out','Quittance',4000000,'GNF',-2],['out','Frais de circuit',2000000,'GNF',-2],['out','Compagnie (Bolloré)',9500000,'GNF',-2]]);
 X(N('EXMU208815'),{st:1,from:'Montréal',co:'Compagnie exemple',dep:D(-16),eta:D(6),docs:[doc[0],doc[2]],d:'2 voitures'},[[d,'Véhicule','Ford Escape',5000,'EUR'],[e,'Véhicule','Nissan Rogue',52000000,'GNF']],[['in',d,3000,'EUR',-18],['in',e,30000000,'GNF',-15],['out','Fret maritime',3100,'EUR',-16]]);
 X(N('EXMU310467'),{st:5,from:'Valence',dep:D(-75),eta:D(-52),arr:D(-51),out:D(-46),ret:D(-43),docs:[...doc],d:'Colis groupés'},[[a,'Colis','12 cartons',40000000,'GNF',1],[e,'Pièces auto','Moteurs et pneus',100000000,'GNF',1]],[['in',a,40000000,'GNF',-70],['in',e,100000000,'GNF',-60],['out','Fret maritime',30000000,'GNF',-75],['out','Liquidation',52000000,'GNF',-48],['out','Compagnie (Bolloré)',8000000,'GNF',-47],['out','Transport',5000000,'GNF',-46]]);
 return db};
globalThis.Calc={STAGES,CFG,uid,today,addDays,between,norm,num,isoKey,isoCheck,g,total,money,due,dues,deadline,over,setStage,alerts,parse,averages,price,clean,sample,parts};
}
