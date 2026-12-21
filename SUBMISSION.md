# Portal submission — VerdictEscrow (type 41 Projects + Mission 101)

<!-- Ready to paste once the repo is public and the video is uploaded.
     Fill in the two bracketed links. -->

**Project name:** VerdictEscrow — freelance escrow judged by Internet Court (Arkhai × GenLayer)

**Consortium partner:** Arkhai (layer 3, contracts & obligations) — Alkahest escrow.

**Repo:** [PUBLIC REPO URL]
**Demo video (≤45s):** [VIDEO URL]

**What it does**
A client escrows freelance payment in a real Alkahest native-token escrow on
Base Sepolia, with the job spec and acceptance criteria pinned into the
escrow demand (natural-language agreement) and Alkahest's NativeTokenSplitter
as arbiter. The freelancer fulfills with a StringObligation attestation
carrying the deliverable evidence. If the client disputes, both sides file
evidence in a GenLayer Intelligent Contract pinned to the escrow UID, and
GenLayer validators judge the work against the acceptance criteria. The
finalized verdict split is then executed on the Alkahest escrow to the wei —
neither party can settle unilaterally; money moves only per verdict.

**How GenLayer is central**
The judgment itself is the Intelligent Contract
(`contracts/verdict_escrow_court.py`, pinned py-genlayer runner). Every
validator independently re-judges the evidence under a custom equivalence
principle: consensus requires exact agreement on both the verdict
(release/refund/split) and the split bucket (0/25/50/75/100% to the
freelancer). Mismatched verdict/split combinations are rejected by
validators, never rewritten. The contract stores the criteria checklist and
reasoning, and the settlement tx is recorded back into the case.

**Proof it works (executed 21 Dec 2026, testnets)**
Two full lifecycles with opposite outcomes, all txs in ONCHAIN_PROOF.md:
- Case A (landing-page copy, 0.004 ETH): court found 4/5 criteria met →
  split 75/25 → freelancer +0.003 ETH, client +0.001 ETH.
- Case B (blog post, 0.003 ETH): court found 0/4 criteria met → refund →
  client +0.003 ETH.
Court contract on Studionet: 0xD8771c102d3F76581fFD40F09ec11977435a7fbb.
`node scripts/smoke.mjs` re-verifies live verdicts and Alkahest splits.

**Reproduce it**
`npm install && npm run serve` for the frontend (live court verdicts via
genlayer-js, live Alkahest splits via viem, explorer links for every tx).
Full lifecycle from scripts, plus a SKILL.md so any agent can run a dispute
end-to-end. Honest limits (single relayer oracle, splitter audit scope,
text-only evidence, seeded demo parties) are documented in the README.
