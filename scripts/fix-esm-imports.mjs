// Postbuild: ensure compiled ESM relative imports carry explicit .js specifiers.
// (tsc emits extensionless relative specifiers when sources use them; Node ESM requires .js.)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const distRoot = new URL('../dist/', import.meta.url).pathname.slice(1);
let patched = 0;
(function walk(dir) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, f.name);
    if (f.isDirectory()) { walk(p); continue; }
    if (!f.name.endsWith('.mjs') && f.name.endsWith('.js')) {
      const c = readFileSync(p, 'utf8');
      const fixed = c.replace(/(from\s+|import\s+)('(\.[^']*?)')(?<!\.mjs')/g, "$1'$2.js'");
      // safe variant: append .js to relative specifiers lacking extension
      const fixed2 = c.replace(/(from\s+')(\.[^']+)(?=')/g, (m, a, s) => s.endsWith('.js') ? m : a + s + '.js');
      if (fixed2 !== c) { writeFileSync(p, fixed2); patched++; }
    }
  }
})(distRoot);
process.stdout.write(`fix-esm-imports: ${patched} file(s) patched\n`);
