// Smoke test. Offline: repo/state sanity. Online (default): verify the live
// court verdicts and Alkahest splits match state.json.
// Usage: node scripts/smoke.mjs [--offline]
import fs from 'node:fs';
import path from 'node:path';
import { createPublicClient, http } from 'viem';
import { baseSepolia } from 'viem/chains';
import { ROOT, loadState, genlayerForRole, courtRead, BASE_SEPOLIA_RPC } from './lib.mjs';

let failures = 0;
const check = (name, cond) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}`); if (!cond) failures++; };

for (const f of ['contracts/verdict_escrow_court.py', 'app/index.html', 'README.md', 'SKILL.md', 'state.json']) {
  check(`exists ${f}`, fs.existsSync(path.join(ROOT, f)));
}
const contract = fs.readFileSync(path.join(ROOT, 'contracts/verdict_escrow_court.py'), 'utf8');
check('pinned runner header', /py-genlayer:[a-z0-9]{20,}/.test(contract) && !contract.includes('py-genlayer:test'));
check('no secrets in state.json', !/private|secret/i.test(fs.readFileSync(path.join(ROOT, 'state.json'), 'utf8')));

const state = loadState();
check('court recorded', !!state.court?.address);
for (const [id, rec] of Object.entries(state.cases)) {
  check(`${id} settled`, rec.status === 'settled' && !!rec.settlementTx && !!rec.verdict);
  const total = (rec.splits || []).reduce((a, s) => a + BigInt(s.amountWei), 0n);
  check(`${id} splits sum to escrow`, total === BigInt(rec.amountWei));
}

if (!process.argv.includes('--offline')) {
  const gl = genlayerForRole('oracle');
  const listed = JSON.parse(await courtRead(gl, state.court.address, 'list_cases'));
  check('court list_cases covers state cases', Object.keys(state.cases).every((id) => listed.includes(id)));
  const pub = createPublicClient({ chain: baseSepolia, transport: http(BASE_SEPOLIA_RPC) });
  const splitterAbi = [{
    type: 'function', name: 'getSplits', stateMutability: 'view',
    inputs: [{ name: 'oracle', type: 'address' }, { name: 'fulfillment', type: 'bytes32' }, { name: 'escrow', type: 'bytes32' }],
    outputs: [{ name: '', type: 'tuple[]', components: [{ name: 'recipient', type: 'address' }, { name: 'amount', type: 'uint256' }] }],
  }];
  for (const [id, rec] of Object.entries(state.cases)) {
    const verdict = JSON.parse(await courtRead(gl, state.court.address, 'get_verdict', [id]));
    check(`${id} live verdict matches`, verdict.verdict === rec.verdict.verdict
      && verdict.split_freelancer_pct === rec.verdict.split_freelancer_pct);
    const splits = await pub.readContract({
      address: rec.arbiter, abi: splitterAbi, functionName: 'getSplits',
      args: [rec.oracle, rec.fulfillmentUid, rec.escrowUid],
    });
    check(`${id} live Alkahest splits match`, splits.length === rec.splits.length
      && splits.every((s, i) => s.amount === BigInt(rec.splits[i].amountWei)));
  }
}
console.log(failures ? `\n${failures} FAILURES` : '\nALL PASS');
process.exit(failures ? 1 : 0);
