import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Link } from "react-router-dom";
import { useT } from "./i18n";
import type { Venue } from "./types";
import { hasWebGL } from "./webgl";
import "./taraz-map.css";

// three.js and the venue models load only when the map comes near the screen.
const Scene = lazy(() => import("./TarazMapScene"));

const tarazClock = () => {
  const parts = new Intl.DateTimeFormat("ru-KZ", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Almaty",
  }).formatToParts(new Date());
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return { hour, label: `${String(hour).padStart(2, "0")}:${minute}` };
};

const prefersReduced = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarsePointer = () =>
  typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;

/** Shops of a venue: the public API count, else the points on its model. */
export const shopCount = (v: Venue) =>
  v.shop_count ?? v.asset?.hotspots.length ?? 0;

/** Venue links without WebGL, and under the map on /venues. */
export function VenueList({ venues }: { venues: Venue[] }) {
  const { t, name } = useT();
  return (
    <ul className="tmap-list" aria-label={t("map_list")}>
      {venues.map((v, i) => (
        <li key={v.id} style={{ ["--i" as string]: i }}>
          <Link className="tmap-list-card" to={`/venues/${v.slug}`}>
            {v.asset ? (
              <img src={v.asset.poster_url} alt="" loading="lazy" />
            ) : (
              <span className="tmap-list-art" aria-hidden="true" />
            )}
            <span className="tmap-list-copy">
              <strong>{name(v)}</strong>
              <small>
                {t("map_shops")}: {shopCount(v)}
              </small>
            </span>
            <span className="tmap-list-go" aria-hidden="true">
              →
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Stylized 3D scheme of Taraz with the three venue models. Click or pick a venue: the
 * camera flies to it and a card shows the name, the shop count and a link to its shops.
 */
export function TarazMap({
  venues,
  showList = false,
}: {
  venues: Venue[];
  showList?: boolean;
}) {
  const { t, name, address, categoryName, lang } = useT();
  const [gl] = useState(hasWebGL);
  const [lost, setLost] = useState(false);
  const [reduced] = useState(prefersReduced);
  const [light] = useState(coarsePointer);
  const [clock, setClock] = useState(tarazClock);
  const [night, setNight] = useState(() => clock.hour < 7 || clock.hour >= 19);
  const [selected, setSelected] = useState<string | null>(null);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  // Only venues with a published 3D model stand on the map; the rest stay in the list.
  const onMap = useMemo(() => venues.filter((v) => v.asset), [venues]);
  const canDraw = gl && !lost && onMap.length > 0;

  useEffect(() => {
    const id = window.setInterval(() => setClock(tarazClock()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Load the scene a little before it scrolls in; stop drawing frames when it leaves.
  useEffect(() => {
    const el = stage.current;
    if (!canDraw || !el) return;
    if (typeof IntersectionObserver !== "function") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [canDraw]);

  const mapVenues = useMemo(
    () => onMap.map((v) => ({ slug: v.slug, name: name(v), asset: v.asset })),
    [onMap, lang], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const index = onMap.findIndex((v) => v.slug === selected);
  const venue = index >= 0 ? onMap[index] : undefined;

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && selected) {
      e.stopPropagation();
      setSelected(null);
    }
  };

  return (
    <div
      className={`tmap${night ? " tmap--night" : ""}${canDraw ? "" : " tmap--flat"}`}
      onKeyDown={onKey}
    >
      {canDraw ? (
        <div
          className="tmap-stage"
          ref={stage}
          role="region"
          aria-label={t("map_aria")}
        >
          {near ? (
            <Suspense fallback={<MapLoading />}>
              <Scene
                venues={mapVenues}
                selected={selected}
                night={night}
                reduced={reduced}
                active={onScreen}
                light={light}
                onSelect={setSelected}
                onLost={() => setLost(true)}
              />
            </Suspense>
          ) : (
            <MapLoading />
          )}

          <div className="tmap-top">
            <span className="tmap-chip">
              <span className="tmap-chip-dot" aria-hidden="true" />
              {t("conceptual")}
            </span>
            <div className="tmap-tools">
              <span className="tmap-clock">
                {t("map_now")} {clock.label}
              </span>
              <div
                className="tmap-switch"
                role="group"
                aria-label={t("map_light")}
              >
                <button
                  type="button"
                  aria-pressed={!night}
                  onClick={() => setNight(false)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="4.2" />
                    <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" />
                  </svg>
                  {t("map_day")}
                </button>
                <button
                  type="button"
                  aria-pressed={night}
                  onClick={() => setNight(true)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
                  </svg>
                  {t("map_night")}
                </button>
              </div>
            </div>
          </div>

          {venue ? (
            <article className="tmap-card" key={venue.slug} aria-live="polite">
              <button
                type="button"
                className="tmap-card-close"
                aria-label={t("map_close")}
                onClick={() => setSelected(null)}
              >
                ×
              </button>
              <span className="tmap-card-index">
                {String(index + 1).padStart(2, "0")} /{" "}
                {String(onMap.length).padStart(2, "0")}
              </span>
              <h3>{name(venue)}</h3>
              <p className="tmap-card-meta">
                {venue.is_demo ? t("venue_demo") : address(venue)}
              </p>
              <p className="tmap-card-count">
                <strong>{shopCount(venue)}</strong>
                <span>{t("map_shops")}</span>
              </p>
              {venue.categories.length > 0 && (
                <ul className="tmap-card-cats" aria-label={t("categories")}>
                  {venue.categories.map((c) => (
                    <li key={c}>{categoryName(c)}</li>
                  ))}
                </ul>
              )}
              {shopCount(venue) === 0 && (
                <p className="tmap-card-empty">
                  {t("map_empty")}{" "}
                  <Link to="/seller/catalog">
                    {t("map_join")} <span aria-hidden="true">→</span>
                  </Link>
                </p>
              )}
              <Link
                className="btn btn--primary tmap-card-go"
                to={`/venues/${venue.slug}`}
              >
                {t("map_view_shops")} <span aria-hidden="true">→</span>
              </Link>
            </article>
          ) : (
            <p className="tmap-hint">{t("map_hint")}</p>
          )}
        </div>
      ) : (
        <div className="tmap-off">
          {(!gl || lost) && (
            <p className="tmap-chip" role="status">
              {t("map_off")}
            </p>
          )}
          <VenueList venues={venues} />
        </div>
      )}

      {canDraw && (
        <div className="tmap-picks" role="group" aria-label={t("venues")}>
          {onMap.map((v, i) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={v.slug === selected}
              onClick={() => setSelected((s) => (s === v.slug ? null : v.slug))}
            >
              <span className="tmap-pick-n" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              {name(v)}
            </button>
          ))}
          <button
            type="button"
            className="tmap-pick-all"
            aria-pressed={!selected}
            onClick={() => setSelected(null)}
          >
            {t("overview")}
          </button>
        </div>
      )}

      <p className="tmap-note">{t("map_disclaimer")}</p>
      {showList && canDraw && <VenueList venues={venues} />}
    </div>
  );
}

function MapLoading() {
  const { t } = useT();
  return (
    <div className="tmap-loading" role="status" aria-busy="true">
      <span className="tmap-loading-grid" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} style={{ ["--i" as string]: i }} />
        ))}
      </span>
      {t("map_loading")}
    </div>
  );
}
