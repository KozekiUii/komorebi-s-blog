import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
} from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

interface PublishTarget {
  staged: string;
  destination: string;
}

export function generatedTargets(root: string, stage: string): PublishTarget[] {
  return [
    ["posts/imported", "posts/imported"],
    ["public/attachments/imported", "public/attachments/imported"],
    ["reports/import-manifest.json", "reports/import-manifest.json"],
    ["reports/import-report.json", "reports/import-report.json"],
    ["reports/import-report.md", "reports/import-report.md"],
  ].map(([staged, destination]) => ({
    staged: path.join(stage, staged),
    destination: path.join(root, destination),
  }));
}

export function outputsMatch(root: string, stage: string): boolean {
  return generatedTargets(root, stage).every(({ staged, destination }) =>
    snapshotsEqual(staged, destination));
}

export function publishGenerated(root: string, stage: string): void {
  const targets = generatedTargets(root, stage);
  const backupRoot = path.join(root, ".import-notes-tmp", `backup-${randomUUID()}`);
  mkdirSync(backupRoot, { recursive: true });
  const backups: { backup: string; destination: string }[] = [];
  const published: string[] = [];
  try {
    for (const [index, target] of targets.entries()) {
      assertOwnedDestination(root, target.destination);
      if (!existsSync(target.destination)) continue;
      const backup = path.join(backupRoot, String(index));
      mkdirSync(path.dirname(backup), { recursive: true });
      renameSync(target.destination, backup);
      backups.push({ backup, destination: target.destination });
    }
    for (const target of targets) {
      mkdirSync(path.dirname(target.destination), { recursive: true });
      renameSync(target.staged, target.destination);
      published.push(target.destination);
    }
  } catch (error) {
    for (const destination of published.reverse()) safeRemove(root, destination);
    for (const item of backups.reverse()) {
      mkdirSync(path.dirname(item.destination), { recursive: true });
      renameSync(item.backup, item.destination);
    }
    throw error;
  } finally {
    safeRemove(root, backupRoot);
  }
}

export function safeRemove(root: string, target: string): void {
  const relative = path.relative(root, target).replaceAll("\\", "/");
  const allowed = relative.startsWith(".import-notes-tmp/")
    || relative === ".import-notes-tmp"
    || relative === "posts/imported"
    || relative === "public/attachments/imported"
    || /^reports\/import-(?:manifest|report)\.(?:json|md)$/u.test(relative);
  if (!allowed || relative.startsWith("../") || path.isAbsolute(relative)) {
    throw new Error(`Refused to remove non-import path: ${target}`);
  }
  rmSync(target, { recursive: true, force: true });
}

function snapshotsEqual(left: string, right: string): boolean {
  if (!existsSync(left) || !existsSync(right)) return false;
  const leftFiles = snapshot(left);
  const rightFiles = snapshot(right);
  if (leftFiles.size !== rightFiles.size) return false;
  return [...leftFiles].every(([name, content]) => rightFiles.get(name)?.equals(content));
}

function snapshot(target: string): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  const statEntries = readdirOrFile(target);
  for (const item of statEntries) files.set(item.relativePath, readFileSync(item.absolutePath));
  return files;
}

function readdirOrFile(target: string): { relativePath: string; absolutePath: string }[] {
  try {
    const entries = readdirSync(target, { recursive: true, withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => ({
        relativePath: path.relative(target, path.join(entry.parentPath, entry.name)),
        absolutePath: path.join(entry.parentPath, entry.name),
      }))
      .sort((left, right) => left.relativePath.localeCompare(right.relativePath));
  } catch {
    return [{ relativePath: path.basename(target), absolutePath: target }];
  }
}

function assertOwnedDestination(root: string, destination: string): void {
  const relative = path.relative(root, destination).replaceAll("\\", "/");
  const allowed = relative === "posts/imported"
    || relative === "public/attachments/imported"
    || /^reports\/import-(?:manifest|report)\.(?:json|md)$/u.test(relative);
  if (!allowed) throw new Error(`Import destination is not owned: ${destination}`);
}
