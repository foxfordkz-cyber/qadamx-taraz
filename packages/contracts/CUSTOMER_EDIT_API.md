# Customer edits with optimistic concurrency

Additive API 0.8.0 endpoint:
`PATCH /api/v1/businesses/{id}/customers/{customer_id}`.
Existing authenticated owner membership is mandatory. A customer outside that
business, an inaccessible business, and a missing customer all return 404. Missing
authentication returns 401. No customer deletion or ownership transfer is supplied.

Body `CustomerUpdate` contains two complete `CustomerCreate` snapshots:

```json
{
  "expected": {"display_name": "Асқар", "note": "", "contact": null},
  "changes": {"display_name": "Асқар Ә.", "note": "Учебный пример", "contact": null}
}
```

The `expected` snapshot is what the UI last read. `changes` is the desired full
state, including nullable contact and note. Normalized field limits match creation:
name 1–200, note 0–2000, contact up to 200 Unicode code points; trim whitespace.
NUL/unpaired surrogates and extra fields are rejected. Clients cannot edit id,
business_id, balances or ledger values through this endpoint.

The server locks the customer row and first compares the current state to changes.
If they already match, it returns 200 (safe replay after a lost response). Otherwise
it compares current state to expected; mismatch returns 409
`CUSTOMER_EDIT_CONFLICT` without disclosing the current record. The UI must reload
the current customer and ask the user to review their edits instead of silently
overwriting. When expected matches, all editable fields commit together.

200 returns `CustomerResponse`, including the unchanged id/business_id and balance
calculated from the existing ledger. The endpoint uses `Cache-Control: no-store`.
Creation receipts remain immutable original snapshots. Financial rows, customer
references and balances are not rewritten by contact edits. No new migration is
required for this endpoint. Distinct repeated edits use full-state equality and
snapshot conflict detection, not an idempotency key or exactly-once event history.

After timeout preserve both snapshots and let the user explicitly retry them or
reload. If an intervening edit differs from both snapshots, retry conflicts safely.
Do not interpret a 200 alone as proof that a user has reviewed the displayed values.
