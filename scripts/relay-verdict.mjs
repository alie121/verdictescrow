// Oracle/relayer executes the finalized GenLayer verdict on Alkahest:
// arbitrate the NativeTokenSplitter with the exact split the court decided.
// The relayer cannot invent a split — it reads the verdict from the court
// contract and translates split_freelancer_pct into wei amounts.
// Usage: node scripts/relay-verdict.mjs <caseId>
import { createPublicClient, http } from 'viem';
import { baseSepolia } from 'viem/chains';
import {
  roleAccounts, alkahest, genlayerForRole, courtRead,
  loadState, saveState, getCase, BASE_SEPOLIA_RPC, log,
} from './lib.mjs';

const caseId = process.argv[2];
const state = loadState();
const rec = getCase(state, caseId);
if (!state.court || !rec.fulfillmentUid) throw new Error('court + fulfillment required');
if (rec.arbitrateTx) { log({ alreadyRelayed: rec }); process.exit(0); }

// Source of truth is the court contract, not local state.
const oracleGl = genlayerForRole('oracle');
const verdict = JSON.parse(await courtRead(oracleGl, state.court.address, 'get_verdict', [caseId]));
if (!verdict) throw new Error('no finalized verdict yet');
rec.verdict = verdict;

const accounts = roleAccounts();
const oracle = alkahest(accounts.oracle);
const amount = BigInt(rec.amountWei);
const freelancerWei = (amount * BigInt(verdict.split_freelancer_pct)) / 100n;
const clientWei = amount - freelancerWei;
const splits = [];
if (freelancerWei > 0n) splits.push({ recipient: accounts.freelancer.address, amount: freelancerWei });
if (clientWei > 0n) splits.push({ recipient: accounts.client.address, amount: clientWei });

const hash = await oracle.splitters.nativeToken.arbitrate(rec.fulfillmentUid, rec.escrowUid, splits);
const pub = createPublicClient({ chain: baseSepolia, transport: http(BASE_SEPOLIA_RPC) });
const receipt = await pub.waitForTransactionReceipt({ hash });
if (receipt.status !== 'success') throw new Error(`arbitrate reverted: ${hash}`);
rec.arbitrateTx = hash;
rec.splits = splits.map((s) => ({ recipient: s.recipient, amountWei: s.amount.toString() }));
rec.status = 'verdict-relayed';
saveState(state);
log({ caseId, arbitrateTx: hash, verdict: verdict.verdict, splitFreelancerPct: verdict.split_freelancer_pct, splits: rec.splits });
