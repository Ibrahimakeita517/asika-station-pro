import { appendFile, mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

function getLogPath() {
  const dataDirectory = process.env.LOCALAPPDATA ||
    path.join(os.homedir(), ".local", "share");
  return path.join(dataDirectory, "AsikaStation", "backup-logs", "backup-jobs.jsonl");
}

export async function appendBackupLog(event) {
  const logPath = getLogPath();
  await mkdir(path.dirname(logPath), { recursive: true });
  const line = `${JSON.stringify({
    loggedAt: new Date().toISOString(),
    ...event,
  })}\n`;
  await appendFile(logPath, line, { encoding: "utf8", mode: 0o600 });
}
