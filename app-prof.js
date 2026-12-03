/* app-prof.js — version professeur de « Lancers EPS » (intégrée à MesAppsEPS Prof, identifiant d'application : "lancers") */
const APP_ID='lancers';
const ELEVE_URL='https://vinztoc.github.io/Lancers_EPS_Eleves/'; // adresse de la version élève (à adapter si besoin)
const $=s=>document.querySelector(s),esc=LS.esc,cp=LANCERS.cp;
document.getElementById('ver').textContent=APP_VERSION;
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button,.tab').forEach(x=>x.classList.remove('act'));b.classList.add('act');$('#'+b.dataset.t).classList.add('act');if(b.dataset.t==='t2')bilan();if(b.dataset.t==='t3')shareRender()});

/* ───── Barèmes : défaut + personnalisation (localStorage, via lancers-store.js) ───── */
let BAR=LSTORE.charger(),draft=cp(BAR);
const DEF=LANCERS.defaut();
const pure=(b,ep)=>LSTORE.sig(b[ep]);
const isCustom=ep=>LSTORE.isCustom(BAR,ep);
const sauver=()=>LSTORE.sauver(BAR);

/* ───── Élèves (base partagée MesAppsEPS Prof) ───── */
let L=[],cur=null;
async function elevesRefresh(){
 try{L=(await EPS.all()).sort((a,b)=>(a.nom+a.prenom).localeCompare(b.nom+b.prenom,'fr'))}catch(e){L=[]}
 const cl=[...new Set(L.map(e=>e.classe))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
 const sel=$('#fc').value;
 for(const id of['#fc','#bc'])$(id).innerHTML='<option value="">Toutes les classes</option>'+cl.map(c=>`<option ${c===sel&&id==='#fc'?'selected':''}>${esc(c)}</option>`).join('');
 listeEleves();
 $('#eInfo').textContent=L.length?`${L.length} élèves dans MesAppsEPS Prof.`:'Aucune liste d’élèves sur cet appareil : charge le fichier .xlsx (ou le .csv Pronote), ou ouvre d’abord le portail MesAppsEPS Prof dans ce navigateur.';
}
function listeEleves(){const c=$('#fc').value,keep=$('#fe').value;
 const r=L.filter(e=>!c||e.classe===c);
 $('#fe').innerHTML='<option value="">— Choisir —</option>'+r.map(e=>`<option value="${esc(e.id)}" ${e.id===keep?'selected':''}>${esc(e.nom.toUpperCase())} ${esc(e.prenom)}${c?'':' ('+esc(e.classe)+')'}</option>`).join('');
 cur=L.find(e=>e.id===$('#fe').value)||null}
$('#fc').onchange=()=>{$('#fe').value='';listeEleves()};
/* La catégorie (Filles/Garçons) suit le sexe de l'élève lu dans Pronote via MesAppsEPS Prof (eps-core v2.4) ; elle reste modifiable à la main. */
function appliquerSexe(){try{if(!cur||(cur.sexe!=='F'&&cur.sexe!=='M'))return '';const sx=cur.sexe==='F'?'F':'G';saisie.state.sx=sx;saisie.refresh();return sx}catch(e){return ''}}
$('#fe').onchange=()=>{cur=L.find(e=>e.id===$('#fe').value)||null;const sx=appliquerSexe();$('#eMsg').className='rgpd ok';$('#eMsg').textContent=cur?(sx?'Catégorie réglée sur '+LS.SX[sx]+' (sexe issu de Pronote).':'⚠ Sexe non renseigné pour cet élève : choisis la catégorie à la main (ou réimporte le CSV Pronote dans MesAppsEPS Prof).'):''};
async function importer(f,msgEl){const m=$(msgEl);try{const r=await EPS.importFile(f);m.className='rgpd ok';m.style.fontWeight='700';
  m.textContent=`✅ ${r.add} ajouté(s), ${r.upd} mis à jour.`+(r.apps?` ${r.apps} feuille(s) d’application intégrée(s).`:'')+(r.ign?` ${r.ign} ligne(s) ignorée(s) (élève absent de la liste).`:'');
  await elevesRefresh();bilan()}catch(e){m.className='rgpd ko';m.textContent='❌ '+(e&&e.message||e)}}
$('#fileList').onchange=e=>{const f=e.target.files[0];if(f)importer(f,'#eMsg');e.target.value=''};
$('#fileImp').onchange=e=>{const f=e.target.files[0];if(f)importer(f,'#bMsg');e.target.value=''};

/* ───── Saisie (module partagé) ───── */
const saisie=LS.mount($('#saisie'),{
 getBaremes:()=>BAR,isCustom,source:ep=>BAR[ep].source||null,
 provMsg:'⚠ Barème provisoire (copie du barème javelot) : saisis le barème officiel de cette épreuve dans l’onglet « Barème ».',
 getWho:()=>cur?{nom:cur.nom.toUpperCase()+' '+cur.prenom,classe:cur.classe,ok:true}:{nom:'',classe:'',ok:false,msg:'Sélectionne d’abord un élève (classe puis élève) pour enregistrer dans MesAppsEPS Prof.'},
 saveLabel:'💾 Enregistrer dans MesAppsEPS Prof',
 onSave:async l=>{await EPS.addLigne(APP_ID,cur.id,l);return `✅ Enregistré pour ${cur.nom.toUpperCase()} ${cur.prenom} (${l['Épreuve']}, ${LS.fmt(l.Note_totale,1)}/20).`}
});

/* ───── Bilan par classe ───── */
async function bilan(){
 await elevesRefresh();const c=$('#bc').value,ep=$('#be').value,rows=[];
 for(const e of L){if(c&&e.classe!==c)continue;const d=(e.ext||{})[APP_ID],ls=d&&Array.isArray(d.lignes)?d.lignes:[];
  for(const l of ls){if(ep&&l['Épreuve']!==ep)continue;rows.push({e,l})}}
 rows.sort((a,b)=>(a.e.classe||'').localeCompare(b.e.classe||'','fr',{numeric:true})||(a.e.nom+a.e.prenom).localeCompare(b.e.nom+b.e.prenom,'fr')||String(a.l.Date).localeCompare(String(b.l.Date)));
 let h='',g=null;
 for(const{e,l}of rows){if(!c&&e.classe!==g){g=e.classe;h+=`<tr class="gp"><td colspan="8">${esc(g||'Sans classe')}</td></tr>`}
  h+=`<tr><td class="nm">${esc(e.nom.toUpperCase())} ${esc(e.prenom)}</td><td>${esc(String(l.Date||'').split('-').reverse().join('/'))}</td><td>${esc(l['Épreuve'])}</td><td>${esc(l['Catégorie']||'')}</td><td>${LS.fmt(l.Meilleur_m)}</td><td>${LS.fmt(l.M3_m)}</td><td>${l['Prévision_m']!=null?LS.fmt(l['Prévision_m']):'–'}</td><td><b>${LS.fmt(l.Note_totale,1)}</b></td></tr>`}
 $('#bTb').innerHTML=h||'<tr><td colspan="8">Aucune saisie pour le moment.</td></tr>';
 const notes=rows.map(r=>+r.l.Note_totale).filter(isFinite);
 $('#bSum').textContent=rows.length?`${rows.length} saisie(s) · ${new Set(rows.map(r=>r.e.id)).size} élève(s) · moyenne ${LS.fmt(notes.reduce((s,v)=>s+v,0)/(notes.length||1),1)} / 20`:'';
}
$('#bc').onchange=$('#be').onchange=bilan;
async function exporter(opts,nom){const m=$('#bMsg');try{EPS.downloadXLSX(await EPS.exportXLSX(opts),nom+new Date().toISOString().slice(0,10)+'.xlsx');m.className='rgpd ok';m.textContent='✅ Fichier exporté.'}catch(e){m.className='rgpd ko';m.textContent='❌ '+(e&&e.message||e)}}
$('#expAll').onclick=()=>exporter(null,'Mes_Apps_EPS_');
$('#expMe').onclick=()=>exporter({apps:[APP_ID]},'Lancers_');

/* ───── Éditeur de barème ───── */
const rowsOf=k=>{const B=draft[$('#bEp').value];return k==='prev'?B.prevision:B.bareme[$('#bSx').value][k]};
function tbl(k,titre,col1,rows){return `<div class="bt"><h3>${titre}</h3><table><tr><th>${col1}</th><th>Note</th><th></th></tr>`
 +rows.map((r,i)=>`<tr><td><input inputmode="decimal" data-k="${k}" data-i="${i}" data-c="0" value="${r[0]}"></td><td><input inputmode="decimal" data-k="${k}" data-i="${i}" data-c="1" value="${r[1]}"></td><td><button class="del" data-del="${k}" data-i="${i}" title="Supprimer">✕</button></td></tr>`).join('')
 +`</table><div class="row" style="margin-top:6px"><button class="btn r" data-add="${k}">+ Ajouter une ligne</button></div></div>`}
function renderBar(){const ep=$('#bEp').value,B=draft[ep],sx=$('#bSx').value,md=LSTORE.mdObj(B),col=m=>m==='lin'?'Distance (m)':'Distance ≥ (m)',tm=m=>m==='lin'?' · progressif':'';
 const src=B.source?`<p class="rgpd ok" style="margin:0 0 4px">🔁 Barème issu de MultiConvert : « ${esc(B.source.nom)} » (${B.source.cible==='best'?'meilleur lancer':B.source.cible==='m3'?'moyenne M3':'meilleur lancer et M3'}). Modifiable ci-dessous.</p>`:'';
 $('#bTables').innerHTML=src+tbl('best','Meilleure performance – note /8'+tm(md.best),col(md.best),B.bareme[sx].best)+tbl('m3','Moyenne des 3 meilleurs (M3) – note /8'+tm(md.m3),col(md.m3),B.bareme[sx].m3)+tbl('prev','Justesse de la prévision – note /4 (commun filles/garçons)','Écart ≥ (m)',B.prevision);
 const p=B.provisoire&&pure(draft,ep)===pure(DEF,ep);$('#bProv').hidden=!p;$('#bProv').textContent=p?'⚠ Barème provisoire : copie du javelot. Remplace-le par le barème officiel de cette épreuve puis enregistre.':''}
$('#bEp').onchange=$('#bSx').onchange=renderBar;
$('#bTables').addEventListener('input',e=>{const t=e.target;if(!t.dataset.k)return;const v=parseFloat(String(t.value).replace(',','.'));rowsOf(t.dataset.k)[+t.dataset.i][+t.dataset.c]=isFinite(v)?v:NaN});
$('#bTables').addEventListener('click',e=>{const d=e.target.closest('[data-del]'),a=e.target.closest('[data-add]');
 if(d){rowsOf(d.dataset.del).splice(+d.dataset.i,1);renderBar()}
 if(a){const r=rowsOf(a.dataset.add),l=r[r.length-1];r.push(l?[l[0],l[1]]:[0,0]);renderBar()}});
function normaliser(b){for(const ep of LANCERS.EPREUVES){const B=b[ep];for(const sx of['F','G'])for(const k of['best','m3'])B.bareme[sx][k].sort((x,y)=>x[0]-y[0]);B.prevision.sort((x,y)=>y[0]-x[0])}}
function msg2(t,ok){const m=$('#bMsg2');m.className='rgpd '+(ok?'ok':'ko');m.textContent=t}
$('#bSave').onclick=()=>{const d=cp(draft);normaliser(d);const err=LANCERS.verifier(d);
 if(err.length)return msg2('❌ '+err.slice(0,3).join(' · ')+(err.length>3?` (+${err.length-3} autre(s))`:''),false);
 for(const ep of LANCERS.EPREUVES)if(pure(d,ep)!==pure(BAR,ep))d[ep].provisoire=false;
 BAR=d;draft=cp(BAR);const ok=sauver();renderBar();saisie.refresh();shareRender();
 msg2(ok?'✅ Barème enregistré sur cet appareil.':'⚠ Barème appliqué mais non conservé : le stockage du navigateur est indisponible. Pense à l’exporter (.json).',ok)};
$('#bReset').onclick=()=>{const ep=$('#bEp').value;if(!confirm('Revenir au barème par défaut pour cette épreuve ?'))return;draft[ep]=cp(DEF[ep]);renderBar();msg2('Barème par défaut chargé : clique sur « Enregistrer le barème » pour l’appliquer.',true)};
$('#bCopyGo').onclick=()=>{const s=$('#bCopy').value,ep=$('#bEp').value;if(!s)return msg2('Choisis l’épreuve source.',false);if(s===ep)return msg2('Source et destination identiques.',false);
 draft[ep].bareme=cp(draft[s].bareme);draft[ep].prevision=cp(draft[s].prevision);draft[ep].modes=LSTORE.mdObj(draft[s]);draft[ep].source=draft[s].source?cp(draft[s].source):null;renderBar();msg2('Barème copié : adapte les seuils puis enregistre.',true)};
$('#bExp').onclick=()=>{const d=cp(draft);normaliser(d);const o={};for(const ep of LANCERS.EPREUVES)o[ep]={bareme:d[ep].bareme,prevision:d[ep].prevision,modes:LSTORE.mdObj(d[ep]),source:d[ep].source||null};
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:'application/json'}));a.download='Lancers_bareme_'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$('#bImp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const s=JSON.parse(await f.text()),d=cp(draft);let n=0;
  for(const ep of LANCERS.EPREUVES)if(s[ep]&&s[ep].bareme&&s[ep].prevision){d[ep].bareme=s[ep].bareme;d[ep].prevision=s[ep].prevision;d[ep].modes=LSTORE.mdObj(s[ep]);d[ep].source=s[ep].source&&typeof s[ep].source==='object'?s[ep].source:null;n++}
  if(!n)throw new Error('aucun barème reconnu dans ce fichier');normaliser(d);const err=LANCERS.verifier(d);if(err.length)throw new Error(err[0]);
  draft=d;renderBar();msg2(`✅ ${n} barème(s) chargé(s) : clique sur « Enregistrer le barème » pour les appliquer.`,true)}catch(x){msg2('❌ Fichier invalide : '+(x&&x.message||x),false)}};

