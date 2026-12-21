// Deploy the VerdictEscrowCourt Intelligent Contract to GenLayer Studio.
// Usage: node scripts/deploy-court.mjs [--force]
import fs from 'node:fs';
import path from 'node:path';
import { isSuccessful } from 'genlayer-js';
import { ROOT, loadState, saveState, genlayerForRole, GENLAYER_NETWORK, genlayerChain, log } from './lib.mjs';

const state = loadState();
if (state.court && !process.argv.includes('--force')) {
  log({ alreadyDeployed: state.court });
  process.exit(0);
}
const client = genlayerForRole('client');
const code = new Uint8Array(
  fs.readFileSync(path.join(ROOT, 'contracts/verdict_escrow_court.py')),
);

let fees;
try {
  const estimate = await client.estimateTransactionFees({
    leaderTimeunitsAllocation: 100n,
    validatorTimeunitsAllocation: 200n,
    rotations: [0n],
  });
  if (estimate?.distribution) fees = { distribution: estimate.distribution, feeValue: estimate.feeValue };
} catch { /* gasless network: deploy without fees */ }

const hash = await client.deployContract(fees ? { code, args: [], fees } : { code, args: [] });
log({ deployTx: hash, network: GENLAYER_NETWORK, chainId: genlayerChain.id, status: 'waiting-finalization' });
const tx = await client.waitForTransactionReceipt({
  hash, waitUntil: 'finalized', interval: 4000, retries: 120,
});
if (!isSuccessful(tx)) throw new Error(`deploy failed: ${tx.statusName}/${tx.txExecutionResultName}`);
const address = tx.txDataDecoded?.contractAddress ?? tx.recipient;
state.court = { address, deployTx: hash, network: GENLAYER_NETWORK, chainId: genlayerChain.id };
saveState(state);
log({ court: state.court });
