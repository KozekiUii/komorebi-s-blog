import process from "node:process";
import { checkContent } from "../src/lib/content/check";

const diagnostics = checkContent(process.cwd());
for (const diagnostic of diagnostics) {
  const output = `${diagnostic.level.toUpperCase()} ${diagnostic.file}: ${diagnostic.message}`;
  console[diagnostic.level === "error" ? "error" : "warn"](output);
}

if (diagnostics.some((diagnostic) => diagnostic.level === "error")) {
  process.exitCode = 1;
} else {
  console.log("Content check passed.");
}