/* ───── Import d'un barème MultiConvert (fichier .json téléchargé depuis la bibliothèque Vinz'Neuron) ───── */
let MCI=[];
function mcMsg(t,ok){const m=$('#mcMsg');m.className='rgpd '+(ok?'ok':'ko');m.textContent=t}
function mcSel(){const r=document.querySelector('input[name=mcSel]:checked'),a=r?MCI[+r.value]:null;$('#mcApply').hidden=!a;
 if(a)$('#mcInfo').textContent=`Les notes sur ${a.sur} seront ramenées sur 8.`+(a.sexe?'':' La même table servira aux filles et aux garçons.')+(a.infos.length?' À noter : '+a.infos.join(' ; ')+'.':'')}
function mcRender(){
 $('#mcList').innerHTML=MCI.map((a,i)=>`<label class="mcItem ${a.ok?'':'off'}"><input type="radio" name="mcSel" value="${i}" ${a.ok?'':'disabled'}><span>${esc(a.nom)}`
  +(a.desc?`<small>${esc(a.desc)}</small>`:'')
  +(a.ok?`<small>Distance → note /${a.sur} · ${a.mode==='lin'?'progressif':'par paliers'} · ${a.sexe?'filles / garçons':'table unique'}</small>`:`<small class="why">Non utilisable : ${esc(a.raisons.join(' ; '))}</small>`)+`</span></label>`).join('');
 const r=document.querySelector('input[name=mcSel]:not(:disabled)');if(r)r.checked=true;mcSel()}
