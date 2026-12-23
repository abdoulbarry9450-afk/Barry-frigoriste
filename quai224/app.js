// L'affichage et les formulaires. Tous les calculs sont dans calculs.js.
{
const {STAGES,CFG,uid,today,addDays,between,norm,num,isoCheck,g,total,money,due,dues,deadline,setStage,alerts,parse,averages,price,clean,sample,parts}=Calc;
const $=i=>document.getElementById(i),KEY='quai224-v1',main=$('main');
// h`...` échappe toutes les valeurs : un nom de client ne peut jamais devenir du code.
class H{constructor(s){this.s=s}toString(){return this.s}}
const esc=v=>v instanceof H?v.s:Array.isArray(v)?v.map(esc).join(''):v==null||v===false?'':String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const h=(s,...v)=>new H(s.reduce((o,x,i)=>o+esc(v[i-1])+x));
const nf=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const cur=(a,c)=>nf.format(c==='GNF'?Math.round(a):a).replace('-','−')+' '+({EUR:'€',USD:'$'}[c]||c),gnf=a=>cur(a,'GNF');
const day=s=>{const p=parts(s);return p?new Date(...p).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}):''};
const COL=['#b5432a','#1c6aa8','#0f7a72','#a8620a','#5a4a8c','#4b5b66'];
const framed=self!==self.top;

let db,broken=false,old=null,timer,form=null,ui={f:'act',q:'',kq:'',per:'all',est:null,quick:''};
const read=()=>{try{const s=localStorage.getItem(KEY);return s?clean(JSON.parse(s)):null}catch{return null}};
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(db));broken=false}catch{broken=true}};
db=read()||sample(today());try{localStorage.setItem(KEY+'-t','1');localStorage.removeItem(KEY+'-t')}catch{broken=true}
const cont=id=>db.conts.find(c=>c.id===id),cli=id=>db.clients.find(k=>k.id===id);
const toast=(t,undo)=>{$('toast').firstElementChild.textContent=t;$('toast').lastElementChild.hidden=!undo;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>{$('toast').hidden=true},undo?9000:3500)};
// Chaque changement passe ici : on garde l'état d'avant pour le bouton « Annuler ».
const change=(f,t)=>{old=JSON.stringify(db);f();store();draw();if(t)toast(t,true)};
const client=n=>{n=n.trim();if(!n)return '';let k=db.clients.find(x=>norm(x.n)===norm(n));if(!k)db.clients.push(k={id:uid('k'),n,tel:'',note:'',ex:false});return k.id};
const lastRate=c=>{for(const v of [...db.mvs,...db.items].reverse())if(v.c===c&&v.r>1)return nf.format(v.r);return ''};
const go=x=>{if(location.hash==='#'+x)draw();else location.hash=x};

