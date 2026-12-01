# CRM mobile d’équipe

Site web statique autonome, indépendant de MesArchives et du complément Outlook, destiné aux smartphones, tablettes et ordinateurs. Il est aussi proposé comme application personnelle Microsoft Teams. Le dépôt est `DELLASIEGAPS/RespondsCRM` et son site GitHub Pages est `https://dellasiegaps.github.io/RespondsCRM/`. Le sous-domaine `crm.dsdata.biz` et le lien depuis `www.dsdata.biz` nécessiteront une configuration DNS et une validation par l’administrateur du site. L’authentification, les données partagées et les justificatifs sont conçus pour Supabase.

## État du prototype

- Interface française avec tableau de bord, contacts, journal d’activités et guide d’intégration basé sur la note fournie.
- Comptes par e-mail/mot de passe, sur invitation seulement ; aucun bouton d’inscription libre.
- Contacts modifiables par leur créateur ou un manager, recherche et filtres, échéances, comptes-rendus et justificatifs enregistrés dans Supabase lorsque les clés publiques sont configurées.
- Le guide compact ne remplace pas la note officielle complète. La reconnaissance de lecture est versionnée dans la base et visible par le membre concerné ; ce n’est ni une signature juridique ni un dispositif disciplinaire.
- Aucun exemple de contact réel n’est inclus.

## Configuration Supabase

1. Créer un projet Supabase autorisé par l’entreprise et vérifier la région, les règles de conservation, l’accord de traitement, les sauvegardes et les administrateurs.
2. Exécuter `supabase/schema.sql` dans le SQL Editor du projet.
3. Créer une équipe et attribuer les comptes invités aux membres via le tableau de bord Supabase ou un canal d’administration protégé. Ne pas activer l’inscription publique.
4. Désactiver « Enable sign ups » dans Authentication. Créer les comptes et envoyer les invitations/réinitialisations via Supabase Auth.
5. Régler les URL de redirection Auth sur `https://crm.dsdata.biz/**` et les URL de production/prévisualisation explicitement autorisées.
6. Renseigner `supabaseUrl` et la clé `anon`/publishable publique dans `config.js`. Cette clé n’est pas un secret ; les politiques RLS du schéma sont la protection d’accès. **Ne jamais utiliser `service_role` dans le navigateur ou dans Git.**
7. Dans les paramètres du dépôt GitHub, activer GitHub Pages avec la source **GitHub Actions**. Le workflow `.github/workflows/pages.yml` rassemble les seuls fichiers du site puis les publie sur `https://dellasiegaps.github.io/RespondsCRM/` après un push sur `main` ou un déclenchement manuel. Pour utiliser `crm.dsdata.biz`, configurer ultérieurement le domaine personnalisé dans Pages et son DNS, puis faire ajouter un lien « Espace équipe » dans le menu de `www.dsdata.biz`. Aucun DNS ni site d’entreprise n’a été modifié. Tester les invitations, RLS entre deux équipes, téléversements, export, suppression de compte et sauvegarde avant d’importer des données réelles.

Le bouton « Voir la démonstration sans mot de passe » ouvre un aperçu public sans compte ni stockage. La présentation de RE’SPOND’S contient des coordonnées professionnelles publiques ; les exemples de personnes et de missions sont fictifs. Le CRM existant est en lecture seule ; la section « Modules démo » permet de simuler les étapes des parcours, une arrivée, des pauses déjeuner ou spontanées, une reprise et un départ avec rapport. Un tableau fictif présente le journal, le temps écoulé, les durées des pauses et le temps travaillé estimé ainsi que l'avancement des tâches. Les pauses sont déduites dans la simulation, sans préjuger des règles de paie. Une pause doit être terminée avant le départ. Les essais existent en mémoire seulement et disparaissent au rechargement ou à la sortie ; l'heure vient de l'appareil et aucun courriel n'est envoyé. Il ne faut pas y saisir de données personnelles ou professionnelles. Le catalogue des autres modules désigne des travaux non développés : cette simulation ne fournit ni service d'onboarding, ni missions, ni présence en production. Tant que Supabase n’est pas configuré, la connexion réelle affiche un message explicite ; aucun contact ni suivi d’équipe n’est enregistré dans le navigateur.

## Tester dans Microsoft Teams

Le paquet d’application personnelle Teams est `RespondsCRM-Teams.zip`. Il ouvre le site HTTPS publié à `https://dellasiegaps.github.io/RespondsCRM/` et peut être testé dans Teams sur ordinateur et smartphone.

