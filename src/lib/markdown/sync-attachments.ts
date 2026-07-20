import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const RESERVED_DIRECTORY = "imported";

export function syncManualAttachments(root: string): void {
  const resolvedRoot = path.resolve(root);
  const source = path.join(resolvedRoot, "attachments");
  const destination = path.join(resolvedRoot, "public", "attachments");
  assertBelowRoot(resolvedRoot, destination);
  if (existsSync(path.join(source, RESERVED_DIRECTORY))) {
    throw new Error(`Manual attachment directory name is reserved: ${RESERVED_DIRECTORY}`);
  }
  mkdirSync(destination, { recursive: true });
  for (const entry of readdirSync(destination, { withFileTypes: true })) {
    if (entry.name === RESERVED_DIRECTORY && entry.isDirectory()) continue;
    rmSync(path.join(destination, entry.name), { recursive: true, force: true });
  }
  if (!existsSync(source)) return;
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    cpSync(
      path.join(source, entry.name),
      path.join(destination, entry.name),
      { recursive: true },
    );
  }
}

function assertBelowRoot(root: string, target: string): void {
  const relation = path.relative(root, target);
  if (relation.startsWith("..") || path.isAbsolute(relation)) {
    throw new Error("Attachment destination escaped the repository root.");
  }
}
