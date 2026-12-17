import sqlite3
from typing import Optional
from fastapi import FastAPI, UploadFile, File, Form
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
    marital_status: str = "married"

class TrackerItem(BaseModel):
    scheme_id: str
    status: str

class Document(BaseModel):
    name: str
    collected: bool

CRA = "https://cra.tn.gov.in/eleg_schemes.php"
BASIC = ["Aadhaar", "Ration card", "Bank passbook"]

def scheme(sid, name, kind, age, docs, verify, source, **extra):
    return {"scheme_id": sid, "name": name, "type": kind, "min_age": age,
            "documents": docs, "verify": verify, "source": source,
            "checked": "2026-12-17", **extra}

SCHEMES = [
    scheme("s01", "Destitute Widow Pension (Tamil Nadu)", "welfare", 18,
           BASIC + ["Death certificate"], ["destitute status", "fixed assets limit"],
           CRA, event="widowed"),
    scheme("s02", "PM Mudra Loan - Shishu (up to Rs 50,000)", "loan", 18,
           ["Aadhaar", "Bank passbook"], ["business plan", "lender approval"],
           "https://ncs.gov.in/pmMudraYojna", event="starting_business"),
    scheme("s03", "Indira Gandhi National Widow Pension", "welfare", 40,
           BASIC + ["Death certificate"], ["destitute status", "below poverty line"],
           CRA, event="widowed", excludes=["s01"]),
    scheme("s04", "Differently Abled Pension (Tamil Nadu)", "welfare", 0,
           BASIC + ["Disability certificate"], ["disability 40% or more", "unemployed"],
           CRA, disability=True),
    scheme("s05", "Indira Gandhi National Disability Pension", "welfare", 0,
           BASIC + ["Disability certificate"], ["disability 80% or more", "below poverty line"],
           CRA, disability=True, excludes=["s04"]),
    scheme("s06", "Magalir Urimai Thittam", "welfare", 21, BASIC,
           ["new applications are closed", "head of family", "property and vehicle rules"],
           "https://kmut.tn.gov.in/", max_income=250000, closed=True, checked="pending"),
    scheme("s07", "Pension for Unmarried Women (50+)", "welfare", 50, BASIC,
           ["destitute status"], CRA, marital="unmarried"),
    scheme("s08", "Deserted Wives Pension", "welfare", 30, BASIC + ["Separation proof"],
           ["destitute status", "deserted 5+ years or legally separated"], CRA, marital="deserted"),
    scheme("s09", "Old Age Pension (IGNOAPS)", "welfare", 60, BASIC,
           ["destitute status", "below poverty line"], CRA,
           excludes=["s01", "s03", "s07", "s08"]),
    scheme("s10", "PMEGP Subsidy (new business; women 25% urban, 35% rural)", "subsidy", 18,
           ["Aadhaar", "Bank passbook", "PAN card", "Project report"],
           ["new unit only", "one person per family", "8th pass for larger projects",
            "bank approval of project report"],
           "https://ncs.gov.in/pmEmploymentGeneration",
           event="starting_business", checked="2026-12-18"),
]

STATUSES = ["planning", "documents_pending", "ready_to_apply", "applied",
            "awaiting_response", "approved", "rejected"]
tracker, documents = {}, {}

def run(sql, args=()):
    con = sqlite3.connect("herbridge.db")
    with con:
        con.execute("CREATE TABLE IF NOT EXISTS files "
                    "(doc TEXT PRIMARY KEY, filename TEXT, content BLOB)")
        rows = con.execute(sql, args).fetchall()
    con.close()
    return rows

@app.get("/")
def home():
    return {"message": "HerBridge backend is running"}

@app.post("/match")
def match(p: Profile):
    results = []
    for s in SCHEMES:
        checks = {"age": p.age >= s["min_age"], "state": p.state == "Tamil Nadu"}
        if "event" in s:
            checks["life_event"] = s["event"] in p.life_events
        if s.get("disability"):
            checks["disability"] = p.has_disability
        if "marital" in s:
            checks["marital_status"] = p.marital_status == s["marital"]
        missing = list(s["verify"])
        if "max_income" in s:
            if p.annual_income is None:
                missing.append("annual_income")
            else:
                checks["income"] = p.annual_income < s["max_income"]
        failed = [k for k, ok in checks.items() if not ok]
        if failed:
            status = "ineligible"
        elif s.get("closed") or "annual_income" in missing:
            status = "insufficient_info"
        else:
            status = "potentially_eligible"
        results.append({**{k: s[k] for k in ("scheme_id", "name", "type", "documents", "source", "checked")},
                        "status": status, "failed": failed, "missing": missing,
                        "passed": [k for k, ok in checks.items() if ok]})
    return {"results": results}

@app.post("/roadmap")
def roadmap(p: Profile):
    steps, chosen, skipped = [], [], []
    def add(title, scheme_id=None):
        steps.append({"order": len(steps) + 1, "title": title,
                      "scheme_id": scheme_id, "done": False})
    if not p.has_bank_account:
        add("Open a bank account")
    for r in match(p)["results"]:
        if r["status"] != "potentially_eligible":
            continue
        s = next(x for x in SCHEMES if x["scheme_id"] == r["scheme_id"])
        clash = [c["name"] for c in chosen if c["scheme_id"] in s.get("excludes", [])]
        if clash:
            skipped.append({"name": s["name"], "reason": "cannot be combined with " + clash[0]})
            continue
        chosen.append(s)
        add("Apply for " + s["name"], s["scheme_id"])
    return {"steps": steps, "skipped": skipped}

@app.get("/tracker")
def get_tracker():
    return {"items": [{"scheme_id": k, "status": v} for k, v in tracker.items()]}

@app.post("/tracker")
def save_tracker(item: TrackerItem):
    if item.status in STATUSES:
        tracker[item.scheme_id] = item.status
    return get_tracker()

@app.post("/documents")
def save_document(d: Document):
    documents[d.name] = d.collected
    return {"documents": documents}

@app.post("/files")
def add_file(doc: str = Form(...), file: UploadFile = File(...)):
    run("INSERT OR REPLACE INTO files VALUES (?, ?, ?)",
        (doc, file.filename, file.file.read()))
    return {"saved": doc}

@app.get("/files")
def list_files():
    return {"files": dict(run("SELECT doc, filename FROM files"))}

@app.delete("/my-data")
def delete_data():
    tracker.clear()
    documents.clear()
    run("DELETE FROM files")
    return {"deleted": True}