/* Morceaux d'écran */
const I={home:'M3 11 12 4l9 7v9h-6v-6H9v6H3z',box:'M2 7h20v11H2zM7 7v11M12 7v11M17 7v11',plus:'M12 5v14M5 12h14',who:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 3-7 8-7s8 2 8 7',bar:'M4 20V10M10 20V4M16 20v-7M21 20H2',calc:'M5 3h14v18H5zM8 7h8M8 12h2M14 12h2M8 16h2M14 16h2',cog:'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',more:'M5 12h.01M12 12h.01M19 12h.01'};
const ic=k=>h`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const nav=v=>{const a=(id,t,i,c='')=>h`<a href="#${id}" class="${c}" ${new H(v===id?'aria-current="page"':'')}>${ic(i)}<span>${t}</span></a>`;
 $('nav').innerHTML=h`<b>Quai 224</b>${a('accueil','Accueil','home')}${a('conteneurs','Conteneurs','box')}<button type="button" data-a="add">${ic('plus')}<span>Saisir</span></button>${a('clients','Clients','who')}${a('rapports','Rapports','bar','wide')}${a('estimer','Estimer un prix','calc','wide')}${a('reglages','Réglages','cog','wide')}${a('plus','Plus','more','less')}`};
const box=c=>{const {i,r}=money(db,c.id),p=i>0?Math.max(0,Math.min(100,r/i*100)):0;
 const t=!i?'Aucun argent reçu':r<0?'Dépenses plus fortes que le reçu':'Il reste '+Math.round(p)+' % du reçu';
 return h`<div class="box" style="--c:${COL[[...c.id].reduce((s,x)=>s*31+x.charCodeAt(0)>>>0,7)%COL.length]}"><i style="width:${p}%"></i><b>${c.n}</b><span>${t}</span></div>`};
const card=c=>{const m=money(db,c.id);return h`<li><a href="#${c.id}">${box(c)}<div class="steps">${STAGES.map((_,i)=>h`<i class="${i<=c.st?'on':''}"></i>`)}</div><div class="sum"><span>${m.r<0?'Perte':'Reste'}</span><span class="n ${m.r<0?'neg':''}">${gnf(m.r)}</span></div><p class="sub">${STAGES[c.st]}${c.d&&', '+c.d}</p></a></li>`};
const mvRow=(m,full)=>{const c=cont(m.cid);const a=m.t==='in'?cli(m.kid)?.n||'Client non précisé':m.k||'Autre',b=[day(m.d),full&&(c?c.n:'Frais généraux'),m.w].filter(Boolean).join(', ');
 return h`<li><button type="button" class="row" data-a="mv" data-i="${m.id}"><span><strong>${a}</strong><small>${b}</small></span><span><span class="n ${m.t==='in'?'pos':''}">${m.t==='in'?'+':'−'} ${gnf(g(m))}</span>${m.c!=='GNF'&&h`<small>${cur(m.a,m.c)} à ${nf.format(m.r)}</small>`}</span></button></li>`};
const byDate=(a,b)=>b.d.localeCompare(a.d);
const hbars=(l,k)=>{const mx=Math.max(1,...l.map(x=>x[1]));return l.map(([t,v])=>h`<div class="hb"><span>${t}</span><span class="n">${gnf(v)}</span><i style="--k:${k};--v:${v/mx*100}%"></i></div>`)};

/* Écrans */
const V={
accueil(){const all=db.mvs,i=total(all.filter(m=>m.t==='in')),o=total(all.filter(m=>m.t==='out')),dd=dues(db).reduce((s,d)=>s+d.g,0),al=alerts(db,today(),cur),act=db.conts.filter(c=>c.st<5);
 return h`<div class="head"><div class="w"><h1>${db.cfg.name}</h1><p>${i-o<0?'Tu as dépensé plus que reçu':'Il te reste'}</p><p class="big n" id="tot">${gnf(i-o)}</p><dl><div><dt>Reçu</dt><dd class="n">${gnf(i)}</dd></div><div><dt>Dépensé</dt><dd class="n">${gnf(o)}</dd></div><div><dt>Les clients te doivent</dt><dd class="n">${gnf(dd)}</dd></div></dl>
 <form class="quick" id="qf"><label for="qi">Saisie rapide : écris ou dicte une phrase</label><input id="qi" autocomplete="off" placeholder="Ex. reçu 5 millions de Mamadou" value="${ui.quick}"><button>Vérifier</button></form></div></div>
 <div class="w"><section><h2>À faire (${al.length})</h2>${al.length?h`<ul class="todo">${al.slice(0,ui.more?99:6).map(x=>h`<li><i class="${x.lv>=3?'hi':''}"></i><a class="l" href="${x.href}"><strong>${x.t}</strong><span class="sub">${x.s}</span></a>${x.due&&h`<button type="button" data-a="msg" data-k="msgDue" data-i="${x.due[0]}" data-c="${x.due[1]}">Relancer</button>`}</li>`)}</ul>${al.length>6&&!ui.more&&h`<div class="btns"><button type="button" data-a="more">Voir les ${al.length} alertes</button></div>`}`:h`<p class="sub">Rien d'urgent.</p>`}</section>
 <section><h2>Conteneurs en cours</h2>${act.length?h`<ul class="list">${act.map(card)}</ul>`:h`<div class="none"><p>Ajoute ton premier conteneur, puis note l'argent reçu et les dépenses. Le reste se calcule tout seul.</p><div class="btns"><button type="button" class="p" data-a="newc">Ajouter un conteneur</button></div></div>`}</section></div>`},
conteneurs(){const q=norm(ui.q.trim()),f=c=>ui.f==='all'||(c.st===5)===(ui.f==='done');
 const hit=c=>!q||norm([c.n,c.d,c.bl,c.co,c.from,...db.items.filter(i=>i.cid===c.id).flatMap(i=>[i.d,i.vin,cli(i.kid)?.n]),...db.mvs.filter(m=>m.cid===c.id).map(m=>cli(m.kid)?.n)].join(' ')).includes(q);
 const l=db.conts.filter(c=>f(c)&&hit(c)).sort((a,b)=>(b.dep||'9').localeCompare(a.dep||'9'));
 return h`<div class="w"><div class="title"><h1>Conteneurs</h1><button type="button" class="p" data-a="newc">Ajouter</button></div><div class="tools" style="grid-template-columns:1fr"><input type="search" id="q" value="${ui.q}" placeholder="Numéro, client, voiture, châssis, BL" aria-label="Chercher un conteneur"></div>
 <div class="tabs">${[['act','En cours'],['done','Terminés'],['all','Tous']].map(([k,t])=>h`<button type="button" data-a="f" data-i="${k}" aria-pressed="${ui.f===k}">${t}</button>`)}</div>${l.length?h`<ul class="list">${l.map(card)}</ul>`:h`<p class="none sub">Aucun conteneur ne correspond.</p>`}</div>`},
clients(){const q=norm(ui.kq.trim()),l=db.clients.filter(k=>!q||norm(k.n+' '+k.tel).includes(q)).map(k=>({k,d:dues(db,x=>x.kid===k.id).reduce((s,d)=>s+d.g,0)})).sort((a,b)=>b.d-a.d||a.k.n.localeCompare(b.k.n));
 return h`<div class="w"><div class="title"><h1>Clients</h1><button type="button" class="p" data-a="newk">Ajouter</button></div><div class="tools" style="grid-template-columns:1fr"><input type="search" id="kq" value="${ui.kq}" placeholder="Nom ou téléphone" aria-label="Chercher un client"></div>${l.length?h`<ul>${l.map(({k,d})=>h`<li><a class="row" href="#${k.id}"><span><strong>${k.n}</strong><small>${k.tel||'Pas de numéro'}</small></span><span><span class="n ${d>0?'neg':''}">${d>0?gnf(d):'À jour'}</span>${d>0&&h`<small>à payer</small>`}</span></a></li>`)}</ul>`:h`<p class="none sub">Aucun client.</p>`}</div>`},
rapports(){const t=today(),from={all:'',year:t.slice(0,4)+'-01-01',m3:addDays(t,-90),mon:t.slice(0,8)+'01'}[ui.per],l=db.mvs.filter(m=>m.d>=from),i=total(l.filter(m=>m.t==='in')),o=total(l.filter(m=>m.t==='out'));
 const cats=[...new Set(l.filter(m=>m.t==='out').map(m=>m.k||'Autre'))].map(k=>[k,total(l.filter(m=>m.t==='out'&&(m.k||'Autre')===k))]).sort((a,b)=>b[1]-a[1]);
 const mon=[...new Set(l.map(m=>m.d.slice(0,7)))].filter(Boolean).sort().slice(-12),ml=k=>new Date(+k.slice(0,4),k.slice(5)-1,1).toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
 return h`<div class="w"><div class="title"><h1>Rapports</h1></div><div class="tabs" style="margin-top:14px">${[['all','Depuis le début'],['year','Cette année'],['m3','90 jours'],['mon','Ce mois']].map(([k,t])=>h`<button type="button" data-a="per" data-i="${k}" aria-pressed="${ui.per===k}">${t}</button>`)}</div>
 <dl class="fig" style="max-width:560px"><div><dt>Reçu</dt><dd class="n pos">${gnf(i)}</dd></div><div><dt>Dépensé</dt><dd class="n">${gnf(o)}</dd></div><div class="tot"><dt>${i-o<0?'Perte':'Reste'}</dt><dd class="n ${i-o<0?'neg':''}">${gnf(i-o)}</dd></div></dl>
 <div class="two"><section><h2>Où part l'argent</h2>${cats.length?hbars(cats,'#b5432a'):h`<p class="sub">Aucune dépense.</p>`}</section><section><h2>Reste mois par mois</h2><table><tr><th>Mois</th><th class="r">Reste</th></tr>${mon.map(k=>{const x=l.filter(m=>m.d.startsWith(k)),r=total(x.filter(m=>m.t==='in'))-total(x.filter(m=>m.t==='out'));return h`<tr><td>${ml(k)}</td><td class="n ${r<0?'neg':''}">${gnf(r)}</td></tr>`})}</table></section></div>
 <section><h2>Conteneur par conteneur, depuis le début</h2><div class="scroll"><table><tr><th>Conteneur</th><th class="r">Reçu</th><th class="r">Dépensé</th><th class="r">Reste</th><th class="r">Reste à encaisser</th></tr>${db.conts.map(c=>({c,m:money(db,c.id)})).sort((a,b)=>b.m.r-a.m.r).map(({c,m})=>h`<tr><td><a href="#${c.id}">${c.n}</a></td><td class="n">${gnf(m.i)}</td><td class="n">${gnf(m.o)}</td><td class="n ${m.r<0?'neg':''}">${gnf(m.r)}</td><td class="n">${gnf(dues(db,x=>x.cid===c.id).reduce((s,d)=>s+d.g,0))}</td></tr>`)}</table></div></section>
 <div class="btns noprint"><button type="button" data-a="csv">Exporter pour Excel</button>${!framed&&h`<button type="button" data-a="print">Imprimer ou PDF</button>`}</div></div>`},
estimer(){const av=averages(db);ui.est??={v:av.map(x=>x.a?nf.format(x.a):''),q:'3',p:'25'};
 return h`<div class="w"><div class="title"><h1>Estimer un prix</h1></div><p class="sub" style="max-width:62ch;margin-top:6px">Les cases sont remplies avec la moyenne de tes propres conteneurs. Corrige ce qui change, puis regarde le prix à demander.</p>
 <div class="two"><section><div class="form">${av.map((x,i)=>h`<label class="f h" for="e${i}">${x.k}<input id="e${i}" data-e="${i}" inputmode="numeric" autocomplete="off" value="${ui.est.v[i]??''}"><small>${x.n?'Moyenne sur '+x.n+' conteneur'+(x.n>1?'s':''):'Pas encore de dépense notée'}</small></label>`)}<label class="f h" for="eq">Voitures ou lots à répartir<input id="eq" inputmode="numeric" value="${ui.est.q}"></label><label class="f h" for="ep">Bénéfice voulu, en % du prix<input id="ep" inputmode="numeric" value="${ui.est.p}"></label></div></section><section id="er" aria-live="polite"></section></div></div>`},
reglages(){const c=db.cfg;return h`<div class="w"><div class="title"><h1>Réglages</h1></div><div class="two"><section><h2>Mon entreprise</h2><p><strong>${c.name}</strong><br><span class="sub">${c.tel||'Pas de téléphone'}. Franchise au port : ${c.franchise} jours par défaut.</span></p><div class="btns"><button type="button" data-a="cfg">Modifier</button><button type="button" data-a="lists">Dépenses et documents</button><button type="button" data-a="msgs">Messages WhatsApp</button></div></section>
 <section><h2>Sauvegarde</h2><p>Tes données sont seulement dans le navigateur de cet appareil. Elles n'apparaissent pas sur un autre téléphone, et si le navigateur efface ses données, elles sont perdues.</p><p class="sub">${c.saved?'Dernière sauvegarde : '+day(c.saved):'Aucune sauvegarde pour le moment.'}</p><div class="btns"><button type="button" class="p" data-a="save">Sauvegarder</button><label class="b" for="file">Ouvrir un fichier</label><input type="file" id="file" accept=".json,application/json" hidden><button type="button" data-a="paste">Coller une sauvegarde</button></div></section></div></div>`},
plus(){return h`<div class="w"><div class="title"><h1>Plus</h1></div><ul style="margin-top:14px">${[['rapports','Rapports','Où part l\'argent, mois par mois, export Excel'],['estimer','Estimer un prix','À partir de tes dépenses passées'],['reglages','Réglages et sauvegarde','Entreprise, messages, listes']].map(([a,t,s])=>h`<li><a class="row" href="#${a}"><span><strong>${t}</strong><small>${s}</small></span><span></span></a></li>`)}</ul></div>`}};

