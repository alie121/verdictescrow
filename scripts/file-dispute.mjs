// File the dispute in the GenLayer court: open the case pinned to the escrow
// UID, then submit both sides' evidence. Each side signs its own evidence
// submission from its own role wallet.
// Usage: node scripts/file-dispute.mjs <caseId>
import { CASES } from './cases.mjs';
import {
  roleAccounts, genlayerForRole, courtWrite, courtRead,
  loadState, saveState, getCase, log,
} from './lib.mjs';

const caseId = process.argv[2];
const def = CASES[caseId];
if (!def) throw new Error(`unknown case ${caseId}`);
const state = loadState();
const rec = getCase(state, caseId);
if (!state.court) throw new Error('deploy the court first');
if (!rec.escrowUid || !rec.fulfillmentUid) throw new Error('escrow + fulfillment required first');
if (rec.disputeFiledTx) { log({ alreadyFiled: rec }); process.exit(0); }

const accounts = roleAccounts();
const court = state.court.address;
const clientGl = genlayerForRole('client');
const freelancerGl = genlayerForRole('freelancer');

const existing = await courtRead(clientGl, court, 'get_case', [caseId]);
if (!existing) {
  rec.openCaseTx = await courtWrite(clientGl, court, 'open_case', [
    caseId,
    rec.escrowUid,
    accounts.client.address,
    accounts.freelancer.address,
    def.jobSpec,
    JSON.stringify(def.criteria),
    rec.amountWei,
  ]);
  log({ caseId, openCaseTx: rec.openCaseTx });
}
rec.freelancerEvidenceTx = await courtWrite(freelancerGl, court, 'submit_evidence', [
  caseId, 'freelancer', def.freelancerEvidence,
]);
log({ caseId, freelancerEvidenceTx: rec.freelancerEvidenceTx });
rec.disputeFiledTx = await courtWrite(clientGl, court, 'submit_evidence', [
  caseId, 'client', def.clientEvidence,
]);
rec.status = 'disputed';
saveState(state);
log({ caseId, disputeFiledTx: rec.disputeFiledTx, status: rec.status });