1. Dans Teams, ouvrez **Applications** puis **Gérer vos applications** et choisissez **Télécharger une application personnalisée** (ou importez le paquet depuis le portail des développeurs Teams). Cette option dépend de la politique de votre organisation.
2. Sélectionnez `RespondsCRM-Teams.zip`, puis ouvrez l’application personnelle « RE’SPOND’S CRM ».
3. Pour tester une connexion et les données, configurez d’abord Supabase comme indiqué ci-dessus et utilisez un compte invité. Sans cette configuration, l’écran d’accès s’affiche volontairement sans compte de démonstration ni données locales.

Le paquet cible l’adresse GitHub Pages ci-dessus. Si l’adresse du site change, modifiez `contentUrl`, `websiteUrl` et `validDomains` dans `teams-app/manifest.json`, puis recréez le ZIP avec `.\teams-app\build-package.ps1 -OutputPath "$env:USERPROFILE\Downloads\RespondsCRM-Teams-installation.zip"` dans PowerShell. Choisissez un nom qui n'existe pas déjà : le script refuse d'écraser un fichier. Avant une diffusion à toute l’organisation, faites valider les URL de confidentialité et de conditions d’utilisation dans le manifeste par l’administrateur.

Pour vérifier le paquet, ouvrez le [portail développeur Teams](https://dev.teams.microsoft.com/tools/store-validation), puis **Charger un package d’application**. Ce contrôle destiné au magasin ne remplace pas un test de déploiement dans votre organisation. Le ZIP doit contenir `manifest.json`, `color.png` et `outline.png` à sa racine ; ne l’ouvrez pas et ne l’enregistrez pas dans un éditeur de texte.

## Présence et accès client : travail en cours

L’application actuellement publiée utilise toujours Supabase et ne comporte pas encore de pointage, d’espace client ni de notifications. Le fichier `presence/domain.js` contient seulement les règles métier testables d’une future solution Microsoft 365 / Azure : accès limité aux personnes explicitement affectées à la mission, arrivée et départ déclarés par le collaborateur, rapport obligatoire au départ. `presence/onboarding.js` contient des règles de parcours et d'étapes distincts pour les collaborateurs et les clients. L’heure et l’identité doivent être fournies par le serveur et non par le navigateur. Tester ces règles avec `node --test presence/*.test.js`.

Ces fonctions ne constituent ni un serveur ni une protection d’accès à elles seules. Avant toute utilisation réelle, il reste notamment à mettre en place l’authentification Entra ID et l’invitation des clients, le stockage Azure, des autorisations serveur sur chaque requête, la prévention transactionnelle des arrivées simultanées, l’envoi fiable des e-mails au moyen d’une file transactionnelle et un suivi des échecs. Il faudra également fournir les interfaces collaborateur, responsable et client, configurer les applications Teams / Outlook et valider la confidentialité, l’information des personnes concernées et la durée de conservation. Aucune géolocalisation ni surveillance automatique n’est implémentée.

## Listes SharePoint de préparation

Huit listes vides préfixées `RespondsCRM TEST -` ont été créées sur le site SharePoint de l'organisation : Missions, Affectations, Presences, Evenements, Parcours, Etapes, Notifications et Contacts. Elles comportent uniquement des colonnes techniques de première ébauche et ne sont **pas connectées à l'application**. Leurs autorisations sont uniques : au moment de la vérification, seul le compte administrateur ayant créé les listes apparaît dans les affectations directes. Les administrateurs de collection de sites conservent leurs droits. Ne pas y enregistrer de données réelles : ces listes ne garantissent pas l'isolation des clients, la cohérence transactionnelle du pointage, l'audit, les notifications ou la conservation.

Avant de les utiliser, concevoir et tester les autorisations par mission côté serveur, les champs et contraintes nécessaires, l'authentification Entra, le traitement des événements et l'envoi fiable des notifications. Aucun compte de service, consentement applicatif ni permission Graph ou Exchange n'a été créé pour cette préparation.

## Fichiers

- `index.html`, `styles.css`, `app.js` : interface adaptative et opérations CRM.
- `config.js` : URL du projet et clé publique uniquement.
- `supabase/schema.sql` : tables, politiques RLS et bucket privé de justificatifs.
- `manifest.webmanifest`, `sw.js` : installation mobile et cache limité aux ressources de l’interface ; les appels authentifiés et données privées ne sont jamais mis en cache hors ligne.
- `teams-app/manifest.json` et `RespondsCRM-Teams.zip` : application personnelle Teams pour ordinateur et mobile.
- `presence/domain.js` et `presence/domain.test.js` : règles métier de présence en cours de développement, sans stockage ni notification.
- `presence/onboarding.js` et `presence/onboarding.test.js` : règles de parcours d'intégration en cours de développement, sans interface ni stockage.
- `presence/time-summary.mjs` et `presence/time-summary.test.mjs` : calcul et tests des durées de la démonstration ; exécuter `node --test presence/time-summary.test.mjs`.
