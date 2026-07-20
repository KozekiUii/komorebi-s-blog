import process from "node:process";
import { syncManualAttachments } from "../src/lib/markdown/sync-attachments";

syncManualAttachments(process.cwd());

console.log("Attachments synchronized.");