const vCont=c=>{const m=money(db,c.id),it=db.items.filter(i=>i.cid===c.id),mv=db.mvs.filter(x=>x.cid===c.id).sort(byDate),ds=dues(db,x=>x.cid===c.id),wait=ds.reduce((s,d)=>s+d.g,0),anon=total(mv.filter(x=>x.t==='in'&&!x.kid)),dl=deadline(db,c),left=dl?between(today(),dl):0;
 const docs=[...new Set([...db.cfg.docs,...c.docs])];
 return h`<div class="w"><div class="title"><a class="b" href="#conteneurs">Conteneurs</a><button type="button" data-a="editc">Modifier</button></div>
 <div class="two"><section style="margin-top:16px">${box(c)}<h1 style="font-size:32px;margin-top:14px;overflow-wrap:anywhere">${c.n}</h1><p class="sub">${[c.d,c.ty,c.from&&'de '+c.from,c.co,c.bl].filter(Boolean).join(', ')}</p>
 <h3 style="margin:16px 0 8px">Étape</h3><div class="stage">${STAGES.map((s,i)=>h`<button type="button" data-a="st" data-i="${i}" aria-pressed="${i===c.st}" class="${i<c.st?'past':''}">${s}</button>`)}</div>
 <p class="sub" style="margin-top:10px">${[c.dep&&'Départ '+day(c.dep),c.arr?'arrivé '+day(c.arr):c.eta&&'arrivée prévue '+day(c.eta),c.out&&'sorti '+day(c.out),c.ret&&'vide rendu '+day(c.ret)].filter(Boolean).join(', ')}</p>
 ${dl&&c.st>=2&&c.st<=3&&h`<p class="${left<=4?'neg':''}"><strong>Fin de franchise : ${day(dl)}</strong>${left<0&&c.pen>0&&', surestaries estimées '+gnf(-left*c.pen)}</p>`}${c.st===4&&!c.ret&&h`<div class="btns"><button type="button" data-a="ret">Le conteneur vide est rendu</button></div>`}</section>
 <section style="margin-top:16px"><dl class="fig"><div><dt>Argent reçu</dt><dd class="n pos">${gnf(m.i)}</dd></div><div><dt>Dépenses</dt><dd class="n">${gnf(m.o)}</dd></div><div class="tot"><dt>${m.r<0?'Perte':'Il te reste'}</dt><dd class="n ${m.r<0?'neg':''}" id="reste">${gnf(m.r)}</dd></div>${wait>0&&h`<div><dt>Les clients doivent encore</dt><dd class="n">${gnf(wait)}</dd></div><div><dt>Reste quand tous auront payé</dt><dd class="n">${gnf(m.r+wait)}</dd></div>`}</dl>
 <div class="btns eq"><button type="button" class="p" data-a="in">Argent reçu</button><button type="button" class="p" data-a="out">Dépense</button></div>${anon>0&&it.length>0&&h`<p class="sub">${gnf(anon)} reçus sans nom de client : ils ne sont pas déduits de ce que chaque client doit.</p>`}</section></div>
 <section><h2>Marchandises et clients</h2><ul>${it.map(i=>{const d=i.kid&&due(db,i.kid,c.id);return h`<li><button type="button" class="row" data-a="item" data-i="${i.id}"><span><strong>${i.d||i.ty}${i.q>1&&' × '+i.q}</strong><small>${[cli(i.kid)?.n||'Client non précisé',i.vin&&'châssis '+i.vin,i.done&&'livré'].filter(Boolean).join(', ')}</small></span><span><span class="n">${i.a?cur(i.a,i.c):'Prix à fixer'}</span>${d&&h`<small class="${d.a>0?'neg':''}">${d.a>0?'client doit '+cur(d.a,d.c):'client à jour'}</small>`}</span></button></li>`})}</ul>${!it.length&&h`<p class="sub">Ajoute les voitures et colis avec leur prix : tu verras ce que chaque client doit encore.</p>`}<div class="btns"><button type="button" data-a="newi">Ajouter une marchandise</button></div></section>
 <div class="two"><section><h2>Mouvements d'argent</h2><ul>${mv.map(x=>mvRow(x))}</ul>${!mv.length&&h`<p class="sub">Rien de noté.</p>`}</section>
 <section><h2>Documents (${docs.filter(d=>c.docs.includes(d)).length} sur ${docs.length})</h2>${docs.map((d,i)=>h`<label class="tick" for="d${i}"><input type="checkbox" id="d${i}" data-d="${d}" ${new H(c.docs.includes(d)?'checked':'')}><span>${d}</span></label>`)}</section></div></div>`};
