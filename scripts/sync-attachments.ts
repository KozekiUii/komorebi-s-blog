import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const root = path.resolve(process.cwd());
const source = path.join(root, "attachments");
const destination = path.join(root, "public", "attachments");
const relativeDestination = path.relative(root, destination);

if (relativeDestination.startsWith("..") || path.isAbsolute(relativeDestination)) {
  throw new Error("Attachment destination escaped the repository root.");
}

rmSync(destination, { recursive: true, force: true });
mkdirSync(destination, { recursive: true });

if (existsSync(source)) {
  cpSync(source, destination, { recursive: true });
}

console.log("Attachments synchronized.");
