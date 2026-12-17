import re
import sqlite3
from datetime import date
from typing import Optional
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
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

class AccountDetails(BaseModel):

    name: str = ""
    phone: str = ""
    dob: str = ""
    email: str = ""

CRA = "https://cra.tn.gov.in/eleg_schemes.php"
BASIC = ["Aadhaar", "Ration card", "Bank passbook"]
FEE_UNKNOWN = "Fee not confirmed: ask the office"
FEE_MUDRA = "No processing fee at many banks: confirm with your lender"

def scheme(sid, name, kind, age, docs, verify, source, **extra):
    return {"scheme_id": sid, "name": name, "type": kind, "min_age": age,
            "documents": docs, "verify": verify, "source": source,
            "checked": "2026-12-17", "fee": FEE_UNKNOWN, **extra}

# monthly = total rupees per month as listed by the sources we checked

SCHEMES = [
    scheme("s01", "Destitute Widow Pension (Tamil Nadu)", "welfare", 18,
           BASIC + ["Death certificate"], ["destitute status", "fixed assets limit"],
           CRA, event="widowed", monthly=1200),
    scheme("s02", "PM Mudra Loan - Shishu (up to Rs 50,000)", "loan", 18,
           ["Aadhaar", "Bank passbook"], ["business plan", "lender approval"],
           "https://ncs.gov.in/pmMudraYojna", event="starting_business",
           fee=FEE_MUDRA,
           benefit_note="Loan up to Rs 50,000. You repay it, so it is not added to your total."),
    scheme("s03", "Indira Gandhi National Widow Pension", "welfare", 40,
           BASIC + ["Death certificate"], ["destitute status", "below poverty line"],
           CRA, event="widowed", excludes=["s01"], monthly=1200),
    scheme("s04", "Differently Abled Pension (Tamil Nadu)", "welfare", 0,
           BASIC + ["Disability certificate"], ["disability 40% or more", "unemployed"],
           CRA, disability=True, monthly=1500),
    scheme("s05", "Indira Gandhi National Disability Pension", "welfare", 0,

           BASIC + ["Disability certificate"], ["disability 80% or more", "below poverty line"],
           CRA, disability=True, excludes=["s04"], monthly=1500),
    scheme("s06", "Magalir Urimai Thittam", "welfare", 21, BASIC,
           ["new applications are closed", "head of family", "property and vehicle rules"],
           "https://kmut.tn.gov.in/", max_income=250000, closed=True, checked="pending"),
    scheme("s07", "Pension for Unmarried Women (50+)", "welfare", 50, BASIC,
           ["destitute status"], CRA, marital="unmarried", monthly=1200),
    scheme("s08", "Deserted Wives Pension", "welfare", 30, BASIC + ["Separation proof"],
           ["destitute status", "deserted 5+ years or legally separated"], CRA,
           marital="deserted", monthly=1200),
    scheme("s09", "Old Age Pension (IGNOAPS)", "welfare", 60, BASIC,
           ["destitute status", "below poverty line"], CRA,
           excludes=["s01", "s03", "s07", "s08"], monthly=1200, monthly_80=1500),
    scheme("s10", "PMEGP Subsidy (new business; women 25% urban, 35% rural)", "subsidy", 18,
           ["Aadhaar", "Bank passbook", "PAN card", "Project report"],
           ["new unit only", "one person per family", "8th pass for larger projects",

            "bank approval of project report"],
           "https://ncs.gov.in/pmEmploymentGeneration",
           event="starting_business", checked="2026-12-18",
           benefit_note="Subsidy of 25% (urban) or 35% (rural) of project cost. The amount depends on your project, so it is not added to your total."),
]

# Indicative checklists. Items with "doc" tick themselves when that document is uploaded.
CHECKLISTS = {
    "widowed": {
        "title": "Widow pension and legal heir checklist",
        "items": [
            {"title": "Aadhaar", "doc": "Aadhaar"},
            {"title": "Ration card", "doc": "Ration card"},
            {"title": "Bank passbook", "doc": "Bank passbook"},
            {"title": "Death certificate", "doc": "Death certificate"},
            {"title": "Ask the local revenue office whether a legal heir certificate is needed"},

            {"title": "Ask the office about the destitute status conditions"},
        ],
    },
    "starting_business": {
        "title": "Starting a business checklist",
        "items": [
            {"title": "Aadhaar", "doc": "Aadhaar"},
            {"title": "Bank passbook", "doc": "Bank passbook"},
            {"title": "PAN card", "doc": "PAN card"},
            {"title": "Project report", "doc": "Project report"},
            {"title": "Write a simple business plan: what you will make, what it costs, who will buy it"},
            {"title": "Ask your lender about fees and interest"},
        ],
    },
    "bank_account": {
        "title": "Opening a bank account checklist",

        "items": [
            {"title": "Aadhaar", "doc": "Aadhaar"},
            {"title": "Keep a passport-size photo ready"},
            {"title": "Visit your nearest bank branch and ask for a zero-balance basic savings account"},
            {"title": "Ask the bank to link your Aadhaar and mobile number to the account"},
        ],
    },
}

STATUSES = ["planning", "documents_pending", "ready_to_apply", "applied",
            "awaiting_response", "approved", "rejected"]
tracker, documents = {}, {}

def run(sql, args=()):
    con = sqlite3.connect("herbridge.db")
    with con:

        con.execute("CREATE TABLE IF NOT EXISTS files "
                    "(doc TEXT PRIMARY KEY, filename TEXT, content BLOB)")
        con.execute("CREATE TABLE IF NOT EXISTS account "
                    "(id INTEGER PRIMARY KEY, name TEXT, phone TEXT, dob TEXT, email TEXT)")
        rows = con.execute(sql, args).fetchall()
    con.close()
    return rows