const vCli=k=>{const cs=db.conts.filter(c=>db.items.some(i=>i.cid===c.id&&i.kid===k.id)||db.mvs.some(m=>m.cid===c.id&&m.kid===k.id)),dd=dues(db,x=>x.kid===k.id).reduce((s,d)=>s+d.g,0),free=db.mvs.filter(m=>m.kid===k.id&&!m.cid);
 return h`<div class="w"><div class="title noprint"><a class="b" href="#clients">Clients</a><button type="button" data-a="editk">Modifier</button></div>
 <section style="margin-top:16px"><p class="sub">Relevé de compte, ${db.cfg.name}${db.cfg.tel&&', '+db.cfg.tel}, ${day(today())}</p><h1 style="font-size:34px;overflow-wrap:anywhere">${k.n}</h1><p class="sub">${[k.tel,k.note].filter(Boolean).join(', ')}</p><dl class="fig" style="max-width:560px;margin-top:12px"><div class="tot"><dt>${dd>0?'Reste à payer':'Compte'}</dt><dd class="n ${dd>0?'neg':''}">${dd>0?gnf(dd):'À jour'}</dd></div></dl>${!framed&&h`<div class="btns noprint"><button type="button" data-a="print">Imprimer ou PDF</button></div>`}</section>
 ${cs.map(c=>{const d=due(db,k.id,c.id);return h`<section><h2><a href="#${c.id}" style="color:inherit">${c.n}</a></h2><p class="sub">${STAGES[c.st]}. ${d?d.a>0?'Reste à payer : '+cur(d.a,d.c):d.a<0?'Trop payé : '+cur(-d.a,d.c):'Tout est payé':'Aucun prix fixé'}</p><ul style="margin-top:8px">${db.items.filter(i=>i.cid===c.id&&i.kid===k.id).map(i=>h`<li class="row"><span><strong>${i.d||i.ty}</strong><small>${i.vin}</small></span><span class="n">${i.a?cur(i.a,i.c):'Prix à fixer'}</span></li>`)}${db.mvs.filter(m=>m.cid===c.id&&m.kid===k.id).sort(byDate).map(m=>h`<li class="row"><span><strong>Payé</strong><small>${day(m.d)}</small></span><span><span class="n pos">${cur(m.a,m.c)}</span><button type="button" class="noprint" data-a="msg" data-k="msgPaid" data-i="${k.id}" data-c="${c.id}" data-m="${m.id}">Reçu</button></span></li>`)}</ul><div class="btns noprint">${d&&d.a>0&&h`<button type="button" data-a="msg" data-k="msgDue" data-i="${k.id}" data-c="${c.id}">Relancer</button>`}<button type="button" data-a="msg" data-k="msgStage" data-i="${k.id}" data-c="${c.id}">Donner des nouvelles</button></div></section>`})}${free.length>0&&h`<section><h2>Sans conteneur</h2><ul>${free.map(m=>mvRow(m))}</ul></section>`}${!cs.length&&!free.length&&h`<p class="sub">Rien n'est encore lié à ce client.</p>`}</div>`};

const estim=()=>{if(!$('er'))return;const e=ui.est,v=e.v.map(x=>String(x).trim()?num(x,'GNF'):0),q=num(e.q,'GNF'),p=String(e.p).trim()==='0'?0:num(e.p,'EUR'),cost=v.reduce((s,x)=>s+x,0),pr=price(cost,p);
 $('er').innerHTML=isNaN(pr)||isNaN(q)?h`<p class="err">Écris des nombres entiers, au moins 1 lot, et un pourcentage entre 0 et 99.</p>`:h`<h2>Prix à demander</h2><p class="n" style="font-size:44px">${gnf(pr)}</p><dl class="fig" style="margin-top:12px"><div><dt>Coût estimé</dt><dd class="n">${gnf(cost)}</dd></div><div><dt>Bénéfice</dt><dd class="n pos">${gnf(pr-cost)}</dd></div><div class="tot"><dt>Par lot (${q})</dt><dd class="n">${gnf(Math.ceil(pr/q))}</dd></div></dl>`};
let last='';
const draw=()=>{const x=location.hash.slice(1),c=cont(x),k=cli(x),v=V[x]?x:'accueil';
 nav(c?'conteneurs':k?'clients':v==='rapports'||v==='estimer'||v==='reglages'?(innerWidth<900?'plus':v):v);
 $('warn').hidden=!broken;$('demo').hidden=!['conts','clients','items','mvs'].some(n=>db[n].some(o=>o.ex));
 const a=document.activeElement,id=main.contains(a)&&a.id,sel=id&&a.type!=='checkbox'&&a.selectionStart;
 main.innerHTML=(c?vCont(c):k?vCli(k):V[v]()).s;estim();
 if(id&&$(id)){$(id).focus({preventScroll:true});try{$(id).setSelectionRange(sel,sel)}catch{}}
 if(last!==x){if(last!==''||x)scrollTo(0,0);last=x}};

/* Formulaires : chaque entrée décrit ses champs et ce qu'on enregistre */
const f=(id,l,v='',o={})=>({id,l,v,...o});
const cash=(o,need)=>[f('a','Montant',o.a?nf.format(o.a):'',{w:'m',im:'decimal'}),f('c','Monnaie',o.c||'GNF',{w:'s',opts:['GNF','EUR','USD']}),f('r','Taux : 1 en GNF',o.c&&o.c!=='GNF'?(o.r>1?nf.format(o.r):lastRate(o.c)):'',{im:'decimal',hint:' '})];
const getCash=(v,opt)=>{if(opt&&!v.a.trim())return{a:0,c:v.c,r:1};const a=num(v.a,v.c);if(isNaN(a))throw['a','Écris un montant, par exemple '+(v.c==='GNF'?'1 500 000.':'1500,50.')];const r=v.c==='GNF'?1:num(v.r,'EUR');if(isNaN(r))throw['r','Écris le taux de change du jour.'];return{a,c:v.c,r}};
const conts=()=>[...db.conts].sort((a,b)=>a.st-b.st).map(c=>[c.id,c.n]);
const F={
cont(id){const c=cont(id)||{n:'',ty:'40 pieds HC',d:'',bl:'',co:'',from:'',dep:'',eta:'',arr:'',out:'',ret:'',fr:db.cfg.franchise,pen:0};
 return{t:id?'Modifier le conteneur':'Nouveau conteneur',fs:[f('n','Numéro ou nom du conteneur',c.n,{hint:' '}),f('d','Contenu',c.d,{ph:'Ex. 3 voitures et des colis'}),f('ty','Type',c.ty,{w:'h',opts:[...new Set(['20 pieds','40 pieds','40 pieds HC','45 pieds','Autre',c.ty])]}),f('from','Port de départ',c.from,{w:'h'}),f('co','Compagnie ou navire',c.co,{w:'h'}),f('bl','Numéro de BL',c.bl,{w:'h'}),f('dep','Départ',c.dep,{w:'h',type:'date'}),f('eta','Arrivée prévue',c.eta,{w:'h',type:'date'}),...(id?[f('arr','Arrivée réelle',c.arr,{w:'h',type:'date'}),f('out','Sortie du port',c.out,{w:'h',type:'date'}),f('ret','Retour du vide',c.ret,{w:'h',type:'date'})]:[]),f('fr','Franchise (jours)',c.fr,{w:'h',im:'numeric'}),f('pen','Surestaries par jour, en GNF',c.pen?nf.format(c.pen):'',{im:'numeric',hint:'Facultatif. Sert à estimer le coût si la franchise est dépassée.'})],
 ok(v){if(!v.n.trim())throw['n','Écris un numéro ou un nom.'];if(!/^\d{1,3}$/.test(v.fr.trim()))throw['fr','Écris un nombre de jours.'];const pen=v.pen.trim()?num(v.pen,'GNF'):0;if(isNaN(pen))throw['pen','Écris un montant, par exemple 500 000.'];
  if(v.dep&&v.eta&&v.eta<v.dep)throw['eta','L\'arrivée prévue est avant le départ.'];
  const nid=id||uid('c'),o={...v,n:v.n.trim(),fr:+v.fr,pen};change(()=>{let x=cont(nid);if(!x)db.conts.push(x={id:nid,st:0,docs:[],arr:'',out:'',ret:'',ex:false});Object.assign(x,o)},'Enregistré');go(nid)},
 live(){const r=isoCheck($('x-n').value);hint('n',r===null?'':r?'Numéro valide.':'Le dernier chiffre ne correspond pas : vérifie le numéro.')},
 del:id&&(()=>{change(()=>{db.conts=db.conts.filter(x=>x.id!==id);db.items=db.items.filter(x=>x.cid!==id);db.mvs=db.mvs.filter(x=>x.cid!==id)},'Conteneur supprimé avec ses mouvements');go('conteneurs')})}},
item(id,cid){const i=db.items.find(x=>x.id===id)||{ty:'Véhicule',d:'',vin:'',q:1};cid=i.cid||cid;
 return{t:id?'Modifier la marchandise':'Nouvelle marchandise',fs:[f('ty','Type',i.ty,{w:'h',opts:[...new Set(['Véhicule','Colis','Pièces auto','Palette','Autre',i.ty])]}),f('q','Quantité',i.q,{w:'h',im:'numeric'}),f('d','Description',i.d,{ph:'Ex. Toyota RAV4 grise'}),f('who','Client',cli(i.kid)?.n||'',{list:db.clients.map(k=>k.n)}),f('vin','Numéro de châssis',i.vin,{hint:'Pour un véhicule, 17 signes en général.'}),...cash(i),f('done','Remis au client',i.done?'oui':'non',{opts:['non','oui']})].map(x=>x.id==='a'?{...x,l:'Prix total convenu'}:x),
 ok(v){const c=getCash(v,true);if(!/^[1-9]\d{0,5}$/.test(v.q.trim()))throw['q','Écris une quantité.'];change(()=>{const o={...c,ty:v.ty,q:+v.q,d:v.d.trim(),vin:v.vin.trim().toUpperCase(),kid:client(v.who),done:v.done==='oui'};let x=db.items.find(y=>y.id===id);if(!x)db.items.push(x={id:uid('i'),cid,ex:false});Object.assign(x,o)},'Enregistré')},
 live:cashLive,del:id&&(()=>change(()=>{db.items=db.items.filter(x=>x.id!==id)},'Marchandise supprimée'))}},
mv(t,id,cid,pre){const m=db.mvs.find(x=>x.id===id)||{cid,d:today(),...(pre||{})};
 return{t:t==='in'?'Argent reçu':'Dépense',fs:[...cash(m),...(t==='in'?[f('who','Reçu de qui ?',cli(m.kid)?.n||m.who||'',{list:db.clients.map(k=>k.n)})]:[f('k','Type de dépense',m.k||db.cfg.cats[0],{opts:[...new Set([...db.cfg.cats,...(m.k?[m.k]:[])])]})]),f('cid','Conteneur',m.cid||'',{opts:[['',t==='in'?'Aucun conteneur':'Frais généraux, sans conteneur'],...conts()]}),f('w','Détail',m.w||'',{ph:'Facultatif'}),f('d','Date',m.d,{type:'date'})],
 ok(v){const c=getCash(v);change(()=>{const o={...c,t,cid:cont(v.cid)?v.cid:'',w:v.w.trim(),d:v.d||today(),k:t==='out'?v.k:'',kid:t==='in'?client(v.who):''};let x=db.mvs.find(y=>y.id===id);if(!x)db.mvs.push(x={id:uid('m'),ex:false});Object.assign(x,o);if(pre)ui.quick=''},'Enregistré')},
 live:cashLive,del:id&&(()=>change(()=>{db.mvs=db.mvs.filter(x=>x.id!==id)},'Ligne supprimée'))}},
cli(id){const k=cli(id)||{n:'',tel:'',note:''},used=id&&(db.items.some(x=>x.kid===id)||db.mvs.some(x=>x.kid===id));
 return{t:id?'Modifier le client':'Nouveau client',fs:[f('n','Nom',k.n),f('tel','Téléphone WhatsApp',k.tel,{im:'tel',hint:'Avec l\'indicatif du pays. Un numéro guinéen à 9 chiffres reçoit +224 tout seul.'}),f('note','Note',k.note)],
 ok(v){const n=v.n.trim();if(!n)throw['n','Écris un nom.'];if(db.clients.some(x=>x.id!==id&&norm(x.n)===norm(n)))throw['n','Ce client existe déjà.'];const nid=id||uid('k');change(()=>{let x=cli(nid);if(!x)db.clients.push(x={id:nid,ex:false});Object.assign(x,{n,tel:v.tel.trim(),note:v.note.trim()})},'Enregistré');go(nid)},
 del:id&&!used&&(()=>{change(()=>{db.clients=db.clients.filter(x=>x.id!==id)},'Client supprimé');go('clients')})}},
cfg(){const c=db.cfg;return{t:'Mon entreprise',fs:[f('name','Nom',c.name),f('tel','Téléphone',c.tel,{im:'tel'}),f('fr','Franchise au port, en jours',c.franchise,{im:'numeric',hint:'Appliquée aux nouveaux conteneurs. Vérifie la durée sur l\'avis de ta compagnie.'})],ok(v){if(!v.name.trim())throw['name','Écris un nom.'];if(!/^\d{1,3}$/.test(v.fr.trim()))throw['fr','Écris un nombre de jours.'];change(()=>Object.assign(c,{name:v.name.trim(),tel:v.tel.trim(),franchise:+v.fr}),'Enregistré')}}},
lists(){const c=db.cfg,L=s=>[...new Set(s.split('\n').map(x=>x.trim()).filter(Boolean))];return{t:'Dépenses et documents',fs:[f('cats','Types de dépenses, un par ligne',c.cats.join('\n'),{area:1}),f('docs','Documents à réunir, un par ligne',c.docs.join('\n'),{area:1,hint:'Liste de départ à faire vérifier par le déclarant en douane.'})],ok(v){const a=L(v.cats),b=L(v.docs);if(!a.length)throw['cats','Garde au moins un type.'];if(!b.length)throw['docs','Garde au moins un document.'];change(()=>{c.cats=a;c.docs=b;ui.est=null},'Enregistré')}}},
msgs(){const c=db.cfg;return{t:'Messages WhatsApp',fs:[f('msgDue','Relance de paiement',c.msgDue,{area:1,hint:'Mots remplacés : {client} {conteneur} {montant} {entreprise}'}),f('msgStage','Nouvelles du conteneur',c.msgStage,{area:1,hint:'Aussi : {etape}'}),f('msgPaid','Reçu de paiement',c.msgPaid,{area:1,hint:'Aussi : {date} {reste}'})],ok(v){change(()=>{for(const k in v)c[k]=v[k].trim()||CFG[k]},'Enregistré')}}},
msg(kind,kid,cid,mid){const k=cli(kid),c=cont(cid),d=due(db,kid,cid),m=db.mvs.find(x=>x.id===mid),val={client:k.n,conteneur:c.n,entreprise:db.cfg.name,etape:STAGES[c.st].toLowerCase()+(c.st<2&&c.eta?', arrivée prévue le '+day(c.eta):''),montant:m?cur(m.a,m.c):d?cur(d.a,d.c):'',date:m?day(m.d):'',reste:!d?'prix à fixer':d.a>0?cur(d.a,d.c):'rien'};
 return{t:'Message pour '+k.n,save:'Copier',fs:[f('txt','Message',db.cfg[kind].replace(/\{(\w+)\}/g,(a,b)=>val[b]??a),{area:1,hint:k.tel?'WhatsApp s\'ouvrira sur '+k.tel+'.':'Pas de numéro : WhatsApp te demandera à qui l\'envoyer.'})],wa:k.tel,ok:v=>copy(v.txt)}},
save(){const s=JSON.stringify(db);return{t:'Copier la sauvegarde',save:'Copier',fs:[f('txt','Copie ce texte et envoie-le-toi, par exemple sur WhatsApp.',s,{area:1})],ok:async()=>{await copy(s);saved()}}},
csvtxt(){return{t:'Export pour Excel',save:'Copier',fs:[f('txt','Le téléchargement n\'est pas possible ici. Copie ce texte dans un fichier .csv.',csv(),{area:1})],ok:v=>copy(v.txt)}},
paste(){return{t:'Coller une sauvegarde',save:'Remettre',fs:[f('txt','Colle ici le texte entier. Il remplacera les données affichées.','',{area:1})],ok:v=>restore(v.txt)}}};
const restore=s=>{let x=null;try{x=clean(JSON.parse(s))}catch{}if(!x)throw['txt','Ce n\'est pas une sauvegarde complète. Reprends le texte ou le fichier entier.'];change(()=>{db=x;ui.est=null},'Sauvegarde remise')};
const copy=async t=>{try{await navigator.clipboard.writeText(t);toast('Copié')}catch{$('x-txt').select();throw['txt','Copie bloquée : garde le doigt sur le texte, puis choisis Copier.']}};
const hint=(i,t)=>{const e=$('x-'+i)?.closest('.f').querySelector('small');if(e)e.textContent=t};
function cashLive(){const c=$('x-c').value,a=num($('x-a').value,c),r=num($('x-r').value,'EUR'),w=$('x-r').closest('.f');w.hidden=c==='GNF';w.firstChild.textContent='Taux : 1 '+(c==='USD'?'$':'€')+' en GNF';hint('a',isNaN(a)?'':c==='GNF'?gnf(a):cur(a,c)+(isNaN(r)?'':' = '+gnf(a*r)))}
const wa=(tel,t)=>{let n=tel.replace(/\D/g,'').replace(/^00/,'');if(/^6\d{8}$/.test(n))n='224'+n;return 'https://wa.me/'+n+'?text='+encodeURIComponent(t)};
const open=(name,...args)=>{const s=F[name](...args);form={name,args,s};$('dt').textContent=s.t;$('fe').textContent='';
 $('ff').innerHTML=h`${s.fs.map(x=>{const id='x-'+x.id;return h`<label class="f ${x.w||''}" for="${id}">${x.l}${x.opts?h`<select id="${id}">${x.opts.map(o=>{const [a,b]=Array.isArray(o)?o:[o,o];return h`<option value="${a}" ${new H(a===x.v?'selected':'')}>${b}</option>`})}</select>`:x.area?h`<textarea id="${id}">${x.v}</textarea>`:h`<input id="${id}" type="${x.type||'text'}" value="${x.v}" inputmode="${x.im||'text'}" placeholder="${x.ph||''}" autocomplete="off" list="${x.list?id+'-l':''}">${x.list&&h`<datalist id="${id}-l">${x.list.map(o=>h`<option value="${o}">`)}</datalist>`}`}${(x.hint||x.id==='a')&&h`<small>${x.hint}</small>`}</label>`})}`;
 $('fa').innerHTML=h`<button class="p">${s.save||'Enregistrer'}</button>${'wa' in s&&h`<a class="b" id="wa" target="_blank" rel="noopener">Ouvrir WhatsApp</a>`}<button type="button" data-a="close">Annuler</button>${s.del&&h`<button type="button" class="del" data-a="del">Supprimer</button>`}`;
 live();if(!$('dlg').open)$('dlg').showModal()};
const live=()=>{form.s.live?.();if('wa' in form.s)$('wa').href=wa(form.s.wa,$('x-txt').value)};
const shut=()=>{$('dlg').close();form=null};
$('dlg').addEventListener('close',()=>{form=null});
const vals=()=>Object.fromEntries(form.s.fs.map(x=>[x.id,$('x-'+x.id).value]));
$('fm').onsubmit=async e=>{e.preventDefault();try{await form.s.ok(vals());shut()}catch(x){if(!Array.isArray(x))throw x;$('fe').textContent=x[1];$('x-'+x[0])?.focus()}};
$('fm').oninput=live;
$('fm').onchange=e=>{if(e.target.id==='x-c'){$('x-r').value=e.target.value==='GNF'?'':lastRate(e.target.value);live()}};

/* Fichiers */
const csv=()=>{const q=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};const n=x=>String(x).replace('.',',');
 return '\ufeff'+[['Date','Sens','Conteneur','Client','Type','Détail','Montant','Monnaie','Taux','Montant GNF'].map(q).join(';'),...[...db.mvs].sort(byDate).map(m=>[q(m.d),q(m.t==='in'?'Reçu':'Dépense'),q(cont(m.cid)?.n),q(cli(m.kid)?.n),q(m.k),q(m.w),n(m.a),m.c,n(m.c==='GNF'?1:m.r),n(Math.round(g(m)))].join(';'))].join('\r\n')};
