// Settle: collectAndDistribute pays the escrow out per the arbitrated split,
// then the settlement tx is recorded back into the GenLayer court case.
// Usage: node scripts/collect.mjs <caseId>
import { createPublicClient, http, formatEther } from 'viem';
import { baseSepolia } from 'viem/chains';
import {
  roleAccounts, alkahest, genlayerForRole, courtWrite,
  loadState, saveState, getCase, BASE_SEPOLIA_RPC, log,
} from './lib.mjs';

const caseId = process.argv[2];
const state = loadState();
const rec = getCase(state, caseId);
if (!rec.arbitrateTx) throw new Error('relay the verdict first');
if (rec.settlementTx) { log({ alreadySettled: rec }); process.exit(0); }

const accounts = roleAccounts();
const pub = createPublicClient({ chain: baseSepolia, transport: http(BASE_SEPOLIA_RPC) });
const before = {
  client: await pub.getBalance({ address: accounts.client.address }),
  freelancer: await pub.getBalance({ address: accounts.freelancer.address }),
};

const oracle = alkahest(accounts.oracle);
const hash = await oracle.splitters.nativeToken.collectAndDistribute(rec.escrowUid, rec.fulfillmentUid);
const receipt = await pub.waitForTransactionReceipt({ hash });
if (receipt.status !== 'success') throw new Error(`collectAndDistribute reverted: ${hash}`);
rec.settlementTx = hash;

const after = {
  client: await pub.getBalance({ address: accounts.client.address }),
  freelancer: await pub.getBalance({ address: accounts.freelancer.address }),
};
rec.balanceDeltasEth = {
  client: formatEther(after.client - before.client),
  freelancer: formatEther(after.freelancer - before.freelancer),
};

const oracleGl = genlayerForRole('oracle');
rec.markSettledTx = await courtWrite(oracleGl, state.court.address, 'mark_settled', [caseId, hash]);
rec.status = 'settled';
saveState(state);
log({ caseId, settlementTx: hash, markSettledTx: rec.markSettledTx, balanceDeltasEth: rec.balanceDeltasEth });
