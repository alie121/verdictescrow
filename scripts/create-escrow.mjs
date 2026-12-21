// Client creates an Alkahest native-token escrow on Base Sepolia.
// The demand pins the natural-language agreement (job spec + acceptance
// criteria); the arbiter is Alkahest's NativeTokenSplitter, whose oracle is
// the VerdictEscrow relayer — it may only execute the GenLayer verdict split.
// Usage: node scripts/create-escrow.mjs <caseId>
import { formatEther } from 'viem';
import { CASES } from './cases.mjs';
import { roleAccounts, alkahest, encodeAgreement, loadState, saveState, getCase, log } from './lib.mjs';

const caseId = process.argv[2];
const def = CASES[caseId];
if (!def) throw new Error(`unknown case ${caseId}; known: ${Object.keys(CASES).join(', ')}`);
const state = loadState();
const rec = getCase(state, caseId);
if (rec.escrowUid) { log({ alreadyCreated: rec }); process.exit(0); }

const accounts = roleAccounts();
const client = alkahest(accounts.client);
const splitter = client.contractAddresses.nativeTokenSplitter;

const agreement = {
  app: 'VerdictEscrow',
  caseId,
  jobSpec: def.jobSpec,
  criteria: def.criteria,
  client: accounts.client.address,
  freelancer: accounts.freelancer.address,
  court: state.court?.address ?? null,
  rule: 'Escrow releases only per the finalized GenLayer Internet Court verdict split.',
};
const demand = client.splitters.nativeToken.encodeDemand({
  oracle: accounts.oracle.address,
  data: encodeAgreement(agreement),
});
const expiration = BigInt(Math.floor(Date.now() / 1000) + 7 * 24 * 3600);
const { hash, attested } = await client.nativeToken.escrow.default.create(
  def.amount,
  { arbiter: splitter, demand },
  expiration,
);
Object.assign(rec, {
  amountWei: def.amount.toString(),
  amountEth: formatEther(def.amount),
  escrowUid: attested.uid,
  escrowTx: hash,
  arbiter: splitter,
  oracle: accounts.oracle.address,
  expiration: expiration.toString(),
  status: 'escrow-created',
});
saveState(state);
log({ caseId, escrowUid: rec.escrowUid, escrowTx: hash, amountEth: rec.amountEth, arbiter: splitter });
