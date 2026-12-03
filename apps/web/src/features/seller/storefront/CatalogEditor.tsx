import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { Button, Card, Input } from "../../../shared/ui";
import { parsePrice, storefrontText } from "./text";

export interface EditableItem {
  id: string;
  name: string;
  price_minor: number | null;
  available: boolean;
}

const newId = () => crypto.randomUUID();

/** PUT one item (create or replace) and refresh the catalog list. */
export function useCatalogWrite() {
  const { api, scope } = useRuntime();
  const { business } = useBusiness();
  const client = useQueryClient();
  const refresh = () =>
    client.invalidateQueries({ queryKey: [scope, business.id, "catalog"] });
  return {
    put: async (item: EditableItem) => {
      await api.request(`/businesses/${business.id}/catalog/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: item.name,
          price_minor: item.price_minor,
          available: item.available,
        }),
      });
      await refresh();
    },
    remove: async (id: string) => {
      await api.request(`/businesses/${business.id}/catalog/${id}`, {
        method: "DELETE",
      });
      await refresh();
    },
  };
}

const priceText = (minor: number | null) =>
  minor === null ? "" : (minor / 100).toString().replace(".", ",");

/** Add a product, or edit the one passed in `editing`. */
export function CatalogEditor({
  editing,
  onDone,
}: {
  editing?: EditableItem | null;
  onDone?: () => void;
}) {
  const { locale } = useI18n();
  const tx = (k: Parameters<typeof storefrontText>[1]) =>
    storefrontText(locale, k);
  const write = useCatalogWrite();
  const [name, setName] = useState(editing?.name ?? "");
  const [price, setPrice] = useState(priceText(editing?.price_minor ?? null));
  const [available, setAvailable] = useState(editing?.available ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const minor = parsePrice(price);
    if (!name.trim()) return setError(tx("nameError"));
    if (minor === undefined) return setError(tx("priceError"));
    setBusy(true);
    setError("");
    try {
      await write.put({
        id: editing?.id ?? newId(),
        name: name.trim(),
        price_minor: minor,
        available,
      });
      if (!editing) {
        setName("");
        setPrice("");
        setAvailable(true);
      }
      onDone?.();
    } catch {
      setError(tx("failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="catalog-editor">
      <h2>{tx(editing ? "editTitle" : "addTitle")}</h2>
      <form onSubmit={(e) => void submit(e)} noValidate>
        <Input
          label={tx("itemName")}
          value={name}
          maxLength={200}
          disabled={busy}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          label={tx("itemPrice")}
          value={price}
          inputMode="decimal"
          disabled={busy}
          onChange={(e) => setPrice(e.target.value)}
        />
        <label className="catalog-editor-check">
          <input
            type="checkbox"
            checked={available}
            disabled={busy}
            onChange={(e) => setAvailable(e.target.checked)}
          />
          {tx("itemAvailable")}
        </label>
        <div className="catalog-editor-actions">
          <Button type="submit" disabled={busy}>
            {tx(editing ? "update" : "add")}
          </Button>
          {editing && (
            <Button type="button" variant="ghost" onClick={onDone}>
              {tx("cancel")}
            </Button>
          )}
        </div>
        <p role="status" className="catalog-editor-error">
          {error}
        </p>
      </form>
    </Card>
  );
}
