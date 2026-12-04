export function getPostgresEndpoint(
  value: string | undefined,
  name: string,
): { hostname: string; isPooled: boolean };
export function assertBackupTargetIsSeparate(env: NodeJS.ProcessEnv): string;
export function assertBackupSourceIsApproved(
  env: NodeJS.ProcessEnv,
): { sourceHost: string; targetHost: string; sourceProjectId: string };
export function assertRestoreTargetIsSeparate(env: NodeJS.ProcessEnv): string;
export function sanitizeBackupError(error: unknown, secrets?: string[]): string;
