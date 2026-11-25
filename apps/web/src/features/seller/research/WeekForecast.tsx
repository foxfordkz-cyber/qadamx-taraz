import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { Card, ErrorState, Spinner } from "../../../shared/ui";
import { localDate } from "../../summary/Summary";

type Method = "cnn" | "weekly";
type Metrics = Record<Method, { mae: number; rmse: number }>;
type Day = { date: string; cnn: number; weekly: number; actual?: number };
type Report =
  | {
      state: "short" | "sparse";
      currency: string;
      available: number;
      required: number;
    }
  | {
      state: "ready";
      available: number;
      currency: string;
      selected: Method;
      fit_days: number;
      validation_start: string;
      validation_end: string;
      metrics: Metrics;
      week: Day[];
      test_metrics?: Metrics;
    };

export function WeekForecast({
  allowPublic = true,
}: {
  allowPublic?: boolean;
}) {
  const { scope, api } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const [source, setSource] = useState<"shop" | "uci">("shop");
  const publicData = source === "uci";
  const path = `/businesses/${business.id}/local-ai/deep-learning/week?source=${source}`;
  const q = useQuery({
    queryKey: [scope, business.id, "conv1d-week", source, localDate()],
    retry: false,
    staleTime: publicData ? Infinity : 60_000,
    queryFn: async ({ signal }) =>
      (await api.request(path, { signal })) as Report,
  });
  const report = q.data;
  const forecast = report?.state === "ready" ? report : null;
  const format = (minor: number) =>
    new Intl.NumberFormat("ru-KZ", { maximumFractionDigits: 2 }).format(
      minor / 100,
    );
  const method = (m: Method) =>
    m === "cnn"
      ? "Conv1D"
      : t("Өткен аптаны қайталау", "Повтор прошлой недели");
  const metricTable = (m: Metrics) => (
    <div className="neural-table">
      <table>
        <thead>
          <tr>
            <th>{t("Әдіс", "Метод")}</th>
            <th>MAE</th>
            <th>RMSE</th>
          </tr>
        </thead>
        <tbody>
          {(["cnn", "weekly"] as const).map((key) => (
            <tr key={key}>
              <th scope="row">{method(key)}</th>
              <td>{format(m[key].mae)}</td>
              <td>{format(m[key].rmse)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <Card id="weekly-forecast">
      <h2>
        {t("Алдағы жеті күннің сатылымы", "Продажи на ближайшие семь дней")}
      </h2>
      <p>
        {t(
          "Conv1D соңғы 14 күнді оқып, аптаның әр күніне болжам береді. Екі әдістің өткен төрт аптадағы қатесін салыстырып, жоспарға қайсысын алу керегін көрсетеміз.",
          "Conv1D читает последние 14 дней и прогнозирует продажи на каждый день недели. Для плана выбирается метод с меньшей средней абсолютной ошибкой за четыре предыдущие недели.",
        )}
      </p>
      {allowPublic && (
        <nav
          className="neural-tabs"
          aria-label={t("Болжам дерегі", "Данные прогноза")}
        >
          <button
            type="button"
            aria-pressed={!publicData}
            onClick={() => setSource("shop")}
          >
            {t("Менің дүкенім", "Мой магазин")}
          </button>
          <button
            type="button"
            aria-pressed={publicData}
            onClick={() => setSource("uci")}
          >
            {t("UCI дерегінде тексеру", "Проверить на данных UCI")}
          </button>
        </nav>
      )}
      <p>
        <strong>
          {publicData
            ? "UCI Online Retail · UK · GBP"
            : business.name + " · KZT"}
        </strong>
      </p>
      {q.isError ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : q.isPending ? (
        <Spinner />
      ) : report?.state === "short" ? (
        <p role="status">
          {t("Дүкеннің толық күндері", "Полных дней в истории магазина")} ·{" "}
          {report.available} / {report.required}.{" "}
          {t(
            "Өз дүкеніңізге болжам алу үшін тағы",
            "Для прогноза магазина осталось накопить дней",
          )}{" "}
          {report.required - report.available}.
        </p>
      ) : report?.state === "sparse" ? (
        <p role="status">
          {t(
            "Оқыту кезеңінде кемінде 14 сатылымы бар күн және кемінде екі түрлі күндік сома қажет.",
            "В обучающей части нужны минимум 14 дней с продажами и хотя бы два различных дневных значения.",
          )}
        </p>
      ) : (
        forecast && (
          <>
            <div className="neural-values">
              <div>
                <span>
                  {t("Аптаға жоспар", "План на неделю")} · {forecast.currency}
                </span>
                <strong>
                  {format(
                    forecast.week.reduce(
                      (sum, row) => sum + row[forecast.selected],
                      0,
                    ),
                  )}
                </strong>
              </div>
              <div>
                <span>
                  {t(
                    "Валидация бойынша таңдалған әдіс",
                    "Метод по результатам валидации",
                  )}
                </span>
                <strong>{method(forecast.selected)}</strong>
              </div>
            </div>
            <div className="neural-table">
              <table>
                <caption>
                  {forecast.week[0].date} — {forecast.week[6].date} ·{" "}
                  {forecast.currency}
                </caption>
                <thead>
                  <tr>
                    <th>{t("Күн", "Дата")}</th>
                    <th>Conv1D</th>
                    <th>{t("Өткен апта", "Прошлая неделя")}</th>
                    {publicData && <th>{t("Нақты", "Факт")}</th>}
                  </tr>
                </thead>
                <tbody>
                  {forecast.week.map((d) => (
                    <tr key={d.date}>
                      <th scope="row">{d.date}</th>
                      <td>{format(d.cnn)}</td>
                      <td>{format(d.weekly)}</td>
                      {d.actual !== undefined && <td>{format(d.actual)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {forecast.test_metrics && (
              <>
                <h3>
                  {t("Тест аптасындағы қате", "Ошибка на тестовой неделе")} ·{" "}
                  {forecast.currency}
                </h3>
                {metricTable(forecast.test_metrics)}
              </>
            )}
            <details>
              <summary>
                {t("Модель қалай таңдалды?", "Как выбрали метод?")}
              </summary>
              <p>
                {forecast.validation_start} — {forecast.validation_end}.{" "}
                {t("Бастапқы оқыту күндері", "Дней исходного обучения")} ·{" "}
                {forecast.fit_days}.{" "}
                {t(
                  "Әр жеті күндік болжам сол сәтте белгілі тарихтан жасалады. Екі әдістің MAE мәндері тең болса, өткен апта алынады. Соңғы Conv1D болжамы қолжетімді толық тарихпен қайта оқытылады.",
                  "Каждую из четырёх недель прогнозируем по истории, известной к её началу. При равном MAE берём прошлую неделю. Для итогового прогноза Conv1D переобучается на всей доступной истории в пределах 365 дней.",
                )}
              </p>
              {metricTable(forecast.metrics)}
            </details>
          </>
        )
      )}
    </Card>
  );
}
