import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getVenues } from "./api";
import { useFetch } from "./hooks";
import { useT } from "./i18n";
import { LangSwitch, State } from "./ui";
import { HowItWorks } from "./HowItWorks";
import { MalBazarSection } from "./MalBazar";
import { VenueList } from "./VenueList";
import { KazakhstanMap } from "./KazakhstanMap";
import { HeroDemo } from "./HeroDemo";
import "./explore.css";
import "./explore-x.css";

/** Pill-shaped arrow chip used inside the call-to-action buttons. */
function Arrow() {
  return (
    <span className="x-btn-dot" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="16" height="16">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </span>
  );
}

function Mark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M8 30h8v-8h8v-8h8" />
      <circle cx="32" cy="14" r="2.25" />
    </svg>
  );
}

/** Local time in Almaty (UTC+5), refreshed every 30 s. */
function useLocalTime() {
  const read = () =>
    new Intl.DateTimeFormat("ru-KZ", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Almaty",
    }).format(new Date());
  const [time, setTime] = useState(read);
  useEffect(() => {
    const id = window.setInterval(() => setTime(read()), 30000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

const STACK = [
  "Gemini",
  "Conv1D",
  "GRU",
  "LSTM",
  "Autoencoder",
  "RAG",
  "FastAPI",
  "PostgreSQL",
  "Supabase",
  "React",
  "Three.js",
];

export default function ExplorePage() {
  const { t } = useT();
  const time = useLocalTime();
  const { data, loading, error, reload } = useFetch(getVenues, []);
  const venues = data ?? [];
  const [lead, ...rest] = t("hero_title").split(" — ");
  const chips = [t("x_voice"), ...STACK, t("x_risk"), "3D"];

  return (
    <main className="ex ex-x" id="top">
      <header className="ex-top x-nav">
        <Link className="brand x-pill" to="/" aria-label="Qadam — главная">
          <Mark />
          <span>QADAMX</span>
        </Link>
        <div className="x-pill x-pill--actions">
          <LangSwitch />
          <Link className="x-round" to="/login" aria-label={t("x_sign_in")}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <circle cx="12" cy="8" r="3.6" />
              <path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4" />
            </svg>
          </Link>
        </div>
      </header>

      <section className="hero x-hero">
        <div className="hero-copy">
          <p className="x-status">
            <span className="x-live" aria-hidden="true" /> {t("x_status")}
            <span>{t("x_city")}</span>
            <span>
              {time} {t("x_time")}
            </span>
          </p>
          <h1>
            {rest.length ? (
              <>
                <span>{lead} —</span>{" "}
                <span className="x-dim">{rest.join(" — ")}</span>
              </>
            ) : (
              lead
            )}
          </h1>
          <p className="x-lede">{t("hero_text")}</p>
          <div className="actions">
            <Link className="btn btn--primary x-btn x-btn--blue" to="/seller">
              {t("seller_cabinet")}
              <Arrow />
            </Link>
            <a className="btn btn--quiet x-btn x-btn--ghost" href="#venues">
              {t("find_shop")}
              <Arrow />
            </a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <HeroDemo />
        </div>
      </section>

      <ul className="x-facts">
        {(["x_fact_a", "x_fact_b", "x_fact_c", "x_fact_d"] as const).map(
          (key, i) => (
            <li key={key} style={{ animationDelay: `${0.1 + i * 0.08}s` }}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              {t(key)}
            </li>
          ),
        )}
      </ul>

      <section className="x-stack" aria-label={t("x_stack")}>
        <div className="x-marquee">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined}>
              {chips.map((chip) => (
                <li key={chip}>{chip}</li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      <div className="x-dark">
        <p className="x-statement">
          {t("x_statement_a")}
          <span className="x-blue">{t("x_statement_b")}</span>
          <span className="x-dim">{t("x_statement_c")}</span>
        </p>

        <div className="x-head">
          <span className="x-label">{t("x_how_label")}</span>
          <span className="x-head-sub">{t("x_how_sub")}</span>
        </div>
        <HowItWorks />

        <section aria-labelledby="ml-h" className="x-ai">
          <div className="x-head">
            <span className="x-label">{t("x_ai_label")}</span>
          </div>
          <h2 id="ml-h" className="x-title">
            {t("x_ai_title_a")}{" "}
            <span className="x-dim">{t("x_ai_title_b")}</span>
          </h2>
          <div className="deep-strip">
            <article className="deep-tile x-card x-card--grey">
              <span className="x-num">01</span>
              <h3>{t("ml_dl_title")}</h3>
              <p>{t("ml_dl_text")}</p>
              <div className="tags">
                <span className="tag">Conv1D · GRU · LSTM</span>
                <span className="tag">{t("ml_tag_hosted")}</span>
              </div>
            </article>
            <article className="deep-tile x-card x-card--blue">
              <span className="x-num">02</span>
              <h3>{t("ml_rag_title")}</h3>
              <p>{t("ml_rag_text")}</p>
              <div className="tags">
                <span className="tag">RAG</span>
                <span className="tag">Gemini</span>
              </div>
            </article>
            <article className="deep-tile x-card x-card--black">
              <span className="x-num">03</span>
              <h3>{t("ml_risk_title")}</h3>
              <p>{t("ml_risk_text")}</p>
              <div className="tags">
                <span className="tag">{t("ml_tag_live")}</span>
                <span className="tag">{t("ml_tag_free")}</span>
              </div>
            </article>
          </div>
        </section>
      </div>

      <section id="kazakhstan" className="x-venues">
        <KazakhstanMap />
      </section>

      <section id="venues" aria-labelledby="venues-h" className="x-venues">
        <div className="x-head">
          <span className="x-label">{t("map_label")}</span>
        </div>
        <h2 id="venues-h" className="x-title">
          <span className="sr-only">{t("venues")}. </span>
          <span aria-hidden="true">
            {t("map_title_a")} <span className="x-dim">{t("map_title_b")}</span>
          </span>
        </h2>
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
            <>
              <VenueList venues={venues} />
              <p className="tmap-more">
                <Link className="btn" to="/venues">
                  {t("map_all")} <span aria-hidden="true">→</span>
                </Link>
              </p>
            </>
          )}
        </State>
      </section>
      <MalBazarSection />

      <footer className="x-footer">
        <div className="x-footer-row">
          <p>{t("x_footer_note")}</p>
          <a href="#top">{t("x_footer_top")} ↑</a>
        </div>
        <div className="x-footer-row x-footer-small">
          <span>© 2026 Qadam · Қазақстан</span>
          <span>MIT</span>
        </div>
      </footer>
    </main>
  );
}
