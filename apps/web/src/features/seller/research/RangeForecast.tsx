import { useQuery } from "@tanstack/react-query";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { Card, ErrorState, Spinner } from "../../../shared/ui";
import { localDate } from "../../summary/Summary";
import "./range-forecast.css";

type Day = { date: string; forecast: number; low: number; high: number };
type Report =
  | {
      state: "short" | "sparse";
      currency: string;
      available: number;
      required: number;
    }
  | {
      state: "ready";
      currency: string;
      available: number;
      holdout_days: number;
      margin: number;
      coverage: number;
      mae: { mlp: number; last_week: number };
      better_than_last_week: boolean;
      week: Day[];
    };

/** 7-day forecast with a range for shops that have 28+ days; the range is measured, not guessed. */
export function RangeForecast() {
  const { scope, api } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const q = useQuery({
    queryKey: [scope, business.id, "range-mlp", localDate()],
    retry: false,
    staleTime: 60_000,
    queryFn: async ({ signal }) =>
      (await api.request(`/businesses/${business.id}/lab/deep-learning/range`, {
        signal,
      })) as Report,
  });
  const report = q.data;
  const ready = report?.state === "ready" ? report : null;
  const money = (minor: number) =>
    new Intl.NumberFormat("ru-KZ", { maximumFractionDigits: 0 }).format(
      minor / 100,
    );
  const top = ready ? Math.max(1, ...ready.week.map((d) => d.high)) : 1;
  const pct = (minor: number) => `${Math.round((minor / top) * 100)}%`;
  return (
    <Card id="range-forecast" className="range-card">
      <h2>{t("Болжам және ауытқу аралығы", "Прогноз с диапазоном")}</h2>
      <p>
        {t(
          "Шағын нейрожелі (MLP) дүкеніңіздің өз күндерінен үйренеді — 28 күн жеткілікті. Аралық — модель соңғы 14 күнде жіберген қатенің 80-ші процентилі.",
          "Маленькая нейросеть (MLP) учится на днях вашего магазина — достаточно 28 дней. Диапазон — 80-й процентиль ошибки модели на последних 14 днях.",
        )}
      </p>
      {q.isError ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : q.isPending ? (
        <Spinner />
      ) : report?.state === "short" ? (
        <p role="status">
          {t("Дүкеннің толық күндері", "Полных дней в истории магазина")} ·{" "}
          {report.available} / {report.required}
        </p>
      ) : report?.state === "sparse" ? (
        <p role="status">
          {t(
            "Сатылымы бар күндер аз немесе соманың бәрі бірдей.",
            "Дней с продажами мало или суммы одинаковые.",
          )}
        </p>
      ) : (
        ready && (
          <>
            <ul className="range-bars" aria-hidden="true">
              {ready.week.map((d, i) => (
                <li key={d.date} style={{ animationDelay: `${i * 60}ms` }}>
                  <span
                    className="range-band"
                    style={{
                      bottom: pct(d.low),
                      height: `calc(${pct(d.high)} - ${pct(d.low)})`,
                    }}
                  />
                  <span
                    className="range-dot"
                    style={{ bottom: pct(d.forecast) }}
                  />
                  <small>{d.date.slice(5)}</small>
                </li>
              ))}
            </ul>
            <div className="neural-table">
              <table>
                <caption>
                  {ready.week[0].date} — {ready.week[6].date} · {ready.currency}
                </caption>
                <thead>
                  <tr>
                    <th>{t("Күн", "Дата")}</th>
                    <th>{t("Болжам", "Прогноз")}</th>
                    <th>{t("Төмен", "Мин.")}</th>
                    <th>{t("Жоғары", "Макс.")}</th>
                  </tr>
                </thead>
                <tbody>
                  {ready.week.map((d) => (
                    <tr key={d.date}>
                      <th scope="row">{d.date}</th>
                      <td>{money(d.forecast)}</td>
                      <td>{money(d.low)}</td>
                      <td>{money(d.high)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p role="status">
              {t("Орташа қате (MAE)", "Средняя ошибка (MAE)")}: MLP{" "}
              {money(ready.mae.mlp)} · {t("өткен апта", "прошлая неделя")}{" "}
              {money(ready.mae.last_week)}.{" "}
              {ready.better_than_last_week
                ? t(
                    "Модель өткен аптаны қайталаудан жақсы.",
                    "Модель точнее, чем повтор прошлой недели.",
                  )
                : t(
                    "Модель өткен аптаны қайталаудан жақсы емес — аралыққа сақтықпен қараңыз.",
                    "Модель не точнее повтора прошлой недели — относитесь к диапазону осторожно.",
                  )}
            </p>
          </>
        )
      )}
    </Card>
  );
}