$('#mcList').addEventListener('change',mcSel);
$('#mcFile').onchange=async e=>{const fs=[...e.target.files];e.target.value='';MCI=[];const err=[];
 for(const f of fs){let t='';try{t=await f.text()}catch(x){err.push(f.name+' : lecture impossible');continue}
  const r=MCIMPORT.lire(t,f.name);if(r.erreur)err.push(f.name+' : '+r.erreur);else MCI.push(...r.items)}
 mcRender();const ok=MCI.filter(a=>a.ok).length;
 if(!MCI.length)mcMsg('❌ '+(err.join(' · ')||'Aucun fichier choisi.'),false);
 else if(!ok)mcMsg('Aucun de ces modèles ne peut servir de barème de lancer (raisons ci-dessous).'+(err.length?' ⚠ '+err.join(' · '):''),false);
 else mcMsg(`${ok} barème(s) utilisable(s) sur ${MCI.length}.`+(err.length?' ⚠ '+err.join(' · '):''),true)};
$('#mcGo').onclick=()=>{const r=document.querySelector('input[name=mcSel]:checked');if(!r)return;const a=MCI[+r.value],ep=$('#mcEp').value;
 const d=cp(draft);MCIMPORT.appliquer(d,ep,a,$('#mcCible').value);normaliser(d);const err=LANCERS.verifier(d);
 if(err.length)return mcMsg('❌ Barème inutilisable : '+err.slice(0,2).join(' · '),false);
 draft=d;$('#bEp').value=ep;renderBar();
 mcMsg(`✅ « ${a.nom} » chargé dans l’éditeur (${d[ep].nom}). Vérifie les seuils, puis clique sur « Enregistrer le barème ».`,true);
 $('#bEp').scrollIntoView({behavior:'smooth',block:'center'})};

