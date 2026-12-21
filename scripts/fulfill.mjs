// Freelancer fulfills the escrow with a StringObligation attestation whose
// item is the deliverable evidence (JSON), referencing the escrow UID.
// The fulfillment is created THROUGH the NativeTokenSplitter
// (createFulfillment) so the splitter records the fulfiller and is the
// attestation recipient — collectAndDistribute rejects fulfillments made
// any other way (InvalidFulfillmentRecipient).
// Usage: node scripts/fulfill.mjs <caseId>
import { CASES } from './cases.mjs';
import { roleAccounts, alkahest, loadState, saveState, getCase, log } from './lib.mjs';

const ZERO32 = '0x0000000000000000000000000000000000000000000000000000000000000000';
const caseId = process.argv[2];
const def = CASES[caseId];
if (!def) throw new Error(`unknown case ${caseId}`);
const state = loadState();
const rec = getCase(state, caseId);
if (!rec.escrowUid) throw new Error('create the escrow first');
if (rec.fulfillmentUid && rec.fulfillmentViaSplitter) { log({ alreadyFulfilled: rec }); process.exit(0); }

const accounts = roleAccounts();
const freelancer = alkahest(accounts.freelancer);
const evidence = {
  app: 'VerdictEscrow',
  caseId,
  deliverableUrl: def.deliverableUrl,
  statement: def.freelancerEvidence,
};
const data = freelancer.stringObligation.encode({ item: JSON.stringify(evidence), schema: ZERO32 });
const hash = await freelancer.splitters.nativeToken.createFulfillment(
  freelancer.contractAddresses.stringObligation,
  data,
  0n,
  rec.escrowUid,
);
const attested = await freelancer.getAttestedEventFromTxHash(hash);
if (rec.fulfillmentUid) rec.supersededFulfillmentUid = rec.fulfillmentUid;
Object.assign(rec, {
  fulfillmentUid: attested.uid,
  fulfillmentTx: hash,
  fulfillmentViaSplitter: true,
  status: rec.status === 'verdict-relayed' ? 'fulfilled-awaiting-rearbitration' : 'fulfilled',
});
delete rec.arbitrateTx; // decision was keyed to the superseded fulfillment
saveState(state);
log({ caseId, fulfillmentUid: rec.fulfillmentUid, fulfillmentTx: hash });
