# Quiz du jour

Jeu de quiz de culture générale en français : sept quiz par jour, quarante et une catégories, un tour du monde en montgolfière et une ligue entre amis. Le site s'installe sur téléphone et fonctionne hors connexion.

## Organisation

| Dossier | Contenu |
|---|---|
| `public/` | Le site, servi tel quel (aucune étape de construction) |
| `public/config.js` | Adresse et clé publique Supabase, adresse de contact |
| `public/moteur.js`, `ligue.js`, `voyage.js` | Règles du jeu, sans accès à la page |
| `public/lieux.js` | Étapes du tour du monde : position, histoire, dessin et souvenir |
| `public/ballon.js` | Articles de la boutique et dessin de la montgolfière |
| `public/direct.js` | Matchs en direct : salle d'attente, questions, résultat |
| `public/notifs.js` | Activation et réglages des notifications |
| `public/serveur.js` | Échanges avec Supabase |
| `supabase/schema.sql` | Base de données, droits et calcul des scores |
| `supabase/functions/notifier/` | Envoi des notifications (Web Push), sans dépendance |
| `sources/` | Questions au format texte et script qui produit les fichiers `.json` |
| `wrangler.jsonc` | Hébergement Cloudflare |

## Mise en ligne

1. **Supabase, base de données.** Dans SQL Editor, coller tout `supabase/schema.sql`, puis Run. Le script peut être relancé sans rien effacer.
2. **Supabase, inscriptions.** Dans Authentication, Sign In / Providers, Email : désactiver « Confirm email ». Sans cela, il faut d'abord brancher un service d'envoi d'e-mails (SMTP), car celui fourni par défaut n'écrit qu'aux membres du projet.
3. **Supabase, notifications.** Dans Edge Functions, créer la fonction `notifier` avec le contenu de `supabase/functions/notifier/index.ts`, en désactivant « Verify JWT » : elle n'accepte aucune donnée et ne fait que vider la file d'attente. L'ouvrir une fois dans le navigateur crée la paire de clés d'envoi. Avec un autre projet Supabase, changer aussi l'adresse dans `reveiller_notifier` (`schema.sql`) et `SITE` dans la fonction.
4. **Cloudflare.** Workers & Pages, Create application, GitHub, choisir ce dépôt. Nom : `quizzhino`. Commande de construction : vide. Commande de déploiement : `npx wrangler deploy`.

## Scores de la ligue

Le jeu envoie les réponses justes et fausses de chaque partie. La base recalcule elle-même les kilomètres, ignore les parties déjà reçues ou trop anciennes, et retient au plus 3 000 km par jour. Les questions et leurs réponses étant dans le site, une personne qui sait programmer peut encore déclarer de fausses parties, dans la limite de ce plafond.

L'épreuve du jour et les défis sont corrigés de la même façon : la base garde une seule réponse par joueur, et ne montre les scores des autres qu'après avoir joué. Si `schema.sql` n'a pas été relancé après une mise à jour, la ligue se limite à la course de la semaine.

Les gains sont écrits à deux endroits : `GAINS` dans `public/moteur.js` et `km_partie` dans `supabase/schema.sql`. Il faut les modifier ensemble.

## Modifier les questions

Les thèmes des quiz du jour tournent selon `FAMILLES`, dans `public/moteur.js` : chaque jour, un thème par famille.

Modifier les fichiers de `sources/` (toujours ajouter à la fin, car l'ordre donne l'identifiant de chaque question), puis lancer `python3 sources/build.py sources/countries.json`.

- `nouvelles.txt`, `ordres.txt` et `paires.txt` : questions à choix, listes à remettre dans l'ordre et paires à relier, une par ligne.
- `familles.txt` : listes de bonnes et de mauvaises réponses, pour cocher ou trouver l'intrus. `devinettes.txt` : énigmes, charades, emojis et « Qui suis-je ? ».
- `triviales.txt` et `exclues.txt` : questions retirées, car trop faciles ou douteuses. `deplacees.txt` : questions rangées dans une autre catégorie.
- Les formats vrai ou faux, réponse à écrire et année à estimer sont tirés automatiquement des questions à choix par `question` dans `public/moteur.js`. La part de chaque niveau dans un quiz se règle avec `MELANGE`.

## Licences

- Questions : en grande partie d'[OpenQuizzDB](https://www.openquizzdb.org) (Philippe Bresoux et contributeurs), sélectionnées et modifiées, sous [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr), comme l'ensemble des questions de ce dépôt.
- Données des pays : [mledoze/countries](https://github.com/mledoze/countries), sous licence ODbL.
- Polices Alfa Slab One et Figtree : licence OFL, textes dans `public/polices/`.
- `public/supabase.js` : bibliothèque supabase-js 2.121.0, licence MIT.