let dl=null;self.claude?.use?.('downloads').then(x=>{dl=x},()=>{});
const file=async(name,data,type)=>{if(dl){await dl.save({filename:name,data:new Blob([data],{type})});return true}if(framed)return false;
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);return true};
const saved=()=>{db.cfg.saved=today();store();draw()};

const A={add(){const c=cont(location.hash.slice(1));$('dt').textContent='Que veux-tu noter ?';form={name:'',s:{fs:[],ok(){}}};$('fe').textContent='';$('ff').innerHTML='';$('fa').innerHTML=h`<div class="btns eq" style="width:100%;margin:0"><button type="button" class="p" data-a="in">Argent reçu</button><button type="button" class="p" data-a="out">Dépense</button></div><button type="button" data-a="newc">Conteneur</button><button type="button" data-a="newk">Client</button>${c&&h`<button type="button" data-a="newi">Marchandise</button>`}<button type="button" data-a="close">Annuler</button>`;$('dlg').showModal()},
 in:()=>open('mv','in','',cont(location.hash.slice(1))?.id||''),out:()=>open('mv','out','',cont(location.hash.slice(1))?.id||''),
 newc:()=>open('cont'),editc:()=>open('cont',location.hash.slice(1)),newk:()=>open('cli'),editk:()=>open('cli',location.hash.slice(1)),newi:()=>open('item','',location.hash.slice(1)),
 item:b=>open('item',b.dataset.i),mv:b=>{const m=db.mvs.find(x=>x.id===b.dataset.i);open('mv',m.t,m.id)},
 msg:b=>open('msg',b.dataset.k,b.dataset.i,b.dataset.c,b.dataset.m),cfg:()=>open('cfg'),lists:()=>open('lists'),msgs:()=>open('msgs'),paste:()=>open('paste'),
 close:shut,del(){const d=form.s.del;shut();d()},f(b){ui.f=b.dataset.i;draw()},per(b){ui.per=b.dataset.i;draw()},more(){ui.more=true;draw()},print:()=>print(),
 st(b){const c=cont(location.hash.slice(1)),s=+b.dataset.i;if(s!==c.st)change(()=>setStage(c,s,today()),'Étape : '+STAGES[s])},ret(){const c=cont(location.hash.slice(1));change(()=>{c.ret=today()},'Retour noté')},
 undo(){if(old){db=clean(JSON.parse(old));old=null;store();draw()}$('toast').hidden=true},
 clear(){change(()=>{db.items=db.items.filter(x=>!x.ex&&!cont(x.cid)?.ex);db.mvs=db.mvs.filter(x=>!x.ex&&!cont(x.cid)?.ex);db.conts=db.conts.filter(x=>!x.ex);db.clients=db.clients.filter(k=>!k.ex||db.items.some(x=>x.kid===k.id)||db.mvs.some(x=>x.kid===k.id));for(const k of db.clients)k.ex=false;ui.est=null},'Exemples effacés')},
 async save(){try{if(await file('quai224-'+today()+'.json',JSON.stringify(db),'application/json')){saved();toast('Sauvegarde créée')}else open('save')}catch{open('save')}},
 async csv(){try{if(!await file('quai224-mouvements-'+today()+'.csv',csv(),'text/csv'))open('csvtxt')}catch{open('csvtxt')}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a])A[b.dataset.a](b)});
