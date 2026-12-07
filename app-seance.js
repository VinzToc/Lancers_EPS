/* app-seance.js — version professeur : (1) récupération par QR code du bilan de séance des élèves (performances + prévision),
   (2) envoi des résultats d'une séance dans SuiviProf (colonne « Lancers » : M3, prévision, écart, note), à la manière de CréaTournoi.
   Utilise les variables de app-prof.js (BAR, isCustom, bilan, L…). */
const SPK='SuiviProfEPS_carnet_v1';
const frD=d=>String(d||'').split('-').reverse().join('/');
const nrm=BILAN.norm;
const grpOf=e=>(Array.isArray(e.groupes)?e.groupes:String(e.groupes??'').split('|')).map(x=>String(x).trim()).filter(Boolean);
const inCl=(e,cl)=>e.classe===cl||grpOf(e).includes(cl);
const RECU=[];
const libBareme=ep=>isCustom(ep)?(BAR[ep].source&&BAR[ep].source.nom?'MultiConvert : '+String(BAR[ep].source.nom).slice(0,60):'personnalisé'):(BAR[ep].provisoire?'provisoire':'défaut');
function sMsg(id,t,ok){const m=$(id);m.className='rgpd '+(ok?'ok':'ko');m.textContent=t}
function modal(html,bind){const ov=document.createElement('div');ov.className='qr-ov';ov.innerHTML=`<div class="qr-box" style="max-width:520px">${html}</div>`;document.body.appendChild(ov);
 ov.addEventListener('click',e=>{if(e.target===ov)ov.remove()});ov.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>ov.remove());bind&&bind(ov);return ov}

/* ───── 1. Bilan élève par QR ───── */
function trouver(E,b){const k1=nrm(b.prenom+' '+b.nom),k2=nrm(b.nom+' '+b.prenom);
 const c=E.filter(e=>{const a=nrm(e.prenom+' '+e.nom),z=nrm(e.nom+' '+e.prenom);return a===k1||a===k2||z===k1||z===k2});
 return c.find(e=>nrm(e.classe)===nrm(b.classe))||c[0]||null}
function recuListe(){$('#qrList').innerHTML=RECU.length?`<div class="wrap"><table><thead><tr><th>Élève</th><th>Épreuve</th><th>M3</th><th>Prévu</th><th>Écart</th><th>Note</th></tr></thead><tbody>${RECU.map(r=>`<tr><td class="nm">${esc(r.nom)}</td><td>${esc(r.ep)}</td><td>${LS.fmt(r.m3)}</td><td>${r.prev?LS.fmt(r.prev):'–'}</td><td>${r.ecart!=null?(r.ecart>0?'+':'')+LS.fmt(r.ecart):'–'}</td><td><b>${LS.fmt(r.note,1)}</b></td></tr>`).join('')}</tbody></table></div>`:''}
async function bilanRecu(txt){
 let b;try{b=BILAN.decoder(txt)}catch(e){return sMsg('#qrMsg','❌ '+e.message,false)}
 await elevesRefresh();const e=trouver(L,b),items=b.items.map(it=>({it,l:BILAN.ligne(it,b.date,BAR,libBareme(it.ep))})).filter(x=>x.l);
 const nm=`${b.nom.toUpperCase()} ${b.prenom}`;
 modal(`<h3>${esc(nm)}${b.classe?' · '+esc(b.classe):''}</h3><p style="margin:0;color:#333">Séance du ${esc(frD(b.date))}</p>
  ${e?`<p class="rgpd ok" style="margin:6px 0">✅ Élève reconnu dans la base${e.classe?' ('+esc(e.classe)+')':''}.</p>`:`<p class="rgpd ko" style="margin:6px 0">⚠ Élève absent de la base : il sera ajouté${b.classe?' dans la classe '+esc(b.classe):''}.</p>`}
  <div class="wrap"><table><thead><tr><th>Épreuve</th><th>M3</th><th>Prévu</th><th>Écart</th><th>Note /20</th></tr></thead><tbody>${items.map(({l})=>`<tr><td>${esc(l['Épreuve'])}<br><small>${esc(l['Catégorie'])}</small></td><td>${LS.fmt(l.M3_m)}</td><td>${l['Prévision_m']?LS.fmt(l['Prévision_m']):'–'}</td><td>${l['Écart_m']!=null?LS.fmt(l['Écart_m']):'–'}</td><td><b>${LS.fmt(l.Note_totale,1)}</b></td></tr>`).join('')}</tbody></table></div>
  <p class="rgpd" style="margin:4px 0">Notes recalculées avec <b>ton</b> barème.</p>
  <div class="row"><button class="btn g" data-s="1">✅ Enregistrer et scanner le suivant</button><button class="btn b" data-s="0">Enregistrer</button><button class="btn r" data-x>Annuler</button></div>`,ov=>{
  ov.querySelectorAll('[data-s]').forEach(btn=>btn.onclick=async()=>{
   try{let el=e;if(!el)el=await EPS.putEleve({nom:b.nom,prenom:b.prenom,classe:b.classe,sexe:b.sexe});
    for(const{l,it}of items){await EPS.addLigne(APP_ID,el.id,l);const sg=l['Prévision_m']?Math.round((l.M3_m-l['Prévision_m'])*100)/100:null;
     RECU.unshift({nom:nm,ep:l['Épreuve'],m3:l.M3_m,prev:l['Prévision_m']||0,ecart:sg,note:l.Note_totale})}
    ov.remove();recuListe();sMsg('#qrMsg',`✅ Bilan de ${nm} enregistré (${items.length} épreuve${items.length>1?'s':''}).`,true);bilan();spInit();
    if(btn.dataset.s==='1')scanSuivant()}catch(x){sMsg('#qrMsg','❌ '+(x&&x.message||x),false)}})})}
