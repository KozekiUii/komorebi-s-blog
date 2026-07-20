import process from "node:process";
import { runImport } from "../src/lib/import/pipeline";

const checkOnly = process.argv.includes("--check");
const result = await runImport({ root: process.cwd(), checkOnly });

console.log(
  checkOnly
    ? `Import check passed for ${result.articleCount} articles.`
    : `Imported ${result.articleCount} articles with ${result.diagnosticCount} diagnostics.`,
);
