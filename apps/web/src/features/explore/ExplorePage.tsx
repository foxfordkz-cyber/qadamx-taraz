import { Link } from "react-router-dom";
import { getVenues } from "./api";
import { useFetch } from "./hooks";
import { useT } from "./i18n";
import { LangSwitch, State } from "./ui";
import { HowItWorks } from "./HowItWorks";
import { MalBazarSection } from "./MalBazar";
import { VenueShowcase } from "./VenueShowcase";
import { HeroScene } from "./HeroScene";
import "./explore.css";

export default function ExplorePage() {
  const { t } = useT();
  const { data, loading, error, reload } = useFetch(getVenues, []);
  const venues = data ?? [];

  return (
    <main className="ex">
      <header className="ex-top">
        <Link className="brand" to="/" aria-label="Qadam — главная">
          <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M8 30h8v-8h8v-8h8" />
            <circle cx="32" cy="14" r="2.25" />
          </svg>
          <span>qadam</span>
        </Link>
        <LangSwitch />
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="eyebrow-dot" /> {t("hero_eyebrow")}
          </span>
          <h1>{t("hero_title")}</h1>
          <p>{t("hero_text")}</p>
          <div className="actions">
            <Link className="btn btn--primary" to="/seller">
              {t("seller_cabinet")}
            </Link>
            <a className="btn btn--quiet" href="#venues">
              {t("find_shop")} <span aria-hidden="true">↘</span>
            </a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-glow" />
          <HeroScene />
        </div>
      </section>

      <HowItWorks />

      <section aria-labelledby="ml-h">
        <div className="section-heading">
          <div>
            <span className="eyebrow eyebrow--dark">{t("ml_section")}</span>
            <h2 id="ml-h">{t("ml_title")}</h2>
          </div>
        </div>
        <div className="deep-strip">
          <article className="deep-tile dark">
            <span className="mark accent" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 17l5-6 4 4 7-9" />
                <path d="M14 6h7v7" />
              </svg>
            </span>
            <h3>{t("ml_dl_title")}</h3>
            <p>{t("ml_dl_text")}</p>
            <div className="tags">
              <span className="tag">Conv1D · GRU · LSTM</span>
              <span className="tag">{t("ml_tag_hosted")}</span>
            </div>
          </article>
          <article className="deep-tile">
            <span className="mark" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 5h11a3 3 0 0 1 3 3v11" />
                <path d="M4 5v14h11" />
                <path d="M8 9h7M8 13h7M8 17h4" />
              </svg>
            </span>
            <h3>{t("ml_rag_title")}</h3>
            <p>{t("ml_rag_text")}</p>
            <div className="tags">
              <span className="tag">RAG</span>
              <span className="tag">Gemini</span>
            </div>
          </article>
          <article className="deep-tile">
            <span className="mark" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2l10 18H2L12 2z" />
                <path d="M12 10v5" />
                <circle cx="12" cy="18" r="1" />
              </svg>
            </span>
            <h3>{t("ml_risk_title")}</h3>
            <p>{t("ml_risk_text")}</p>
            <div className="tags">
              <span className="tag">{t("ml_tag_live")}</span>
              <span className="tag">{t("ml_tag_free")}</span>
            </div>
          </article>
        </div>
      </section>

      <section id="venues" aria-labelledby="venues-h">
        <div className="section-heading">
          <div>
            <span className="eyebrow eyebrow--dark">
              {t("section_eyebrow")}
            </span>
            <h2 id="venues-h">{t("venues")}</h2>
          </div>
          <span className="section-note">{t("conceptual")}</span>
        </div>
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
            <VenueShowcase venues={venues} />
          )}
        </State>
      </section>
      <MalBazarSection />
    </main>
  );
}