function scanSuivant(){QRT.scan('Scanner le bilan d’un élève',bilanRecu)}
$('#qrScan').onclick=scanSuivant;

/* ───── 2. Envoi dans SuiviProf ───── */
const spOf=(l)=>{const m3=+l.M3_m,p=l['Prévision_m']!=null?+l['Prévision_m']:null;return{m:m3,p,e:p?Math.round((m3-p)*100)/100:null,n:+l.Note_totale,b:+l.Meilleur_m}};
async function spData(){await elevesRefresh();const out=[];for(const e of L){const ls=((e.ext||{})[APP_ID]||{}).lignes||[];for(const l of ls)out.push({e,l})}return out}
async function spInit(){const D=await spData(),dates=[...new Set(D.map(x=>String(x.l.Date)))].sort().reverse(),sel=$('#spDate'),old=sel.value;
 sel.innerHTML=dates.map(d=>`<option value="${esc(d)}">${esc(frD(d))}</option>`).join('')||'<option value="">—</option>';if(dates.includes(old))sel.value=old;spEps()}
async function spEps(){const D=await spData(),d=$('#spDate').value,eps=[...new Set(D.filter(x=>String(x.l.Date)===d).map(x=>x.l['Épreuve']))],sel=$('#spEp'),old=sel.value;
 sel.innerHTML=eps.map(x=>`<option>${esc(x)}</option>`).join('')||'<option value="">—</option>';if(eps.includes(old))sel.value=old;
 const n=D.filter(x=>String(x.l.Date)===d&&x.l['Épreuve']===sel.value).length;$('#spInfo').textContent=n?`${n} élève(s) avec une saisie ce jour-là.`:'Aucune saisie.';$('#spGo').disabled=!n}
