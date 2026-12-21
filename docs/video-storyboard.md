# Demo video storyboard (≤45s, polished)

Logos on screen throughout (lower-third or corner bug): **Internet Court**,
**GenLayer**, **Arkhai**. Use official logo files; the app header already
carries the three names for screen captures.

| Time | Visual | Voiceover / caption |
|---|---|---|
| 0–4s | Title card: VerdictEscrow, three logos | "Freelance escrow where neither side can settle alone." |
| 4–10s | App flow strip (5 steps), zoom to step 1 | "The client locks payment in an Alkahest escrow — Arkhai — against a natural-language agreement." |
| 10–16s | Case A card: criteria checklist 4✓ 1✗ | "The freelancer delivers; the client disputes the missing price. Both file evidence." |
| 16–26s | Verdict panel: SPLIT 75%, split bar animates; cut to GenLayer explorer judge tx | "GenLayer validators judge independently — consensus needs exact agreement on verdict and split. 75% to the freelancer." |
| 26–34s | BaseScan settlement tx; balance deltas +0.003 / +0.001 ETH | "The verdict executes on Alkahest to the wei. Money moves only per verdict." |
| 34–41s | Case B card: REFUND 0%, checklist 0/4 | "Bad work? Same court, full refund. Two real lifecycles, opposite outcomes." |
| 41–45s | Repo + logos end card | "VerdictEscrow — Arkhai escrow, GenLayer judgment, Internet Court. Code and proof in the repo." |

Raw screen states captured in `screenshots/` (app overview, case A verdict,
case B refund) at 1600px wide for editing. Record the live app with
`npm run serve` for motion; keep total ≤45s, captions burned in.