/* ───── Partage du barème avec l'app élève par QR code (même procédure que CréaTournoi) ───── */
const shareSel=()=>[...document.querySelectorAll('#shEps input:checked')].map(i=>i.value);
let shSig={};
function shareRender(){const prev=new Set(shareSel()),first=!document.querySelector('#shEps input');
 /* une épreuve dont le barème vient de changer (enregistrement, import, retour au défaut) est cochée d'office : c'est ce qu'on veut en général envoyer aux élèves */
 $('#shEps').innerHTML=LANCERS.EPREUVES.map(ep=>{const B=BAR[ep],c=isCustom(ep),sg=pure(BAR,ep),chg=shSig[ep]!==undefined&&shSig[ep]!==sg,ck=first?c:(prev.has(ep)||chg);shSig[ep]=sg;
  return `<label class="mcItem"><input type="checkbox" value="${ep}" ${ck?'checked':''}><span>${B.emoji} ${esc(B.nom)}<small>${c?(B.source?'barème personnalisé · MultiConvert « '+esc(B.source.nom)+' »':'barème personnalisé'):'barème par défaut'+(B.provisoire?' (provisoire)':'')}</small></span></label>`}).join('');
 shareInfo()}
function shareInfo(){const eps=shareSel(),el=$('#shInfo'),go=$('#shQR');
 const nonEnreg=LANCERS.EPREUVES.filter(ep=>eps.includes(ep)&&pure(draft,ep)!==pure(BAR,ep));
 if(!eps.length){el.className='rgpd';el.textContent='Coche au moins une épreuve.';go.disabled=true;return}
 const n=LSTORE.exporter(BAR,eps).length;go.disabled=n>2800;
 el.className='rgpd'+(n>2000||nonEnreg.length?' ko':'');
 el.textContent=(n>2800?'Trop volumineux pour un seul QR : envoie les épreuves une par une. ':n>2000?'QR trop dense : la lecture risque d’échouer sur un téléphone. Envoie une ou deux épreuves à la fois. ':n>1500?'QR dense : affiche-le en grand (plein écran, vidéoprojecteur). ':'QR simple à scanner. ')+`(${n} caractères)`+(nonEnreg.length?' ⚠ Des modifications non enregistrées ne sont pas incluses : clique d’abord sur « Enregistrer le barème ».':'')}
