import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { buildDossier } from "./vendor/makefun-game.ts";

// Pulau Kala: salin game + screenshot ke direktori output, lalu tulis dossier.
// main.ts TIDAK PERNAH menghapus direktori output: di grader /output adalah
// mount point, jadi hanya mkdir (rekursif) + salin di atas isi yang ada.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
cpSync("game", `${outDir}/game`, { recursive: true });
cpSync("screenshots", `${outDir}/screenshots`, { recursive: true });
const dossier = buildDossier(outDir, { text_max_bytes: 163840 });
writeFileSync(`${outDir}/dossier.json`, dossier);
