const POSTGRES_PROTOCOLS = new Set(["postgres:", "postgresql:"]);

function getProjectId(value, name) {
  const projectId = value?.trim();
  if (!projectId || !/^[a-z0-9-]{3,80}$/i.test(projectId)) {
    throw new Error(`${name} must be the Neon project ID verified in the Neon Console.`);
  }
  return projectId.toLowerCase();
}

export function getPostgresEndpoint(value, name) {
  if (!value) {
    throw new Error(`${name} is required.`);
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid PostgreSQL connection URL.`);
  }

  if (!POSTGRES_PROTOCOLS.has(url.protocol) || !url.hostname.endsWith(".neon.tech")) {
    throw new Error(`${name} must use a Neon PostgreSQL endpoint.`);
  }

  const hostname = url.hostname.toLowerCase().replace(/-pooler(?=\.|$)/, "");
  const isPooled = /-pooler(?:\.|$)/i.test(url.hostname);

  return { hostname, isPooled };
}

export function assertBackupTargetIsSeparate(env) {
  const target = getPostgresEndpoint(env.BACKUP_DATABASE_URL, "BACKUP_DATABASE_URL");
  if (target.isPooled) {
    throw new Error("BACKUP_DATABASE_URL must use a direct, unpooled Neon endpoint.");
  }

  const source = getPostgresEndpoint(env.DATABASE_URL, "DATABASE_URL");
  if (source.hostname === target.hostname) {
    throw new Error("The backup database must belong to a different Neon project than DATABASE_URL.");
  }
  if (
    getProjectId(env.BACKUP_SOURCE_PROJECT_ID, "BACKUP_SOURCE_PROJECT_ID") ===
    getProjectId(env.BACKUP_PROJECT_ID, "BACKUP_PROJECT_ID")
  ) {
    throw new Error("The source and backup project IDs must be different.");
  }

  return target.hostname;
}

export function assertBackupSourceIsApproved(env) {
  if (env.BACKUP_SYSTEM_ENABLED !== "true") {
    throw new Error("Backups are disabled. Set BACKUP_SYSTEM_ENABLED=true only after reviewing the setup.");
  }
  if (env.BACKUP_SOURCE_READ_APPROVED !== "true") {
    throw new Error("Source reads are disabled. Explicitly approve them with BACKUP_SOURCE_READ_APPROVED=true.");
  }

  const source = getPostgresEndpoint(
    env.BACKUP_SOURCE_DATABASE_URL,
    "BACKUP_SOURCE_DATABASE_URL",
  );
  if (source.isPooled) {
    throw new Error("BACKUP_SOURCE_DATABASE_URL must use a direct, unpooled Neon endpoint.");
  }

  const primary = getPostgresEndpoint(env.DATABASE_URL, "DATABASE_URL");
  const target = getPostgresEndpoint(env.BACKUP_DATABASE_URL, "BACKUP_DATABASE_URL");
  if (target.isPooled) {
    throw new Error("BACKUP_DATABASE_URL must use a direct, unpooled Neon endpoint.");
  }
  if (source.hostname !== primary.hostname) {
    throw new Error("BACKUP_SOURCE_DATABASE_URL must identify the current primary Neon project.");
  }
  if (source.hostname === target.hostname) {
    throw new Error("The source and backup database must belong to different Neon projects.");
  }
  if (
    getProjectId(env.BACKUP_SOURCE_PROJECT_ID, "BACKUP_SOURCE_PROJECT_ID") ===
    getProjectId(env.BACKUP_PROJECT_ID, "BACKUP_PROJECT_ID")
  ) {
    throw new Error("The source and backup project IDs must be different.");
  }

  return {
    sourceHost: source.hostname,
    targetHost: target.hostname,
    sourceProjectId: getProjectId(env.BACKUP_SOURCE_PROJECT_ID, "BACKUP_SOURCE_PROJECT_ID"),
  };
}

export function assertRestoreTargetIsSeparate(env) {
  if (env.BACKUP_RESTORE_TARGET_APPROVED !== "true") {
    throw new Error("Restore is disabled until an isolated target is explicitly approved.");
  }

  const restore = getPostgresEndpoint(
    env.BACKUP_RESTORE_DATABASE_URL,
    "BACKUP_RESTORE_DATABASE_URL",
  );
  if (restore.isPooled) {
    throw new Error("BACKUP_RESTORE_DATABASE_URL must use a direct, unpooled Neon endpoint.");
  }

  const primary = getPostgresEndpoint(env.DATABASE_URL, "DATABASE_URL");
  const backup = getPostgresEndpoint(env.BACKUP_DATABASE_URL, "BACKUP_DATABASE_URL");
  if (backup.isPooled) {
    throw new Error("BACKUP_DATABASE_URL must use a direct, unpooled Neon endpoint.");
  }
  if (restore.hostname === primary.hostname || restore.hostname === backup.hostname) {
    throw new Error("The restore target must be a third, isolated Neon project.");
  }
  const sourceProjectId = getProjectId(env.BACKUP_SOURCE_PROJECT_ID, "BACKUP_SOURCE_PROJECT_ID");
  const backupProjectId = getProjectId(env.BACKUP_PROJECT_ID, "BACKUP_PROJECT_ID");
  const restoreProjectId = getProjectId(env.BACKUP_RESTORE_PROJECT_ID, "BACKUP_RESTORE_PROJECT_ID");
  if (new Set([sourceProjectId, backupProjectId, restoreProjectId]).size !== 3) {
    throw new Error("Production, backup, and restore project IDs must all be different.");
  }

  return restore.hostname;
}

export function sanitizeBackupError(error, secrets = []) {
  let message = error instanceof Error ? error.message : String(error);
  for (const secret of secrets.filter(Boolean)) {
    message = message.replaceAll(secret, "[redacted]");
  }
  return message
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "[redacted connection URL]")
    .replace(/password\s*[:=]\s*[^,\s;]+/gi, "password=[redacted]")
    .slice(0, 2000);
}
