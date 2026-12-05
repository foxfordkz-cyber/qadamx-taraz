import { Link } from "react-router-dom";
import { useT } from "./i18n";
import type { Venue } from "./types";
import "./taraz-map.css";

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
