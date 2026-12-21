import fs from 'node:fs';
import path from 'node:path';
import { parsePrism } from '../src/prism/parser';

const fileArg = process.argv[2];
if (!fileArg) {
  console.error('Usage: npx tsx bin/prism-check.ts <file.prism>');
  process.exit(1);
}

const fullPath = path.resolve(fileArg);
if (!fs.existsSync(fullPath)) {
  console.error(`File not found: ${fullPath}`);
  process.exit(1);
}

const source = fs.readFileSync(fullPath, 'utf-8');
const program = parsePrism(source);

if (program.diagnostics.length > 0) {
  for (const d of program.diagnostics) {
    console.error(`[${d.severity}] line ${d.line}:${d.column} — ${d.message}`);
    if (d.hint) console.error(`  hint: ${d.hint}`);
  }
  process.exit(1);
}

console.log(
  `OK: "${program.title}" (${program.mode}, ${program.width}x${program.height}, ${program.duration}s @ ${program.fps}fps, ${program.layerCount} layers, ${program.scenes.length} scene(s))`
);
