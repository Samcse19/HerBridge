from typing import Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])

class Profile(BaseModel):
    age: int
    state: str
    annual_income: Optional[int] = None
    ration_card: str
    has_disability: bool
    is_shg_member: bool
    has_bank_account: bool
    life_events: list[str] = []

# SAMPLE rules only: replace with verified schemes
SCHEMES = [
    {"scheme_id": "s01", "name": "Sample Widow Pension", "type": "welfare",
     "min_age": 18, "max_income": 100000, "event": "widowed",
     "documents": ["Aadhaar", "Ration card", "Death certificate"]},
    {"scheme_id": "s02", "name": "Sample Business Loan", "type": "loan",
     "min_age": 18, "max_income": 300000, "event": "starting_business",
     "documents": ["Aadhaar", "Bank passbook"]},
]

@app.post("/match")
def match(p: Profile):
    results = []
    for s in SCHEMES:
        checks = {"age": p.age >= s["min_age"],
                  "state": p.state == "Tamil Nadu",
                  "life_event": s["event"] in p.life_events}
        missing = []
        if p.annual_income is None:
            missing.append("annual_income")
        else:
            checks["income"] = p.annual_income <= s["max_income"]

        failed = [k for k, ok in checks.items() if not ok]
        if failed:
            status = "ineligible"
        elif missing:
            status = "insufficient_info"
        else:
            status = "potentially_eligible"  # documents not yet verified

        results.append({
            "scheme_id": s["scheme_id"], "name": s["name"], "type": s["type"],
            "status": status, "passed": [k for k, ok in checks.items() if ok],
            "failed": failed, "missing": missing, "documents": s["documents"]})
    return {"results": results}

@app.post("/roadmap")
def roadmap(p: Profile):
    steps, chosen = [], []

    def add(title, scheme_id=None):
        steps.append({"order": len(steps) + 1, "title": title,
                      "scheme_id": scheme_id, "done": False})

    if not p.has_bank_account:
        add("Open a bank account")

    for r in match(p)["results"]:
        if r["status"] != "potentially_eligible":
            continue
        s = next(x for x in SCHEMES if x["scheme_id"] == r["scheme_id"])
        # stacking rule: skip schemes that clash with one already chosen

        clash = any(c["scheme_id"] in s.get("excludes", []) or
                    s["scheme_id"] in c.get("excludes", []) for c in chosen)
        if not clash:
            chosen.append(s)
            add("Apply for " + s["name"], s["scheme_id"])

    return {"steps": steps}