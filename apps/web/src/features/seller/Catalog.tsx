import { useBusiness, useDraft } from "../../app/runtime";
import { formatKZT } from "../../shared/format";
import { useI18n } from "../../shared/i18n";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Input,
  Select,
  Spinner,
} from "../../shared/ui";
import { Icon } from "../../shared/ui/Icon";
import { useState } from "react";
import { useCatalog } from "./queries";
import { useRuntime } from "../../app/runtime";
import { StorefrontPanel } from "./storefront/Storefront";
import {
  CatalogEditor,
  useCatalogWrite,
  type EditableItem,
} from "./storefront/CatalogEditor";
import { storefrontText } from "./storefront/text";
export function CatalogPage() {
  const { t, locale } = useI18n();
  const { business } = useBusiness();
  const query = useCatalog();
  const { gateway } = useRuntime();
  const editable = gateway.mode !== "demo";
  const write = useCatalogWrite();
  const [editing, setEditing] = useState<EditableItem | null>(null);
  const [busyItem, setBusyItem] = useState<string | null>(null);
  const tx = (k: Parameters<typeof storefrontText>[1]) =>
    storefrontText(locale, k);
  const act = async (id: string, run: () => Promise<void>) => {
    setBusyItem(id);
    try {
      await run();
    } catch {
      window.alert(tx("failed"));
    } finally {
      setBusyItem(null);
    }
  };
  const [search, setSearch] = useDraft(`${business.id}:catalog-search`, "");
  const [availability, setAvailability] = useDraft<
    "all" | "available" | "unavailable"
  >(`${business.id}:catalog-availability`, "all");
  const items =
    query.data?.items.filter((item) => item.business_id === business.id) ?? [];
  const visible = items.filter(
    (item) =>
      item.name
        .normalize("NFC")
        .toLocaleLowerCase()
        .includes(search.trim().normalize("NFC").toLocaleLowerCase()) &&
      (availability === "all" ||
        item.available === (availability === "available")),
  );
  const reset = () => {
    setSearch("");
    setAvailability("all");
  };
  return (
    <>
      <PageHeader title={t("catalog")} subtitle={t("catalogSubtitle")} />
      <StorefrontPanel />
      {editable && (
        <CatalogEditor
          key={editing?.id ?? "new"}
          editing={editing}
          onDone={() => setEditing(null)}
        />
      )}
      <div className="toolbar catalog-filters">
        <div className="search-control">
          <Input
            label={t("catalogSearch")}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Icon name="search" />
        </div>
        <Select
          label={t("availabilityFilter")}
          value={availability}
          onChange={(event) =>
            setAvailability(event.target.value as typeof availability)
          }
        >
          <option value="all">{t("allProducts")}</option>
          <option value="available">{t("available")}</option>
          <option value="unavailable">{t("unavailable")}</option>
        </Select>
        {(search || availability !== "all") && visible.length > 0 && (
          <Button variant="ghost" onClick={reset}>
            {t("resetFilters")}
          </Button>
        )}
      </div>
      {!query.isPending && !query.isError && (
        <div className="list-summary" role="status">
          <span>
            {t("shown")}: {visible.length}
          </span>
          {!editable && <span>{t("catalogReadOnly")}</span>}
        </div>
      )}
      {query.data?.next_cursor && (
        <p className="muted filter-hint">{t("catalogLoadedHint")}</p>
      )}
      {query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : !items.length ? (
        <EmptyState title={t("empty")} />
      ) : !visible.length ? (
        <EmptyState
          title={t("noMatchingProducts")}
          description={t("noMatchingProductsHint")}
          action={
            <Button variant="secondary" onClick={reset}>
              {t("resetFilters")}
            </Button>
          }
        />
      ) : (
        <div className="card-grid catalog-grid">
          {visible.map((item) => (
            <Card key={item.id} className="product-card">
              <div className="product-visual" aria-hidden="true">
                <Icon name="catalog" />
                <span>QADAM</span>
              </div>
              <div className="card-top">
                {item.is_demo && <Badge>{t("demo")}</Badge>}
                <Badge tone={item.available ? "green" : "neutral"}>
                  {t(item.available ? "available" : "unavailable")}
                </Badge>
              </div>
              <h2>{item.name}</h2>
              <p
                className={`price${item.price_minor === null ? " price--missing" : ""}`}
              >
                {item.price_minor === null
                  ? t("noPrice")
                  : formatKZT(item.price_minor, locale)}
              </p>
              {editable && !item.is_demo && (
                <div className="product-actions">
                  <Button
                    variant="ghost"
                    disabled={busyItem === item.id}
                    onClick={() => {
                      setEditing(item);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    {tx("edit")}
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={busyItem === item.id}
                    onClick={() =>
                      void act(item.id, () =>
                        write.put({ ...item, available: !item.available }),
                      )
                    }
                  >
                    {tx(item.available ? "markOut" : "markIn")}
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`${tx("removeConfirm")}: ${item.name}`}
                    disabled={busyItem === item.id}
                    onClick={() => {
                      if (
                        window.confirm(`${tx("removeConfirm")}: ${item.name}?`)
                      )
                        void act(item.id, () => write.remove(item.id));
                    }}
                  >
                    {tx("remove")}
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
