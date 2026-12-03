# LancerPerf (espace professeur)
PWA intégrée à MesAppsEPS Prof — identifiant d'application : `lancers`.
Déploiement : dépôt `Lancers_EPS` → Settings → Pages → `main` / root → https://vinztoc.github.io/Lancers_EPS/
Puis ajouter la ligne de `portails/apps_json_a_ajouter.txt` dans `apps.json` de `MesAppsEPS_Prof`.

## Fonctions
- **Saisie** : épreuve (javelot, disque, poids), catégorie (filles/garçons), prévision M3, 6 essais, note /20 en direct (8 + 8 + 4), enregistrement dans MesAppsEPS Prof (`EPS.addLigne('lancers', …)`, mode « lignes »), fiche imprimable (Imprimer → Enregistrer au format PDF).
- **Bilan** : saisies par classe/épreuve, export du fichier compilé (.xlsx) ou de la feuille `lancers` seule, import d'un .xlsx (fichiers d'élèves).
- **Import d'un barème MultiConvert** (onglet Barème) : on télécharge un `.json` depuis la bibliothèque Vinz'Neuron (https://vinztoc.github.io/vinzneuron/bibliotheque.html?app=multiconvert) ou depuis MultiConvert, puis « Importer un fichier .json ». Seuls les barèmes en **distance (m)**, « plus grand = meilleur », sont utilisables ; la note sur N est ramenée sur 8 ; le mode progressif (interpolation) est conservé ; tables Filles/Garçons reprises (table unique → les deux). On choisit l'épreuve (javelot, disque, poids) et la cible (meilleur lancer, moyenne M3, ou les deux) ; le barème est chargé dans l'éditeur, modifiable, puis enregistré. Non repris : table « adapté », arrondi (pas). Code : `mc-import.js`.
- **Partage avec les élèves** (onglet Barème, carte « 📲 Partager le barème avec les élèves ») : QR code du barème enregistré (`EPS-L1` + JSON, comme CréaTournoi), épreuves à choisir ; une épreuve « par défaut » remet le barème d'origine chez l'élève. Code texte de secours. QR de l'application élève (adresse `ELEVE_URL` en haut de `app-prof.js`).
- **Barème** : tableaux modifiables par épreuve et catégorie (seuils → notes), copie d'une épreuve à l'autre, export/import .json, retour au barème par défaut. Stocké dans le navigateur (`localStorage`, clé `lancers_bareme_v1`).

## Barèmes
`bareme-defaut.js` : javelot = fiche « Évaluation LANCER de JAVELOT (Niveau 4) ». Disque et poids = copie PROVISOIRE du javelot (à remplacer par les barèmes officiels).
Règle : note du plus haut seuil atteint (≥) ; sous le premier seuil → 0. Note finale = meilleur lancer (/8) + M3 (/8) + justesse de la prévision (/4).

## Fichiers
index.html · app-prof.js · lib/ (qrcode-generator 1.4.4 MIT, qr-tools.js) · mc-import.js · lancers-store.js · lancers-saisie.js · lancers-core.js · bareme-defaut.js · lancers.css · eps-core.js (v2.3) · version.js · sw.js · manifest.webmanifest · icons/
