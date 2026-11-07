# Functional repairs — 2026-11-06

## Implemented

- New authenticated users see a RU/KZ **Create shop** form. `POST /businesses` creates
  a private Business, owner Membership and durable creation receipt in one transaction.
  The client waits for authenticated `/me` to confirm access. No local owner flag.
- Same-user idempotency keys, request fingerprints, a per-user transaction lock and
  owner limit protect provisioning. `GET /business-creation-result` recovers responses;
  `not_observed` never proves failure and never triggers an automatic POST.
- Only an opaque creation key survives reload, scoped to user/API. Names and tokens
  are not stored by the form. Pending submission is locked; ambiguous retries reuse
  the same key and original in-memory fields. Session changes abort/discard UI work.
- Customer edit updates only display name, note and contact. `expected` and `changes`
  snapshots prevent overwriting concurrent edits; an already-saved desired state may
  replay safely. IDs, creation receipts, balances and ledger history remain unchanged.
  Unicode limits match the API; timeout/transport failures preserve input and freeze
  the attempted assignment. A conflict requires reloading server data.
- Owner catalog now uses authenticated `GET /businesses/{id}/catalog`. Private shops
  stay absent from public listings, public slug lookup and public inquiry creation.
- Hosted startup supports manual bookkeeping without AI/storage keys. Partial feature
  configuration still fails closed; missing adapters remain unavailable, not simulated.

## API and migration

Additive API 0.8.0 snapshot and generated TypeScript updated together. Exact payloads:
[owner onboarding](packages/contracts/OWNER_ONBOARDING_API.md),
[customer editing](packages/contracts/CUSTOMER_EDIT_API.md).
Migration `0010_owner_onboarding` adds private-business visibility and durable receipts;
existing storefronts remain public. A downgrade refuses to expose/delete private shops.
Only disposable local databases were migrated. Shared migration needs owner approval.

## Ownership and scope

Backend changes: models/schemas/routes, business/customer services, migration, examples,
contract snapshots and targeted tests. Frontend changes: `BusinessOnboarding`, App empty
membership screen, `EditCustomer`, Customers page, catalog gateway/binding and RU/KZ.
Test-only issuer, browser fixtures and regression files are never production entrypoints.
Hosting changes are validation plus inert isolated-staging examples. Existing financial
ledger implementation, Auth verifier/provider, production hosting files and mobile code
are preserved. All task commits remain local to the feature branch.

The git diff from `f2156fa` is the authoritative file list. Test-only follow-up commits
also correct Testing Library role-query options and update accepted endpoint fixtures;
no assertion was removed to hide a product failure.

## Limitations

Only first-business onboarding is exposed by the empty-membership screen. Publishing a
new shop to the public marketplace, invitations and catalog editing are not implemented.
Catalog reading is supported. Managed hosting, real confirmation email and physical
devices still require the owner acceptance steps in the deployment report.
