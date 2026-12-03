import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { Badge, Button, Card, Select } from "../../../shared/ui";
import type { components } from "../../../shared/api/generated";
import { publicRequest } from "../../explore/api";
import { storefrontText } from "./text";
import "./storefront.css";

type State = components["schemas"]["StorefrontResponse"];
type Venue = {
  id: string;
  slug: string;
  name: string;
  name_i18n?: { ru?: string | null; kk?: string | null } | null;
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

function readState(raw: unknown, businessId: string): State {
  if (
    !isRecord(raw) ||
    raw.business_id !== businessId ||
    typeof raw.published !== "boolean" ||
    typeof raw.slug !== "string" ||
    typeof raw.description !== "string"
  )
    throw new Error("INVALID_RESPONSE");
  return raw as unknown as State;
}

async function readVenues(): Promise<Venue[]> {
  const raw = await publicRequest("/venues?limit=100");
  if (!isRecord(raw) || !Array.isArray(raw.items))
    throw new Error("INVALID_RESPONSE");
  return (raw.items as Venue[]).filter(
    (v) => typeof v.id === "string" && typeof v.name === "string",
  );
}

/** Owner panel: choose the venue, describe the shop, publish it on the public map. */
export function StorefrontPanel() {
  const { locale } = useI18n();
  const tx = (k: Parameters<typeof storefrontText>[1]) =>
    storefrontText(locale, k);
  const { api, gateway, scope } = useRuntime();
  const { business } = useBusiness();
  const client = useQueryClient();
  const demo = gateway.mode === "demo";
  const key = [scope, business.id, "storefront"];
  const state = useQuery({
    queryKey: key,
    enabled: !demo,
    queryFn: async ({ signal }) =>
      readState(
        await api.request(`/businesses/${business.id}/storefront`, { signal }),
        business.id,
      ),
  });
  const venues = useQuery({
    queryKey: ["public", "venues"],
    enabled: !demo,
    queryFn: readVenues,
    staleTime: 5 * 60_000,
  });
  const [venue, setVenue] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<"saved" | "failed" | null>(null);
  const descriptionId = useId();

  useEffect(() => {
    if (!state.data) return;
    setVenue(state.data.venue_id ?? "");
    setDescription(state.data.description);
  }, [state.data]);

  if (demo)
    return (
      <Card className="storefront">
        <h2>{tx("title")}</h2>
        <p className="muted">{tx("demo")}</p>
      </Card>
    );

  const venueName = (v: Venue) =>
    (locale === "kk" ? v.name_i18n?.kk : v.name_i18n?.ru) || v.name;

  const save = async (published: boolean, event?: FormEvent) => {
    event?.preventDefault();
    if (!venue) return;
    setBusy(true);
    setNote(null);
    try {
      const next = readState(
        await api.request(`/businesses/${business.id}/storefront`, {
          method: "PUT",
          body: JSON.stringify({ venue_id: venue, published, description }),
        }),
        business.id,
      );
      client.setQueryData(key, next);
      void client.invalidateQueries({ queryKey: ["public"] });
      setNote("saved");
    } catch {
      setNote("failed");
    } finally {
      setBusy(false);
    }
  };

  const published = state.data?.published ?? false;
  return (
    <Card className={`storefront${published ? " storefront--live" : ""}`}>
      <div className="storefront-head">
        <span className="storefront-orb" aria-hidden="true" />
        <div>
          <h2>{tx("title")}</h2>
          <p className="muted">{tx("lead")}</p>
        </div>
        {state.data && (
          <Badge tone={published ? "green" : "neutral"}>
            {tx(published ? "published" : "hidden")}
          </Badge>
        )}
      </div>
      <form className="storefront-form" onSubmit={(e) => void save(true, e)}>
        <Select
          label={tx("venue")}
          value={venue}
          required
          disabled={busy || venues.isPending}
          onChange={(e) => setVenue(e.target.value)}
        >
          <option value="">{tx("venuePick")}</option>
          {(venues.data ?? []).map((v) => (
            <option key={v.id} value={v.id}>
              {venueName(v)}
            </option>
          ))}
        </Select>
        <div className="field">
          <label htmlFor={descriptionId}>{tx("description")}</label>
          <textarea
            id={descriptionId}
            value={description}
            maxLength={500}
            rows={2}
            disabled={busy}
            aria-describedby={`${descriptionId}-hint`}
            onChange={(e) => setDescription(e.target.value)}
          />
          <small id={`${descriptionId}-hint`} className="muted">
            {tx("descriptionHint")}
          </small>
        </div>
        <div className="storefront-actions">
          <Button type="submit" disabled={busy || !venue}>
            {tx(published ? "save" : "publish")}
          </Button>
          {published && (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void save(false)}
            >
              {tx("hide")}
            </Button>
          )}
          {published && state.data?.public_path && (
            <Link className="storefront-link" to={state.data.public_path}>
              {tx("open")} <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
        <p className="storefront-privacy muted">{tx("privacy")}</p>
        <p
          role="status"
          className={`storefront-note${note === "failed" ? " is-error" : ""}`}
        >
          {note ? tx(note) : ""}
        </p>
      </form>
    </Card>
  );
}