def monthly_for(s, p):
    if s.get("monthly") is None:
        return None
    if s.get("monthly_80") and p.age >= 80:
        return s["monthly_80"]
    return s["monthly"]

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
        results.append({**{k: s[k] for k in ("scheme_id", "name", "type", "documents",
                                              "source", "checked", "fee")},
                        "status": status, "failed": failed, "missing": missing,
                        "passed": [k for k, ok in checks.items() if ok],
                        "monthly": monthly_for(s, p),

                        "benefit_note": s.get("benefit_note", "")})
    return {"results": results}

@app.post("/roadmap")
def roadmap(p: Profile):
    steps, chosen, skipped = [], [], []

    def add(title, scheme_id=None):
        steps.append({"order": len(steps) + 1, "title": title,
                      "scheme_id": scheme_id, "done": False})

    eligible = [next(x for x in SCHEMES if x["scheme_id"] == r["scheme_id"])
                for r in match(p)["results"] if r["status"] == "potentially_eligible"]
    # highest monthly benefit first; loans and subsidies after
    ordered = sorted(eligible, key=lambda s: -(monthly_for(s, p) or 0))


    for s in ordered:
        clash = [c["name"] for c in chosen
                 if c["scheme_id"] in s.get("excludes", [])
                 or s["scheme_id"] in c.get("excludes", [])]
        if clash:
            skipped.append({"name": s["name"], "with": clash[0]})
            continue
        chosen.append(s)

    have = {row[0] for row in run("SELECT doc FROM files")}
    if not p.has_bank_account:
        add("Open a bank account")
    needed = []
    for s in chosen:
        for d in s["documents"]:
            if d not in needed:

                needed.append(d)
    for d in needed:
        if d in have or (d == "Bank passbook" and not p.has_bank_account):
            continue
        add("Get " + d)
    for s in chosen:
        add("Apply for " + s["name"], s["scheme_id"])

    counted, other = [], []
    for s in chosen:
        m = monthly_for(s, p)
        if m:
            counted.append({"name": s["name"], "monthly": m, "yearly": m * 12})
        else:
            other.append({"name": s["name"], "note": s.get("benefit_note", "")})
    return {"steps": steps, "skipped": skipped, "counted": counted, "other": other,

            "yearly_total": sum(c["yearly"] for c in counted)}

@app.post("/checklists")
def checklists(p: Profile):
    have = {row[0] for row in run("SELECT doc FROM files")}
    events = [e for e in ("widowed", "starting_business") if e in p.life_events]
    if not p.has_bank_account:
        events.append("bank_account")
    out = []
    for e in events:
        c = CHECKLISTS[e]
        out.append({"event": e, "title": c["title"],
                    "items": [{"title": i["title"], "doc": i.get("doc"),
                               "done": bool(i.get("doc")) and i["doc"] in have}
                              for i in c["items"]]})
    return {"checklists": out}


# Not a credit score. A plain checklist with visible rules.
# It never changes which welfare schemes a person matches.
@app.post("/loan-readiness")
def loan_readiness(p: Profile):
    have = {row[0] for row in run("SELECT doc FROM files")}
    items = [
        {"title": "I have a bank account", "ready": p.has_bank_account,
         "tip": "Open a bank account first."},
        {"title": "Aadhaar uploaded", "ready": "Aadhaar" in have,
         "tip": "Upload your Aadhaar in the documents section."},
        {"title": "Bank passbook uploaded", "ready": "Bank passbook" in have,
         "tip": "Upload your bank passbook in the documents section."},
        {"title": "Yearly income entered", "ready": p.annual_income is not None,
         "tip": "Enter your yearly income above."},
        {"title": "I have written a simple business plan", "ready": False, "self": True,

         "tip": "Write what you will make, what it costs and who will buy it."},
        {"title": "I have asked the lender about fees and interest", "ready": False, "self": True,
         "tip": "Ask your lender what fees and interest you will pay."},
        {"title": "Member of a self-help group (optional)", "ready": p.is_shg_member,
         "optional": True, "tip": "Ask your lender whether this helps."},
    ]
    return {"items": items}

@app.get("/account")
def get_account():
    rows = run("SELECT name, phone, dob, email FROM account WHERE id = 1")
    if not rows:
        return {"name": "", "phone": "", "dob": "", "email": ""}
    name, phone, dob, email = rows[0]
    return {"name": name or "", "phone": phone or "", "dob": dob or "", "email": email or ""}


@app.post("/account")
def save_account(a: AccountDetails):
    name = a.name.strip()[:100]
    if a.phone and not (a.phone.isdigit() and len(a.phone) == 10):
        raise HTTPException(status_code=422, detail="Phone must be 10 digits")
    if a.email and not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", a.email):
        raise HTTPException(status_code=422, detail="Email is not valid")
    if a.dob:
        try:
            d = date.fromisoformat(a.dob)
        except ValueError:
            raise HTTPException(status_code=422, detail="Date of birth is not valid")
        if d > date.today():
            raise HTTPException(status_code=422, detail="Date of birth is in the future")
    run("INSERT OR REPLACE INTO account VALUES (1, ?, ?, ?, ?)",
        (name, a.phone, a.dob, a.email[:100]))

    return {"saved": True}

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

    run("DELETE FROM account")
    return {"deleted": True}