/* mc-import.js — import d'un barème MultiConvert (fichier .json téléchargé depuis la bibliothèque Vinz'Neuron ou exporté de MultiConvert)
   comme barème d'un lancer (LancerPerf). Format lu : {app:'multiconvert', type:'modele', v:1, modele} ou {app:'multiconvert', type:'modeles', v:1, list:[…]}.
   Un barème MultiConvert = {kind:'bareme', bareme:{in, dir, mode:'palier'|'lin', sur, pas, sexe, adapte, rows:{T|F|G|A:[[seuil, note],…]}}}.
   Utilisable ici : performance en DISTANCE (m), « plus grand = meilleur ». Les notes (sur N) sont ramenées sur 8 points, comme les deux tables
   « meilleure performance » et « moyenne M3 » de l'évaluation. Le mode progressif (interpolation) est conservé. Table « adapté » et arrondi (pas) : non repris. */
const MCIMPORT=(function(){
 const N=v=>{if(typeof v==='number')return isFinite(v)?v:null;const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:null};
 const str=(v,n)=>String(v??'').slice(0,n);
 const LBL={temps:'un temps',vitesse:'une vitesse',nombre:'un nombre'};
 const rows=(b,k)=>(Array.isArray(b&&b.rows&&b.rows[k])?b.rows[k]:[]).slice(0,200).map(r=>[N(r&&r[0]),N(r&&r[1])]).filter(r=>r[0]!==null&&r[1]!==null).sort((a,c)=>a[0]-c[0]);
 function analyser(m){
  const r={ok:false,nom:str(m&&m.nom||'Modèle',80).trim()||'Modèle',desc:str(m&&m.desc,600),id:str(m&&m.id,40),maj:N(m&&m.maj)||0,raisons:[],infos:[]};
  if(!m||typeof m!=='object'||m.kind!=='bareme'||!m.bareme){r.raisons.push('c’est une conversion, pas un barème de notation');return r}
  const b=m.bareme;
  if(b.in!=='distance')r.raisons.push(`ce barème note ${LBL[b.in]||'une valeur'} : seule une distance (en m) convient à un lancer`);
  if(b.dir==='min')r.raisons.push('sens « plus petit = meilleur » : incompatible avec une distance');
  const T=rows(b,'T'),F=rows(b,'F'),G=rows(b,'G');
  if(b.sexe){if(!F.length||!G.length)r.raisons.push('les tables Filles et Garçons doivent être renseignées')}else if(!T.length)r.raisons.push('la table du barème est vide');
  r.sur=N(b.sur)||20;r.mode=b.mode==='lin'?'lin':'palier';r.sexe=!!b.sexe;r.tables={F:b.sexe?F:T,G:b.sexe?G:T};
  if(b.adapte&&rows(b,'A').length)r.infos.push('la table « adapté » n’est pas reprise (LancerPerf n’a pas de barème adapté)');
  if((N(b.pas)||0)>0)r.infos.push('l’arrondi de la note de MultiConvert n’est pas repris (notes au centième)');
  if(r.mode==='lin')r.infos.push('barème progressif : la note est interpolée entre deux seuils ; sous le premier seuil, elle vaut celle du premier seuil');
  r.ok=!r.raisons.length;return r}
 /* Lit le texte d'un fichier : renvoie {items:[analyses + modèle], erreur} */
 function lire(texte,nomFichier){let o;try{o=JSON.parse(texte)}catch(e){return{items:[],erreur:'fichier illisible (ce n’est pas un .json valide)'}}
  let list=[];
  if(o&&o.app==='multiconvert'){if(o.type==='modeles'&&Array.isArray(o.list))list=o.list;else if(o.type==='modele'&&o.modele)list=[o.modele]}
  else if(o&&o.kind)list=[o];
  if(!list.length)return{items:[],erreur:'aucun modèle MultiConvert reconnu dans '+(nomFichier||'ce fichier')};
  return{items:list.slice(0,100).map(m=>Object.assign(analyser(m),{modele:m,fichier:nomFichier||''})),erreur:null}}
 /* Convertit un barème analysé en tables Lancers : notes ramenées sur 8 (au centième). */
 function convertir(a){const k=8/a.sur,sc=t=>t.map(([s,n])=>[s,Math.round(n*k*100)/100]);
  return{F:sc(a.tables.F),G:sc(a.tables.G),mode:a.mode,source:{nom:a.nom,id:a.id,maj:a.maj}}}
 /* Applique à un brouillon de barèmes. cible : 'both' | 'best' | 'm3'. */
 function appliquer(draft,ep,a,cible){const c=convertir(a),B=draft[ep];B.modes=B.modes||{best:'palier',m3:'palier'};
  const ks=cible==='best'?['best']:cible==='m3'?['m3']:['best','m3'];
  for(const sx of['F','G'])for(const kk of ks)B.bareme[sx][kk]=c[sx].map(r=>[r[0],r[1]]);
  for(const kk of ks)B.modes[kk]=c.mode;
  B.source=Object.assign({},c.source,{cible:cible||'both'});B.provisoire=false;return B}
 return{analyser,lire,convertir,appliquer}
})();
