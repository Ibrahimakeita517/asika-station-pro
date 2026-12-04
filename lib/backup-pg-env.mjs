const CHILD_ENVIRONMENT_KEYS = [
  "PATH",
  "SystemRoot",
  "WINDIR",
  "TEMP",
  "TMP",
  "HOME",
  "USERPROFILE",
];
const ALLOWED_SSL_MODES = new Set(["require", "verify-ca", "verify-full"]);

export function getPgEnvironment(connectionString) {
  const url = new URL(connectionString);
  const sslMode = url.searchParams.get("sslmode") || "require";
  if (!ALLOWED_SSL_MODES.has(sslMode)) {
    throw new Error("PostgreSQL backup connections must require TLS.");
  }

  const childEnvironment = Object.fromEntries(
    CHILD_ENVIRONMENT_KEYS
      .filter((key) => process.env[key])
      .map((key) => [key, process.env[key]]),
  );

  return {
    ...childEnvironment,
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGSSLMODE: sslMode,
    ...(url.searchParams.has("channel_binding")
      ? { PGCHANNELBINDING: url.searchParams.get("channel_binding") }
      : {}),
  };
}
