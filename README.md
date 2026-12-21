# VerdictEscrow — freelance escrow judged by Internet Court

**Arkhai (Alkahest) × GenLayer.** A client escrows payment for freelance work
against a natural-language agreement. If the work is disputed, neither party
can settle unilaterally: GenLayer validators judge both sides' evidence
against the acceptance criteria, and the finalized verdict split is executed
on the Alkahest escrow exactly as decided.

Built for GenLayer Portal Mission 101, *Internet Court: Partner Demo Lab*
(consortium partner: **Arkhai**, layer 3 — contracts & obligations), under
contribution type 41 *Projects*. Testnets only; not a commercial product.

## Why this integration is real, not decorative

- The **money** lives in a real Alkahest native-token escrow on Base Sepolia,
  with the job spec + acceptance criteria pinned into the escrow demand and
  Alkahest's `NativeTokenSplitter` as arbiter.
- The **judgment** is a real GenLayer Intelligent Contract
  (`contracts/verdict_escrow_court.py`, pinned `py-genlayer` runner). Each
  validator independently re-judges the evidence; consensus requires exact
  agreement on **both** the verdict (`release`/`refund`/`split`) **and** the
  split bucket (0/25/50/75/100% to the freelancer). Mismatched verdict/split
  combinations are rejected by validators, never rewritten by the contract.
- The **settlement** executes the verdict split to the wei:
  the relayer reads the finalized verdict from the court contract, arbitrates
  the splitter with those exact amounts, and `collectAndDistribute` pays both
  parties. The settlement tx is then recorded back into the court case.

Two full lifecycles were executed on 21 Dec 2026 with opposite outcomes —
a 75/25 split and a full refund. See [ONCHAIN_PROOF.md](ONCHAIN_PROOF.md).

## Architecture

```
Base Sepolia (Alkahest / Arkhai)                GenLayer Studionet (61999)
─────────────────────────────────               ───────────────────────────
client ──create escrow (ETH, demand=            VerdictEscrowCourt
          job spec + criteria, arbiter=           open_case(escrow UID, spec,
          NativeTokenSplitter, oracle=relayer)      criteria)
freelancer ──fulfill (StringObligation            submit_evidence(freelancer)
          via splitter.createFulfillment)         submit_evidence(client)
                                                    judge() ── LLM verdict under
relayer ──arbitrate(fulfillment, escrow,            custom equivalence principle
          splits from verdict)                    mark_settled(settlement tx)
anyone ──collectAndDistribute(escrow,
          fulfillment) → both parties paid
```

Roles are three distinct wallets (client / freelancer / oracle-relayer), so no
single party holds both the money decision and a payout address. In this demo
one operator holds all three keys; the addresses and flows are the real ones
a multi-party deployment would use.

## Run it

```bash
npm install
npm run serve            # frontend at http://localhost:4173
npm test                 # verdict-logic unit tests + offline smoke
node scripts/smoke.mjs   # online: verify live verdicts + splits vs state.json
```

Reproduce a full lifecycle (needs a funded Base Sepolia client wallet;
amounts are ≤0.004 test ETH):

```bash
node scripts/fund-roles.mjs        # generate + gas-fund freelancer/oracle roles
node scripts/deploy-court.mjs      # deploy the Intelligent Contract (Studionet)
node scripts/run-case.mjs case-a-coffee-copy   # escrow→fulfill→dispute→judge→relay→collect
```

Individual steps: `create-escrow`, `fulfill`, `file-dispute`, `judge`,
`relay-verdict`, `collect` — each takes a case id and is idempotent.
Case definitions (job, criteria, evidence) live in `scripts/cases.mjs`;
add your own there. `GENLAYER_NETWORK=studioDevnet` targets Studio-dev
(61997) instead of Studionet; fee estimation is attempted automatically and
skipped on gasless networks.

The frontend (`app/index.html` + `app/main.mjs`, prebuilt `app/bundle.js`; `npm run build` to rebuild) reads `state.json`, then
refreshes each case live: verdict from the GenLayer court via `genlayer-js`,
splits from the Alkahest splitter via `viem`, with explorer links for every
transaction on both chains. With a browser wallet it can also submit
evidence and trigger judging.

## Key implementation notes

- **Fulfillment must go through the splitter.** `collectAndDistribute`
  reverts `InvalidFulfillmentRecipient` unless the fulfillment attestation
  was created via `NativeTokenSplitter.createFulfillment` (which records the
  fulfiller). `scripts/fulfill.mjs` does this; a direct StringObligation
  attestation does not settle.
- **Bucketed splits make consensus honest.** Free-form percentages would
  rarely match exactly across independent validators; buckets
  (0/25/50/75/100) let the money-moving number be inside exact agreement,
  while reasoning/checklist text is stored from the leader.
- **The relayer is constrained, not trusted with judgment.** It can only
  translate the finalized on-chain verdict into wei splits. (It could still
  refuse to relay, or arbitrate a different split — see limits.)

## Honest limits

- The oracle/relayer is a single address named in the escrow demand. The
  splitter trusts it to arbitrate; VerdictEscrow's guarantee is that the
  *judgment* is made by GenLayer consensus and publicly verifiable, and the
  relayer script executes exactly that verdict. A production version would
  need the splitter to verify the GenLayer verdict itself (or a threshold
  relayer set) to remove relayer discretion entirely.
- Alkahest's splitter contracts carry an SDK warning that they were not in
  the professional manual audit scope. Testnet demo only.
- Evidence is text statements (deliverable URL + description). The court does
  not fetch deliverable URLs in v1, so evidence quality bounds verdict quality.
- Studionet state is temporary/resettable; `state.json` + this repo are the
  durable record, and the deploy script redeploys in one command.
- Demo cases are seeded: one operator plays client, freelancer and relayer
  from three wallets. Escrow, verdict and settlement are real testnet actions.

## Layout

```
contracts/verdict_escrow_court.py   GenLayer Intelligent Contract
app/index.html                      frontend (genlayer-js + viem, no build)
scripts/                            deploy, escrow, fulfill, dispute, judge,
                                    relay, collect, run-case, smoke, serve
tests/test_verdict_logic.py         verdict normalization/combo unit tests
state.json                          public on-chain proof data (no secrets)
ONCHAIN_PROOF.md                    explorer links for both executed cases
SKILL.md                            agent skill: run a dispute end-to-end
SUBMISSION.md                       Portal submission text
docs/video-storyboard.md            ≤45s demo video plan
```

MIT licensed.