main.addEventListener('submit',e=>{e.preventDefault();const p=parse(db,ui.quick);if(!ui.quick.trim())return $('qi').focus();open('mv',p.t,'',p.cid,p);if(isNaN(p.a))$('fe').textContent='Je n\'ai pas trouvé le montant : écris-le ici.'});
main.addEventListener('input',e=>{const t=e.target;if(t.id==='qi')ui.quick=t.value;else if(t.id==='q'){ui.q=t.value;draw()}else if(t.id==='kq'){ui.kq=t.value;draw()}
 else if(t.dataset.e){ui.est.v[t.dataset.e]=t.value;estim()}else if(t.id==='eq'){ui.est.q=t.value;estim()}else if(t.id==='ep'){ui.est.p=t.value;estim()}});
main.addEventListener('change',async e=>{const t=e.target;if(t.dataset.d!=null&&t.type==='checkbox'){const c=cont(location.hash.slice(1)),d=t.dataset.d;change(()=>{c.docs=t.checked?[...c.docs,d]:c.docs.filter(x=>x!==d)})}
 if(t.id==='file'&&t.files[0]){try{restore(await t.files[0].text())}catch(x){toast(Array.isArray(x)?x[1]:'Fichier illisible')}t.value=''}});
addEventListener('hashchange',()=>{if($('dlg').open)shut();draw()});
addEventListener('storage',e=>{if(e.key===KEY){const l=read();if(l){db=l;old=null;draw()}}});
matchMedia('(min-width:900px)').addEventListener('change',draw);

// Si la page est mise à jour pendant une saisie, on rouvre le formulaire avec ce qui était tapé.
const hot=self.claude?.hot;hot?.snapshot?.(()=>({ui,form:form?.name&&!['save','csvtxt'].includes(form.name)?{name:form.name,args:form.args,v:vals()}:null}));
const start=d=>{if(d?.ui)ui={...ui,...d.ui};draw();if(d?.form&&F[d.form.name])try{open(d.form.name,...d.form.args);for(const k in d.form.v)if($('x-'+k))$('x-'+k).value=d.form.v[k];live()}catch{if(form)shut()}};
hot?.ready?hot.ready(start):start(hot?.data);
if(!framed&&'serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.storage?.persist?.()}
}
