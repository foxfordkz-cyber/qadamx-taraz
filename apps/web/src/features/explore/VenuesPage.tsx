import { Link } from "react-router-dom";
import { getVenues } from "./api";
import { useFetch } from "./hooks";
import { useT } from "./i18n";
import { LangSwitch, State } from "./ui";
import { KazakhstanMap } from "./KazakhstanMap";
import { VenueList } from "./VenueList";
import "./explore.css";
import "./explore-x.css";

/** /venues: the 3D map of Kazakhstan (real retail by region) and every published venue as a list. */
export default function VenuesPage() {
  const { t } = useT();
  const { data, loading, error, reload } = useFetch(getVenues, []);
  const venues = data ?? [];
  return (
    <main className="ex ex-x tmap-page" id="top">
      <header className="ex-top x-nav">
        <Link className="brand x-pill" to="/" aria-label="Qadam — главная">
          <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M24 12l-8 8 8 8" />
          </svg>
          <span>QADAMX</span>
        </Link>
        <div className="x-pill x-pill--actions">
          <LangSwitch />
        </div>
      </header>
      <section className="tmap-page-head" aria-labelledby="venues-page-h">
        <div className="x-head">
          <span className="x-label">{t("map_label")}</span>
        </div>
        <h1 id="venues-page-h" className="x-title">
          {t("venues_title")}
        </h1>
        <p>{t("venues_lead")}</p>
        <KazakhstanMap />
        <State loading={loading} error={error} onRetry={reload}>
          {venues.length === 0 ? (
            <div className="state state--empty">
              <span className="state-empty-mark" aria-hidden="true">
                Q
              </span>
              <div>
                <strong>{t("no_venues")}</strong>
                <p>{t("no_venues_hint")}</p>
              </div>
            </div>
          ) : (
            <VenueList venues={venues} />
          )}
        </State>
      </section>
    </main>
  );
}
