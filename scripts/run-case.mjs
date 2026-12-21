// Run one full lifecycle: escrow -> fulfill -> dispute -> judge -> relay -> collect.
// Usage: node scripts/run-case.mjs <caseId>   (each step is idempotent)
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const caseId = process.argv[2];
if (!caseId) throw new Error('usage: node scripts/run-case.mjs <caseId>');
for (const step of ['create-escrow', 'fulfill', 'file-dispute', 'judge', 'relay-verdict', 'collect']) {
  console.log(`\n=== ${step} ${caseId} ===`);
  execFileSync('node', [path.join(ROOT, 'scripts', step + '.mjs'), caseId], { stdio: 'inherit' });
}
console.log('\nLifecycle complete. See state.json / ONCHAIN_PROOF.md');
