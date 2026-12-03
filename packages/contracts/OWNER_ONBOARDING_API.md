# Private owner onboarding

Additive API 0.8.0 extension. Requires migration `0010_owner_onboarding` on the
approved environment before this application release. No shared database was
changed during implementation.

## Create and recover

`POST /api/v1/businesses` requires the existing Supabase bearer authentication
and a printable ASCII `Idempotency-Key` of 1–200 characters. Body:

```json
{"name": "Жеке дүкен", "category": "other"}
```

Name is trimmed, 1–200 Unicode code points; category is trimmed, 1–100 code points
and defaults to `other`. Strings are strict; control characters and unpaired
surrogates are rejected. Extra fields (including owner, venue, slug and public
visibility) are forbidden. Canonical validated values define request identity.

201 returns the existing `BusinessMembership` shape, with role `owner`, an opaque
`private-<uuid>` slug and nullable `name_i18n`. Business, caller's owner membership
and durable receipt commit together. No venue is invented. The business is
private: public business search, shop/catalog and public inquiry submission do
not reveal or accept it. Existing public shops keep their visibility unchanged.

`GET /api/v1/business-creation-result` uses the same bearer and key headers:

```json
{"status": "not_observed", "business": null}
```

or `{"status":"completed","business": <BusinessMembership>}`. Absence is not
proof that an in-flight request failed. Both endpoints use `Cache-Control:
no-store`. The receipt is scoped to the authenticated user; another user cannot
look it up. Current membership is checked again on replay/recovery, so receipts
do not restore revoked access.

Same user/key and same normalized body returns the original 201 snapshot.
Changed body returns 409 `IDEMPOTENCY_CONFLICT`. A per-user transaction lock
serializes concurrent attempts, including different keys. An owner may hold at
most 20 businesses through this endpoint (429 `BUSINESS_LIMIT`); retries of an
existing receipt remain available. Distinct keys intentionally create distinct
businesses. This is not name-based deduplication.

Clients must retain the opaque key across an unknown outcome/reload and check
status first. Retry only explicitly with that same key and original body. Do not
silently allocate a new key after timeout. If original fields are unavailable,
recovery can retrieve a committed result; otherwise ask the user to re-enter the
original name. A changed body conflicts safely instead of creating another store.

401 means authentication failed; 422 means invalid body/key; 404 on replay/recovery
means the caller no longer has access; 409 means key/payload conflict; 429 means
the provisioning limit. Network/server failure can leave an unknown result.

## Migration and rollback

Existing businesses receive `is_public=true`; `venue_id` becomes nullable. A
database constraint prohibits public businesses without a venue. New private
creation receipts have RLS enabled and no PUBLIC/anon/authenticated privileges;
access remains through the API with its verified authentication.

Downgrade refuses while any private business exists. Rolling back to an older
public-only release would expose or discard private data, so a reviewed migration
or backup/restore plan is required. The application never deletes rows to force a
downgrade. Automated upgrade/check/downgrade tests use only a fresh disposable
`*_test` database and remove their synthetic rows before final teardown.

Publishing stores, choosing a public venue, transferring ownership, editing
memberships and deleting businesses are deliberately outside this endpoint.

## Private owner catalog read

`GET /api/v1/businesses/{id}/catalog` requires the same authenticated owner
membership as customer/ledger reads and returns `OwnerCatalogResponse`:
`{"id":"<business UUID>","catalog":[]}` for a new private store. Nonempty arrays
reuse `CatalogResponse`; `lang=ru|kk` applies the existing localization fallback.
The response uses no-store; anonymous callers get401 and foreign/missing businesses
get404. No catalog editing or public storefront publication is added. The seller
UI must use this authorized route instead of the public slug-based shop endpoint,
which correctly returns404 for private stores.