$('#shEps').addEventListener('change',shareInfo);
function showQR(titre,sous,txt){let svg;try{svg=QRT.svg(txt)}catch(e){return msg2('❌ QR impossible : contenu trop volumineux.',false)}
 const code=QRT.pack(txt),ov=document.createElement('div');ov.className='qr-ov';
 ov.innerHTML=`<div class="qr-box"><h3>${esc(titre)}</h3><p style="margin:0;color:#333">${esc(sous)}</p><div class="qrbig">${svg}</div>
  <details><summary>Code texte (si l’élève n’a pas de caméra)</summary><div class="code">${esc(code)}</div><div class="qr-row" style="margin-top:8px"><button class="btn" data-q="copy">Copier le code</button></div></details>
  <button class="btn b" data-q="close">Fermer</button></div>`;
 document.body.appendChild(ov);
 ov.addEventListener('click',async e=>{const b=e.target.closest('[data-q]');if(e.target===ov||(b&&b.dataset.q==='close'))return ov.remove();
  if(b&&b.dataset.q==='copy'){try{await navigator.clipboard.writeText(code);b.textContent='✅ Copié'}catch(x){b.textContent='Copie impossible : sélectionne le code'}}})}
$('#shQR').onclick=()=>{const eps=shareSel();if(!eps.length)return;
 const noms=eps.map(ep=>BAR[ep].nom).join(', ');showQR('Barème : '+noms,'L’élève ouvre son application LancerPerf → « Scanner le QR du professeur ».',LSTORE.exporter(BAR,eps))};
$('#shApp').onclick=()=>showQR('Application élève','Les élèves scannent ce QR avec l’appareil photo pour ouvrir et installer l’application.',ELEVE_URL);

renderBar();elevesRefresh();shareRender();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
