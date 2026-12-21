# Skill: run a freelance escrow dispute through VerdictEscrow

Use this skill to escrow a freelance job on Alkahest (Arkhai, Base Sepolia)
and, if disputed, have GenLayer validators judge it and settle the escrow
per the verdict. Testnets only.

## Prerequisites

- Node 18+, `npm install` in this repo.
- A client wallet funded with Base Sepolia ETH (≤0.01 test ETH covers a case
  plus role gas). Point `AGENT_KEY_FILE` at a file containing its private key
  (read at runtime only, never printed). The expected client address is
  `AGENT_ADDRESS` in `scripts/lib.mjs` — update it to your wallet.
- Optional: `GENLAYER_NETWORK=studioDevnet` to use Studio-dev (61997)
  instead of Studionet (61999, default).

## Steps

1. **Roles** — `node scripts/fund-roles.mjs`
   Generates freelancer + oracle/relayer role wallets into `.secrets/`
   (gitignored) and tops them up with gas. Three distinct wallets mean no
   party can settle unilaterally.

2. **Court** — `node scripts/deploy-court.mjs`
   Deploys `contracts/verdict_escrow_court.py` (pinned py-genlayer runner)
   and waits for finalization. Records address + tx in `state.json`.

3. **Define the case** in `scripts/cases.mjs`: job spec, acceptance
   criteria (the contract the judge enforces — make them checkable),
   escrow amount, freelancer deliverable evidence, client dispute evidence.

4. **Run the lifecycle** — `node scripts/run-case.mjs <caseId>`, or step by
   step (each idempotent, each prints tx hashes/UIDs only):
   - `create-escrow.mjs` — client locks ETH; demand pins spec + criteria;
     arbiter = Alkahest NativeTokenSplitter, oracle = relayer.
   - `fulfill.mjs` — freelancer attests deliverable evidence via
     `splitter.createFulfillment` (required; direct attestations cannot
     settle — `InvalidFulfillmentRecipient`).
   - `file-dispute.mjs` — opens the GenLayer case pinned to the escrow UID;
     each side signs its own evidence submission.
   - `judge.mjs` — validators independently re-judge; consensus needs exact
     agreement on verdict + split bucket (0/25/50/75/100). Waits for
     finalization and prints the verdict JSON.
   - `relay-verdict.mjs` — relayer reads the finalized verdict from the
     court contract and arbitrates the splitter with the exact wei split.
   - `collect.mjs` — `collectAndDistribute` pays both parties; settlement
     tx is recorded back into the court case; balance deltas printed.

5. **Verify** — `node scripts/smoke.mjs` re-reads live verdicts and Alkahest
   splits and compares them to `state.json`. `npm run serve` shows the
   frontend with live state and explorer links for every tx.

## Rules for agents

- Never move money except per a finalized court verdict. The relayer step
  must read the verdict from the contract, not from local notes.
- Keep escrow amounts tiny on testnets; stop and ask before anything that
  needs real funds or mainnet.
- Keys stay in key files / `.secrets/`; never print, log, or commit them.
- If judging returns `undetermined` or a step reverts, report the tx hash
  and error verbatim; do not retry a transaction that may have broadcast
  without checking state first (scripts are idempotent via `state.json`).
