/* lancers-bilan.js — bilan de séance de l'élève (« projet » : performances + prévision) transmis au professeur par QR code. Partagé prof / élève.
   Format : « EPS-B1 » + JSON {v:1, e:[nom,prénom,classe,sexe], d:'AAAA-MM-JJ', l:[[n° épreuve, 'F'|'G', [essais ×6, 0 = pas d'essai], prévision M3 ou 0], …]}.
   Les notes ne sont PAS transmises : le professeur les recalcule avec son propre barème (c'est lui qui fait foi). */
const BILAN=(function(){
 const PREFIX='EPS-B1',EP=()=>LANCERS.EPREUVES,SXN={Filles:'F',Garçons:'G'};
 const num=LANCERS.num;
 function epDe(l){const nom=String(l['Épreuve']||'');return EP().findIndex(ep=>BAREMES_DEFAUT[ep].nom===nom)}
 /* Séances (dates) disponibles dans les saisies enregistrées, de la plus récente à la plus ancienne. */
 function dates(lignes){return[...new Set(lignes.map(l=>String(l.Date||'')).filter(Boolean))].sort().reverse()}
 /* Lignes d'une date → une seule ligne par épreuve (la dernière saisie). */
 function dujour(lignes,date){const m=new Map();lignes.filter(l=>String(l.Date)===date&&epDe(l)>=0).forEach(l=>m.set(epDe(l),l));return[...m.entries()].sort((a,b)=>a[0]-b[0])}
 function encoder(eleve,date,lignes){
  const L=dujour(lignes,date).map(([i,l])=>{const e=[1,2,3,4,5,6].map(k=>{const v=num(l['Essai_'+k]);return v!==null&&v>0?v:0}),p=num(l['Prévision_m']);
   return[i,SXN[l['Catégorie']]||'F',e,p!==null&&p>0?p:0]});
  if(!L.length)return null;
  return PREFIX+JSON.stringify({v:1,e:[eleve.nom,eleve.prenom,eleve.classe||'',eleve.sexe||''],d:date,l:L})}
 function decoder(txt){
  txt=String(txt||'').trim();
  if(txt.indexOf(PREFIX)!==0)throw new Error(/^EPS-L1/.test(txt)?'Ce QR est un barème, pas un bilan d’élève : demande à l’élève son QR « bilan de séance ».':'QR non reconnu : scanne le QR « bilan de séance » affiché par l’élève.');
  let o;try{o=JSON.parse(txt.slice(PREFIX.length))}catch(e){throw new Error('Code incomplet ou illisible : recommence le scan.')}
  if(!o||!Array.isArray(o.e)||!Array.isArray(o.l)||!/^\d{4}-\d{2}-\d{2}$/.test(o.d||''))throw new Error('Bilan invalide.');
  const items=[];for(const x of o.l){const ep=EP()[x[0]];if(!ep||(x[1]!=='F'&&x[1]!=='G')||!Array.isArray(x[2]))continue;
   const essais=x[2].slice(0,6).map(num).map(v=>v!==null&&v>0&&v<500?v:0);if(!essais.some(v=>v>0))continue;
   items.push({ep,sx:x[1],essais,prev:num(x[3])>0?num(x[3]):0})}
  if(!items.length)throw new Error('Ce bilan ne contient aucun essai.');
  return{nom:String(o.e[0]||''),prenom:String(o.e[1]||''),classe:String(o.e[2]||''),sexe:String(o.e[3]||''),date:o.d,items}}
 /* Calcul complet d'un item avec les barèmes donnés → ligne au format Mes Apps EPS (identique à la saisie prof). */
 function ligne(it,date,baremes,libelleBareme){
  const r=LANCERS.calculer(it.ep,it.sx,it.essais,it.prev||null,baremes);if(!r)return null;const B=baremes[it.ep],L={Date:date,'Épreuve':B.nom,'Catégorie':it.sx==='F'?'Filles':'Garçons'};
  it.essais.forEach((v,i)=>{if(v>0)L['Essai_'+(i+1)]=v});if(it.prev>0)L['Prévision_m']=it.prev;
  Object.assign(L,{Meilleur_m:r.best,M3_m:r.m3,Note_meilleur:r.nb,Note_M3:r.nm,Note_prévision:r.np,Note_totale:r.total,'Barème':libelleBareme||'défaut'});
  if(r.ecart!==null)L['Écart_m']=r.ecart;return L}
 const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 return{PREFIX,encoder,decoder,dates,dujour,ligne,norm}
})();
