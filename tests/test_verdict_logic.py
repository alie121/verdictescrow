"""Unit tests for the court's verdict normalization / combo rules.

The contract file imports the GenLayer runtime, which is not available
locally, so the pure-logic section is extracted and executed directly.
Run: python3 tests/test_verdict_logic.py
"""
import pathlib
import re
import sys

src = pathlib.Path(__file__).resolve().parent.parent.joinpath(
    "contracts/verdict_escrow_court.py"
).read_text()
block = re.search(r"VALID_SPLITS.*?^class VerdictEscrowCourt", src, re.S | re.M).group(0)
block = block.rsplit("class VerdictEscrowCourt", 1)[0]
ns = {}
exec(block, ns)
normalize, combo = ns["_normalize"], ns["_combo_is_valid"]

failures = []


def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond:
        failures.append(name)


check("release/100 valid", combo("release", 100))
check("release/75 rejected", not combo("release", 75))
check("refund/0 valid", combo("refund", 0))
check("refund/25 rejected", not combo("refund", 25))
check("split buckets valid", all(combo("split", p) for p in (25, 50, 75)))
check("split/100 rejected", not combo("split", 100))
check("unknown verdict rejected", not combo("maybe", 50))

v = normalize({"verdict": "Split", "split_freelancer_pct": 75,
               "reasoning": "ok", "criteria_checklist": [{"criterion": "a", "met": True}]})
check("normalize split/75", v["verdict"] == "split" and v["split_freelancer_pct"] == 75)
check("normalize keeps checklist", v["criteria_checklist"] == [{"criterion": "a", "met": True}])

bad = normalize({"verdict": "release", "split_freelancer_pct": 50})
check("mismatched combo -> invalid (not rewritten)", bad["verdict"] == "invalid")

bad2 = normalize({"verdict": "split", "split_freelancer_pct": 60})
check("non-bucket split -> invalid", bad2["verdict"] == "invalid")

check("garbage -> invalid", normalize("release please")["verdict"] == "invalid")
check("missing pct -> invalid", normalize({"verdict": "refund"})["verdict"] == "invalid")

long = normalize({"verdict": "refund", "split_freelancer_pct": 0, "reasoning": "x" * 5000})
check("reasoning truncated", len(long["reasoning"]) == 600)

print(f"\n{14 - len(failures)}/14 passed")
sys.exit(1 if failures else 0)
