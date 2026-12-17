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


class TrackerItem(BaseModel):
    scheme_id: str
    status: str


class Document(BaseModel):
    name: str
    collected: bool


# SAMPLE rules only: replace with verified schemes
SCHEMES = [
    {"scheme_id": "s01", "name": "Sample Widow Pension", "type": "welfare",
     "min_age": 18, "max_income": 100000, "event": "widowed",
     "documents": ["Aadhaar", "Ration card", "Death certificate"]},
    {"scheme_id": "s02", "name": "Sample Business Loan", "type": "loan",
     "min_age": 18, "max_income": 300000, "event": "starting_business",
     "documents": ["Aadhaar", "Bank passbook"]},
]

STATUSES = ["planning", "documents_pending", "ready_to_apply", "applied",
            "awaiting_response", "approved", "rejected"]
tracker, documents = {}, {}  # cleared on restart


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
            status = "potentially_eligible"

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
        clash = any(c["scheme_id"] in s.get("excludes", []) or
                    s["scheme_id"] in c.get("excludes", []) for c in chosen)
        if not clash:
            chosen.append(s)
            add("Apply for " + s["name"], s["scheme_id"])
    return {"steps": steps}


@app.get("/tracker")
def get_tracker():
    return {"items": [{"scheme_id": k, "status": v} for k, v in tracker.items()]}


@app.post("/tracker")
def save_tracker(item: TrackerItem):
    if item.status not in STATUSES:
        return {"error": "unknown status"}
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