$('#spDate').onchange=spEps;
function lireCarnet(){try{return JSON.parse(localStorage.getItem(SPK)||'null')}catch(e){return null}}
/* Ouverture depuis SuiviProf (« + » → Bilan d'application) : ?sp={"cl":classe,"sid":séance} → onglet Bilan, classe et séance présélectionnées */
const SPQ=(()=>{try{return JSON.parse(new URLSearchParams(location.search).get('sp')||'null')}catch(e){return null}})();
if(SPQ)addEventListener('load',()=>setTimeout(()=>{document.querySelector('nav button[data-t=t2]')?.click();const c=$('#spGo').closest('.card');c.scrollIntoView({behavior:'smooth',block:'center'});c.style.outline='3px solid #1f9d55';c.style.outlineOffset='3px'},700));
$('#spGo').onclick=async()=>{const date=$('#spDate').value,epn=$('#spEp').value;if(!date||!epn)return;
 const K=lireCarnet();if(!K||!K.classes||!Object.keys(K.classes).length)return modal(`<h3>SuiviProf introuvable</h3><p style="color:#333">Aucun carnet SuiviProf sur cet appareil. Ouvre <b>SuiviProf</b> depuis Mes Apps EPS dans ce navigateur, crée la classe et ses séances, puis reviens ici.</p><button class="btn b" data-x>Fermer</button>`);
 const D=(await spData()).filter(x=>String(x.l.Date)===date&&x.l['Épreuve']===epn),cls=Object.keys(K.classes).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
 const fit=cl=>D.filter(x=>inCl(x.e,cl)).length;let best=cls[0],bs=-1;cls.forEach(c=>{const v=fit(c);if(v>bs){bs=v;best=c}});if(SPQ&&cls.includes(SPQ.cl))best=SPQ.cl;
 const seances=cl=>(K.classes[cl].cycles||[]).flatMap(c=>(c.seances||[]).filter(x=>!x.annulee).map(x=>({c,x}))).sort((a,b)=>String(a.x.date).localeCompare(String(b.x.date)));
 const exist=cl=>{for(const c of K.classes[cl].cycles||[])for(const x of c.seances||[])for(const col of x.cols||[])if(col.type==='lancers'&&col.o&&col.o.ep===epn&&col.o.date===date)return{c,x,col};return null};
 modal(`<h3>Envoyer dans SuiviProf</h3><p style="margin:0;color:#333;font-size:.9rem">Colonne « ${esc(epn)} » du ${esc(frD(date))} : M3, projet (prévision), écart avec le projet et note /20. Colonne informative, hors moyennes.</p>
  <label>Classe<select id="spcl">${cls.map(c=>`<option ${c===best?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
  <label>Séance<select id="spse"></select></label><div id="spi" class="rgpd"></div>
  <div class="row"><button class="btn g" id="spok">Envoyer</button><button class="btn r" data-x>Annuler</button></div>`,ov=>{
  const upd=()=>{const cl=ov.querySelector('#spcl').value,L2=seances(cl),ex=exist(cl),pre=ex?ex.x.id:SPQ&&SPQ.cl===cl&&L2.some(o=>o.x.id===SPQ.sid)?SPQ.sid:(L2.find(o=>o.x.date===date)||{}).x?.id;
   ov.querySelector('#spse').innerHTML=L2.length?L2.map(o=>`<option value="${esc(o.x.id)}" ${o.x.id===pre?'selected':''}>${esc(frD(o.x.date))}${o.x.titre?' · '+esc(o.x.titre):''} · ${esc(o.c.nom||'')}</option>`).join(''):'<option value="">Aucune séance dans cette classe</option>';
   const n=fit(cl);ov.querySelector('#spi').className='rgpd '+(n?'ok':'ko');
   ov.querySelector('#spi').textContent=(ex?'Cette colonne existe déjà (séance du '+frD(ex.x.date)+') : elle sera mise à jour. ':!L2.some(o=>o.x.date===date)?'Aucune séance le '+frD(date)+' dans cette classe : choisis la séance. ':'')+`${n} élève(s) de ${cl} avec une saisie.`};
  ov.querySelector('#spcl').onchange=upd;upd();
  ov.querySelector('#spok').onclick=()=>{const cl=ov.querySelector('#spcl').value,sid=ov.querySelector('#spse').value;if(!sid)return;
   const K2=lireCarnet();if(!K2||!K2.classes[cl])return;let c,col;const ex=(()=>{for(const cc of K2.classes[cl].cycles||[])for(const x of cc.seances||[])for(const k of x.cols||[])if(k.type==='lancers'&&k.o&&k.o.ep===epn&&k.o.date===date)return{cc,k};return null})();
   if(ex){c=ex.cc;col=ex.k}else{for(const cc of K2.classes[cl].cycles||[]){const x=(cc.seances||[]).find(z=>z.id===sid);if(x){c=cc;c.seq=(c.seq||0)+1;col={id:Math.random().toString(36).slice(2,9),code:'c'+c.seq,type:'lancers',nom:'',cat:'Observation',o:{}};x.cols.push(col);x.fold=false;break}}}
   if(!col)return sMsg('#spMsg','❌ Séance introuvable.',false);
   col.nom=epn;col.o=Object.assign(col.o||{},{ep:epn,date,maj:Date.now()});c.vals=c.vals||{};Object.values(c.vals).forEach(r=>{delete r[col.id]});
   const ids=D.filter(x=>inCl(x.e,cl));ids.forEach(x=>{(c.vals[x.e.id]=c.vals[x.e.id]||{})[col.id]=spOf(x.l)});
   try{localStorage.setItem(SPK,JSON.stringify(K2));ov.remove();sMsg('#spMsg',`✅ Colonne ${ex?'mise à jour':'ajoutée'} dans SuiviProf (${ids.length} élève(s), classe ${cl}).`,true)}catch(e){sMsg('#spMsg','❌ Écriture impossible dans SuiviProf.',false)}}})};
spInit();
