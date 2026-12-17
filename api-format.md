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
