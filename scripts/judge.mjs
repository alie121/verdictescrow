// Ask the GenLayer court to judge. Validators independently re-judge and
// must agree on verdict + split bucket before the verdict finalizes.
// Usage: node scripts/judge.mjs <caseId>
import { genlayerForRole, courtWrite, courtRead, loadState, saveState, getCase, log } from './lib.mjs';

const caseId = process.argv[2];
const state = loadState();
const rec = getCase(state, caseId);
if (!state.court) throw new Error('deploy the court first');
if (rec.verdict) { log({ alreadyJudged: rec.verdict }); process.exit(0); }

const oracleGl = genlayerForRole('oracle');
rec.judgeTx = await courtWrite(oracleGl, state.court.address, 'judge', [caseId]);
const verdictJson = await courtRead(oracleGl, state.court.address, 'get_verdict', [caseId]);
rec.verdict = JSON.parse(verdictJson);
rec.status = 'judged';
saveState(state);
log({ caseId, judgeTx: rec.judgeTx, verdict: rec.verdict });
