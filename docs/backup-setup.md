# Sauvegardes Neon

## Sécurité et limites

Le système stocke des archives PostgreSQL personnalisées, chiffrées en AES-256-GCM, dans un projet Neon séparé. Il ne modifie pas le schéma de production, ne change pas `DATABASE_URL` et n'active pas la réplication logique. Il effectue un dump complet, pas une synchronisation incrémentale. Une sauvegarde planifiée est lancée chaque jour à 23 h UTC, soit 23 h à Bamako.

Le dump est en lecture seule et n'arrête pas les écritures de l'application, mais il consomme du processeur sur la base et de la bande passante. Mesurez sa durée et son impact avant de dépendre de la tâche quotidienne, surtout lorsque la base grandit.

La lecture de la production est désactivée par défaut. Ne définissez pas `BACKUP_SOURCE_READ_APPROVED=true` avant d'avoir autorisé explicitement cette lecture. La restauration n'accepte qu'un troisième projet Neon vide et exige une confirmation exacte; elle ne cible jamais la production.

Les archives sont retenues dans la base secondaire sans suppression automatique. Vérifiez la capacité et le coût de stockage avant d'activer une sauvegarde quotidienne. Les tailles, sommes SHA-256, durées et statuts affichés proviennent des exécutions enregistrées; aucun nombre de lignes modifiées n'est inventé.

Les processus enregistrent aussi leurs événements localement dans `%LOCALAPPDATA%\AsikaStation\backup-logs\backup-jobs.jsonl` sous Windows. Les erreurs sont également envoyées au webhook HTTPS lorsqu'il est configuré.

## Préparer les projets

1. Créez un projet Neon indépendant pour la sauvegarde, distinct du projet de production.
2. Créez pour la source un rôle limité à la lecture nécessaire à `pg_dump`; ne réutilisez pas un rôle d'écriture applicatif.
3. Créez un rôle propriétaire pour initialiser le projet secondaire et réutilisez-le pour le job, ou accordez au rôle de job `SELECT`, `INSERT` et `UPDATE` uniquement sur les deux tables de sauvegarde. Aucun droit `DELETE` n'est requis.
4. Pour les restaurations de test, prévoyez un troisième projet Neon dédié, vide, et un rôle capable d'y restaurer les données.
5. Installez les outils clients PostgreSQL compatibles (`pg_dump` et `pg_restore`) et vérifiez qu'ils sont accessibles dans `PATH`.

Ne collez jamais de chaîne de connexion dans le chat ou le dépôt. Ajoutez-les localement dans `.env.local`, qui est ignoré par Git:

```dotenv
BACKUP_SYSTEM_ENABLED=false
BACKUP_ADMIN_AUTH_READ_APPROVED=false
BACKUP_SOURCE_READ_APPROVED=false
BACKUP_SCHEMA_INIT_APPROVED=false
BACKUP_RESTORE_TARGET_APPROVED=false
BACKUP_SOURCE_DATABASE_URL=
BACKUP_DATABASE_URL=
BACKUP_RESTORE_DATABASE_URL=
BACKUP_SOURCE_PROJECT_ID=
BACKUP_PROJECT_ID=
BACKUP_RESTORE_PROJECT_ID=
BACKUP_ENCRYPTION_KEY=
BACKUP_ALERT_WEBHOOK_URL=
BACKUP_MAX_ATTEMPTS=3
```

- `BACKUP_SOURCE_DATABASE_URL`: connexion directe (sans `-pooler`) au projet principal, avec un rôle de lecture seule.
- `BACKUP_DATABASE_URL`: connexion directe au projet de sauvegarde indépendant.
- `BACKUP_RESTORE_DATABASE_URL`: connexion directe à un troisième projet vide.
- `BACKUP_SOURCE_PROJECT_ID`, `BACKUP_PROJECT_ID`, `BACKUP_RESTORE_PROJECT_ID`: identifiants de projet vérifiés dans la console Neon. Le code refuse les IDs identiques; vérifier qu'ils correspondent bien aux URL configurées.
- `BACKUP_ENCRYPTION_KEY`: clé aléatoire base64 de 32 octets utilisée pour chiffrer chaque archive en AES-256-GCM avant de l'envoyer vers la base secondaire. Le dump n'est pas écrit en clair sur le disque. Conservez cette clé séparément et durablement : sa perte rendrait les archives inutilisables.
- `BACKUP_ADMIN_AUTH_READ_APPROVED`: autorise le contrôle du rôle Super Admin; l'authentification actuelle relit l'utilisateur dans la base principale.
- `BACKUP_SOURCE_READ_APPROVED`: autorise l'exécution du dump en lecture seule sur la principale.
- `BACKUP_SCHEMA_INIT_APPROVED`: opt-in ponctuel nécessaire à l'initialisation du seul projet secondaire.
- `BACKUP_RESTORE_TARGET_APPROVED`: opt-in nécessaire à une restauration vers la seule cible isolée.
- `BACKUP_SYSTEM_ENABLED`: active les lectures de l'historique et l'interface.
- `BACKUP_ALERT_WEBHOOK_URL`: webhook HTTPS acceptant un objet JSON avec un champ `text`. Sans webhook, les erreurs restent enregistrées dans la base secondaire et les journaux du processus.

