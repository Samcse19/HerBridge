# HerBridge API format

## Profile (frontend sends this)

```json
{
  "age": 34,
  "state": "Tamil Nadu",
  "annual_income": 96000,
  "ration_card": "PHH",
  "has_disability": false,
  "is_shg_member": true,
  "has_bank_account": false,
  "life_events": ["widowed", "starting_business"]
}
```

## Allowed values

- age: whole number
- state: "Tamil Nadu" (demo only)
- annual_income: rupees per year, no commas
- ration_card: "PHH", "AAY", "other", "none"
- has_disability, is_shg_member, has_bank_account: true or false
- life_events: list with "widowed", "starting_business", or empty []

  ## POST /match (backend returns this)

```json
{
  "results": [
    {
      "scheme_id": "s01",
      "name": "Sample Widow Pension",
      "type": "welfare",
      "status": "potentially_eligible",
      "passed": ["age", "state"],
      "failed": [],
      "missing": ["widow_certificate"],
      "documents": ["Aadhaar", "Ration card", "Death certificate"]
    }
  ]

}
```

- type: "welfare", "grant", "subsidy", "loan"
- status: "eligible", "potentially_eligible", "ineligible", "insufficient_info"

## POST /roadmap (backend returns this)

```json
{
  "steps": [
    {"order": 1, "title": "Open a bank account", "scheme_id": null, "done": false},
    {"order": 2, "title": "Apply for widow pension", "scheme_id": "s01", "done": false}
  ]
}
```


- Both requests take the profile as input

  ## Tracker

GET /tracker returns:

```json
{
  "items": [
    {"scheme_id": "s01", "status": "documents_pending"}
  ]
}
```

POST /tracker takes one item:

```json
{"scheme_id": "s01", "status": "applied"}

```

- status: "planning", "documents_pending", "ready_to_apply", "applied", "awaiting_response", "approved", "rejected"

## Documents

POST /documents takes:

```json
{"name": "Aadhaar", "collected": true}
```

## Delete data

DELETE /my-data takes nothing and returns:


```json
{"deleted": true}
```

## Note

- One demo user only, no login
STATUSES = ["planning", "documents_pending", "ready_to_apply", "applied",
            "awaiting_response", "approved", "rejected"]
tracker, documents = {}, {}  # cleared on restart; database comes later

class TrackerItem(BaseModel):
    scheme_id: str
    status: str

class Document(BaseModel):
    name: str
    collected: bool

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

@app.delete("/my-data")
def delete_data():
    tracker.clear()
    documents.clear()

    return {"deleted": True}
