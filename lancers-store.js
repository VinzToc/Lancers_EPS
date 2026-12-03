/* lancers-store.js — stockage du barème en vigueur + partage par QR code (versions professeur et élève).
   localStorage (une clé par application : prof « lancers_bareme_v1 », élève « lancers_eleve_bareme_v1 » — les deux applis sont indépendantes) :
     {javelot:{bareme,prevision,modes:{best,m3},source}, disque:{…}, poids:{…}}
   modes : 'palier' (défaut) ou 'lin' (progressif, barème venu de MultiConvert) pour chaque table ; source : {nom,id,maj,cible} si le barème vient de MultiConvert.
   Partage prof → élève (même procédure que CréaTournoi) : exporter() fabrique le texte « EPS-L1{json} » à mettre en QR code ; decoder() le relit côté élève.
   Dans le QR, une épreuve vaut 0 (= revenir au barème par défaut) ou un barème complet ; seules les épreuves cochées sont envoyées. */
const LSTORE=(function(){
 const KEY='lancers_bareme_v1',DEF=LANCERS.defaut(),cp=LANCERS.cp,PREFIX='EPS-L1';
 const md=B=>[(B.modes&&B.modes.best)==='lin'?'lin':'palier',(B.modes&&B.modes.m3)==='lin'?'lin':'palier'];
 const sig=B=>JSON.stringify([B.bareme,B.prevision,md(B)]);
 const mdObj=B=>{const m=md(B);return{best:m[0],m3:m[1]}};
 const isCustom=(b,ep)=>sig(b[ep])!==sig(DEF[ep]);
 function charger(key){const d=LANCERS.defaut();
  try{const s=JSON.parse(localStorage.getItem(key||KEY)||'null');
   if(s&&typeof s==='object'){for(const ep of LANCERS.EPREUVES){const x=s[ep];if(x&&x.bareme&&x.prevision){const ref=sig(d[ep]);
     d[ep].bareme=x.bareme;d[ep].prevision=x.prevision;d[ep].modes=mdObj(x);d[ep].source=x.source&&typeof x.source==='object'?x.source:null;
     if(sig(d[ep])!==ref)d[ep].provisoire=false;else d[ep].source=null}}
    if(LANCERS.verifier(d).length)return LANCERS.defaut()}}catch(e){}
  return d}
 function sauver(b,key){try{const o={};for(const ep of LANCERS.EPREUVES)o[ep]={bareme:b[ep].bareme,prevision:b[ep].prevision,modes:mdObj(b[ep]),source:b[ep].source||null};
  localStorage.setItem(key||KEY,JSON.stringify(o));return true}catch(e){return false}}
 /* ── Partage par QR code ── */
 function exporter(b,eps){const e={};
  for(const ep of LANCERS.EPREUVES){if(!eps.includes(ep))continue;const B=b[ep];
   if(!isCustom(b,ep)){e[ep]=0;continue}
   const o={F:[B.bareme.F.best,B.bareme.F.m3],G:[B.bareme.G.best,B.bareme.G.m3]};
   if(JSON.stringify(B.prevision)!==JSON.stringify(DEF[ep].prevision))o.p=B.prevision;
   const m=mdObj(B);if(m.best==='lin'||m.m3==='lin')o.m=[m.best==='lin'?1:0,m.m3==='lin'?1:0];
   if(B.source&&B.source.nom)o.s=String(B.source.nom).slice(0,60);
   e[ep]=o}
  return PREFIX+JSON.stringify({v:1,t:Date.now(),e})}
 const rows=(a,max)=>Array.isArray(a)?a.slice(0,max).map(r=>[Number(r&&r[0]),Number(r&&r[1])]):[];
 /* Lit un texte « EPS-L1… » : renvoie {b: barèmes complets issus de `base`, eps:[épreuves reçues], t, defaut:[épreuves remises par défaut]} ou lève une erreur lisible. */
 function decoder(txt,base){txt=String(txt||'').trim();
  if(txt.indexOf(PREFIX)!==0)throw new Error(/^EPS-/.test(txt)?'Ce QR n’est pas un barème LancerPerf : scanne le QR « barème » affiché par ton professeur.':'QR non reconnu : scanne le QR « barème » affiché par ton professeur.');
  let o;try{o=JSON.parse(txt.slice(PREFIX.length))}catch(e){throw new Error('Code incomplet ou illisible : recommence le scan.')}
  if(!o||o.v!==1||!o.e||typeof o.e!=='object')throw new Error('Version de barème non reconnue : mets l’application à jour.');
  const b=cp(base||LANCERS.defaut()),eps=[],defaut=[];
  for(const ep of LANCERS.EPREUVES){if(!(ep in o.e))continue;const x=o.e[ep];
   if(x===0){b[ep]=cp(DEF[ep]);eps.push(ep);defaut.push(ep);continue}
   if(!x||typeof x!=='object'||!Array.isArray(x.F)||!Array.isArray(x.G))throw new Error('Barème illisible pour '+ep+'.');
   const B=cp(DEF[ep]);B.bareme={F:{best:rows(x.F[0],80),m3:rows(x.F[1],80)},G:{best:rows(x.G[0],80),m3:rows(x.G[1],80)}};
   B.prevision=x.p?rows(x.p,30):cp(DEF[ep].prevision);B.modes={best:x.m&&x.m[0]?'lin':'palier',m3:x.m&&x.m[1]?'lin':'palier'};
   B.source=x.s?{nom:String(x.s).slice(0,60)}:null;B.provisoire=false;b[ep]=B;eps.push(ep)}
  if(!eps.length)throw new Error('Ce code ne contient aucune épreuve.');
  for(const ep of LANCERS.EPREUVES){for(const sx of['F','G'])for(const k of['best','m3'])b[ep].bareme[sx][k].sort((p,q)=>p[0]-q[0]);b[ep].prevision.sort((p,q)=>q[0]-p[0])}
  const err=LANCERS.verifier(b);if(err.length)throw new Error('Barème reçu invalide : '+err[0]);
  return{b,eps,defaut,t:Number(o.t)||0}}
 return{KEY,PREFIX,sig,md,mdObj,charger,sauver,exporter,decoder,isCustom,defaut:()=>LANCERS.defaut()}
})();
