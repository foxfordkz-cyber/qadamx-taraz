import { lazy, Suspense, useMemo, useState } from "react";
import { useI18n } from "../../../shared/i18n";
import { formatKZT } from "../../../shared/format";
import { Button, Card, Spinner } from "../../../shared/ui";
import { hasWebGL } from "../../explore/webgl";
import { landscapeCells, type Cell } from "./landscapeModel";
import type { AnalyticsSnapshot } from "./model";
import "./landscape.css";

const Scene = lazy(() => import("./LandscapeScene"));

const WEEKDAYS = {
  ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  kk: ["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"],
};

/** Daily sales as a rotatable 3D bar landscape (week × weekday); the numbers are also in a table. */
export function SalesLandscape({ snapshot }: { snapshot: AnalyticsSnapshot }) {
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const [series, setSeries] = useState<"sales_minor" | "receipts_minor">(
    "sales_minor",
  );
  const [view, setView] = useState<"table" | "3d">("table");
  const webgl = useMemo(() => hasWebGL(), []);
  const { cells, weeks } = useMemo(
    () => landscapeCells(snapshot, series),
    [snapshot, series],
  );
  const [picked, setPicked] = useState<Cell | null>(null);
  const current = picked ?? cells[cells.length - 1] ?? null;
  const names = WEEKDAYS[locale === "kk" ? "kk" : "ru"];
  const byCell = new Map(cells.map((c) => [`${c.week}:${c.weekday}`, c]));
  return (
    <Card className="landscape-card" aria-labelledby="landscape-title">
      <div className="landscape-head">
        <h2 id="landscape-title">
          {t("Апта мен күн бойынша сатылым", "Продажи по неделям и дням")}
        </h2>
        <div className="analytics-series" role="group">
          <Button
            variant="ghost"
            aria-pressed={series === "sales_minor"}
            onClick={() => setSeries("sales_minor")}
          >
            {t("Сатылым сомасы", "Сумма продаж")}
          </Button>
          <Button
            variant="ghost"
            aria-pressed={series === "receipts_minor"}
            onClick={() => setSeries("receipts_minor")}
          >
            {t("Алынған ақша", "Полученные деньги")}
          </Button>
        </div>
        {webgl && (
          <div className="analytics-series" role="group">
            <Button
              variant="ghost"
              aria-pressed={view === "table"}
              onClick={() => setView("table")}
            >
              {t("Кесте", "Таблица")}
            </Button>
            <Button
              variant="ghost"
              aria-pressed={view === "3d"}
              onClick={() => setView("3d")}
            >
              3D
            </Button>
          </div>
        )}
      </div>
      {view === "3d" && webgl && (
        <>
          <div className="landscape-canvas">
            <Suspense fallback={<Spinner />}>
              <Scene
                cells={cells}
                weeks={weeks}
                selected={current?.date ?? null}
                onSelect={setPicked}
              />
            </Suspense>
          </div>
          <p className="muted landscape-hint">
            {t(
              "Айналдыру: сүйреңіз. Бағанға тиіп, нақты соманы көріңіз.",
              "Вращайте перетаскиванием. Коснитесь столбца, чтобы увидеть точную сумму.",
            )}
          </p>
        </>
      )}
      {current && (
        <p className="landscape-selected" role="status">
          <strong>{current.date}</strong> · {names[current.weekday]} ·{" "}
          {formatKZT(current.value, locale)} · {t("сатылым саны", "продаж")}:{" "}
          {current.count}
        </p>
      )}
      <div className="landscape-table-wrap">
        <table className="landscape-table">
          <caption className="sr-only">
            {t("Апта мен күн бойынша сомалар", "Суммы по неделям и дням")}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t("Апта", "Неделя")}</th>
              {names.map((n) => (
                <th key={n} scope="col">
                  {n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: weeks }, (_, week) => (
              <tr key={week}>
                <th scope="row">{week + 1}</th>
                {names.map((n, weekday) => {
                  const cell = byCell.get(`${week}:${weekday}`);
                  return (
                    <td key={n}>
                      {cell ? (
                        <button
                          type="button"
                          className="landscape-cell"
                          onClick={() => setPicked(cell)}
                          aria-label={`${cell.date}: ${formatKZT(cell.value, locale)}`}
                        >
                          {formatKZT(cell.value, locale)}
                        </button>
                      ) : (
                        "–"
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