Les connexions sont contrôlées avant connexion: la cible d'archive doit être un projet différent de `DATABASE_URL`; la source doit correspondre au projet principal; la cible de restauration doit être un troisième projet. `DATABASE_URL` n'est jamais utilisé comme cible, remplacé ou modifié.

Générez la clé dans votre terminal local et enregistrez-la dans un gestionnaire de secrets; ne l'envoyez pas dans le chat:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

## Initialiser le projet secondaire

Après vérification manuelle de `BACKUP_DATABASE_URL`, autorisez uniquement cette initialisation locale:

```powershell
$env:BACKUP_SCHEMA_INIT_APPROVED = "true"
npm run backup:init
$env:BACKUP_SCHEMA_INIT_APPROVED = "false"
```

Le script crée les tables `backup_runs` et `backup_artifact_chunks` avec `CREATE TABLE IF NOT EXISTS`, dans une transaction. Il n'efface aucune table ni aucune donnée. Il n'est pas nécessaire et ne faut pas exécuter `db:push` ou une migration sur la production.

## Autoriser et démarrer les sauvegardes

Avant d'autoriser la lecture de la production, vérifiez l'URL directe et les privilèges du rôle source. Ensuite, et seulement après votre autorisation explicite, définissez `BACKUP_ADMIN_AUTH_READ_APPROVED=true`, `BACKUP_SOURCE_READ_APPROVED=true` et `BACKUP_SYSTEM_ENABLED=true` dans l'environnement du processus. Cela ne change pas `DATABASE_URL`.

Pour une sauvegarde manuelle:

```powershell
npm run backup:run
```

Le processus écrit l'archive par morceaux dans le projet secondaire, calcule sa somme SHA-256, enregistre les échecs et effectue jusqu'à trois tentatives. Une panne de `pg_dump`, un manque de droits ou une URL invalide produit une erreur visible, jamais un succès simulé.

Pour installer la tâche Windows quotidienne:

```powershell
npm run backup:register-task
```

Le script enregistre une tâche à 23:00 UTC/Africa/Bamako. Le PC doit être allumé, connecté au réseau et l'utilisateur Windows courant doit être connecté. La tâche peut démarrer en retard après une veille ou une indisponibilité. Ne l'installez qu'après avoir testé une sauvegarde manuelle.

## Restaurer dans un environnement isolé

Une restauration exige `BACKUP_RESTORE_TARGET_APPROVED=true`, un troisième projet distinct et vide, ainsi que l'identifiant d'une archive réussie. Le contrôle refuse toute cible contenant déjà des tables, vues ou séquences; la commande n'utilise ni `--clean` ni option d'écrasement.

Dans l'interface Super Admin, confirmez en saisissant exactement:

```text
RESTORE_TO_EMPTY_ISOLATED_DATABASE
```

Équivalent en ligne de commande:

```powershell
npm run backup:restore -- --run-id <UUID> --confirm RESTORE_TO_EMPTY_ISOLATED_DATABASE
```

Le script vérifie la taille et la somme SHA-256 avant `pg_restore`, qui s'exécute dans une transaction sur la seule base isolée. Cette procédure ne bascule pas l'application et ne restaure jamais directement la production.

## Ce qui reste à valider avant activation

- Créer le projet Neon secondaire et placer son URL dans l'environnement local.
- Installer et tester les outils PostgreSQL locaux.
- Accorder explicitement les lectures de la base principale et la vérification d'identité Super Admin.
- Effectuer un premier dump manuel, vérifier l'historique réel, puis tester une restauration dans le troisième projet vide.
- Configurer un webhook HTTPS si les notifications hors journaux sont souhaitées.

Aucun de ces prérequis n'est exécuté par le code de préparation.
