# HerBridge API

Backend: FastAPI, runs on http://localhost:8000. Interactive test page: /docs.
All request bodies are JSON unless stated.

## Profile (used by /match, /roadmap, /checklists, /loan-readiness)

| Field | Type | Notes |
|---|---|---|
| age | number | |
| state | string | "Tamil Nadu" is the demo state |
| annual_income | number or null | rupees per year |
| ration_card | string | PHH, AAY, other, none (collected, no rule uses it yet) |
| has_disability | true/false | |
| is_shg_member | true/false | only shown as an optional line in loan readiness |
| has_bank_account | true/false | |
| marital_status | string | married, unmarried, widowed, deserted |
| life_events | list of strings | widowed, starting_business |

## Endpoints

GET /
- Health message: {"message": "HerBridge backend is running"}

POST /match
- Body: Profile
- Returns: results[] with scheme_id, name, type (welfare, loan, subsidy), status,
  passed[], failed[], missing[] (conditions "to verify"), documents[], fee,
  monthly (rupees per month or null), benefit_note, source, checked
- status values: potentially_eligible, ineligible, insufficient_info
  ("eligible" is never returned, because we cannot verify every condition)

POST /roadmap
- Body: Profile
- Returns:
  - steps[]: order, title, scheme_id, done (bank account first, then missing
    documents, then applications, highest monthly benefit first)
  - skipped[]: name, with (schemes dropped because they cannot be combined)
  - counted[]: name, monthly, yearly (added to the total)
  - other[]: name, note (loans and subsidies, not added to the total)
  - yearly_total: sum of counted yearly amounts

POST /checklists
- Body: Profile
- Returns: checklists[] with event, title, items[] (title, doc, done)
- Items with a doc tick themselves when that document is uploaded.
- The bank_account checklist appears only when has_bank_account is false.
- Lists are indicative, not official.

POST /loan-readiness
- Body: Profile
- Returns: items[] with title, ready, tip, and optionally self (user ticks it)
  or optional (not counted)
- A plain checklist, not a credit score. It never changes scheme matching.

GET /tracker
- Returns: items[] with scheme_id, status

POST /tracker
- Body: {"scheme_id": "s01", "status": "applied"}
- Status values: planning, documents_pending, ready_to_apply, applied,
  awaiting_response, approved, rejected
- Unknown status values are ignored. Returns the same as GET /tracker.
- The tracker is kept in memory and resets when the backend restarts.

POST /documents
- Body: {"name": "Aadhaar", "collected": true}
- Not used by the frontend.

GET /files
- Returns: {"files": {"Aadhaar": "file name", ...}}

POST /files
- Form data (not JSON): doc (text), file (upload)
- Replaces any earlier file stored for the same doc name.

DELETE /my-data
- Clears the tracker, documents and all stored files.

POST /translate
- Body: {"lang": "ta", "texts": ["English line", ...]}
- Returns: {"texts": ["Tamil line", ...]}
- Offline dictionary in backend/translations.json. Lines it does not know are
  returned in English and logged to backend/missing.txt.

## Known limits (say these in the demo)

- Document lists, the Mudra minimum age and compatibility rules are assumptions.
- Conditions like destitute status and below poverty line are listed as "to verify".
- Benefit amounts come from the sources we checked and can change.
- Fees are "not confirmed" unless a source says otherwise.
- Uploads are stored unencrypted in SQLite. Use made-up files only.
- No login: one demo user.
- Future scope: DigiLocker, Aadhaar OTP, live government data, document
  verification, direct submission, live status, DBT integration, lender integration.