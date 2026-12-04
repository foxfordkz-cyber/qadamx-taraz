import { CashPlan, ShopPattern } from "./ShopStudio";
import { WeekForecast } from "./WeekForecast";
import { RangeForecast } from "./RangeForecast";
import { lazy, Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../../app/auth";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { Card, ErrorState, Select, Spinner } from "../../../shared/ui";
import { CourseworkLab } from "./CourseworkLab";
import { RiskStudio, riskTabs } from "./RiskStudio";
import "./neural-lab.css";

const BasketStudio = lazy(() => import("./BasketStudio"));
const StockStudio = lazy(() => import("./StockStudio"));
const models = ["MLP", "LSTM", "GRU"] as const;
type Model = (typeof models)[number];
type Method = Model | "Seasonal Naive";
type Tab =
  | "plan"
  | "pattern"
  | "week"
  | "compare"
  | "simulate"
  | "memory"
  | "anomalies"
  | "sources";
type Backtest = {
  dates: string[];
  actual: number[];
  forecasts: Record<Method, number[]>;
  metrics: Record<Method, { mae: number; rmse: number }>;
};
type Scenario = { start: string; end: string; forecast: number[] };
type Memory = {
  date: string;
  baseline: number;
  effects: { start: string; end: string; forecast: number; delta: number }[];
};
type Anomalies = {
  thresholds: Record<string, number>;
  calibration_count: number;
  windows: { start: string; end: string; score: number; total: number }[];
};

function useExperiment<T>(path: string, active: boolean) {
  const { api, scope } = useRuntime();
  const { business } = useBusiness();
  const url = `/businesses/${business.id}/lab/deep-learning/${path}`;
  return useQuery({
    queryKey: [scope, url],
    enabled: active,
    retry: false,
    staleTime: Infinity,
    queryFn: async ({ signal }) => (await api.request(url, { signal })) as T,
  });
}

export function NeuralLab({ tool }: { tool?: "basket" | "stock" }) {
  const { hash } = useLocation();
  const { demo, session, expired } = useAuth();
  const { scope } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  if (demo || expired || !session) {
    return (
      <Card>
        <h1>{locale === "kk" ? "Сауда студиясы" : "Студия продаж"}</h1>
        <p>
          {locale === "kk"
            ? "Зертхана тек тіркелген кабинетте жұмыс істейді — демо-режимде модельдер қосылмаған."
            : "Лаборатория работает только в зарегистрированном кабинете — в демо-режиме модели не подключены."}
        </p>
        <Link to="/seller">{locale === "kk" ? "Кабинетке" : "В кабинет"}</Link>
      </Card>
    );
  }
  if (tool)
    return (
      <Suspense fallback={<Spinner />}>
        {tool === "stock" ? (
          <StockStudio key={scope + business.id} />
        ) : (
          <BasketStudio key={scope + business.id} />
        )}
      </Suspense>
    );
  const riskTab = riskTabs.find((tab) => hash === `#${tab}`);
  if (!hash || hash === "#risk" || riskTab)
    return (
      <RiskStudio
        key={scope + business.id + hash}
        initialTab={riskTab ?? "cash"}
      />
    );
  return <Experiments key={scope + business.id} />;
}

function Experiments() {
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const { hash } = useLocation();
  const [tab, setTab] = useState<Tab>(
    hash === "#research-rag"
      ? "sources"
      : hash === "#coursework-lab"
        ? "compare"
        : hash === "#week"
          ? "week"
          : hash === "#anomalies"
            ? "anomalies"
            : "plan",
  );
  const [model, setModel] = useState<Model>("LSTM");
  const [h, setH] = useState(7);
  const [span, setSpan] = useState(7);
  const [percent, setPercent] = useState(25);
  const [quantile, setQuantile] = useState("95");
  const comparison = useExperiment<Backtest>(
    `compare/${h}`,
    tab === "compare" || tab === "simulate",
  );
  const scenario = useExperiment<Scenario>(
    `scenario?model=${model}&horizon=${h}&span=${span}&percent=${percent}`,
    tab === "simulate",
  );
  const memory = useExperiment<Memory>(`memory/${model}`, tab === "memory");
  const anomaly = useExperiment<Anomalies>("anomalies", tab === "anomalies");
  const tabs: [Tab, string][] = [
    ["compare", t("Модельдерді салыстыру", "Сравнение моделей")],
    ["simulate", t("Сценарий", "Сценарий")],
    ["memory", t("Жадыны тексеру", "Память модели")],
    ["anomalies", t("Ерекше кезеңдер", "Необычные периоды")],
    ["sources", t("Дереккөздер", "Источники")],
  ];
  const fmt = (x: number, digits = 2) =>
    x.toLocaleString(locale === "kk" ? "kk-KZ" : "ru-KZ", {
      maximumFractionDigits: digits,
    });
  const money = (x: number) => fmt(x) + " £";
  const signed = (x: number) => (x > 0 ? "+" : "") + money(x);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const r = comparison.data;
  const relevant =
    tab === "simulate"
      ? [comparison, scenario]
      : tab === "compare"
        ? [comparison]
        : tab === "memory"
          ? [memory]
          : tab === "anomalies"
            ? [anomaly]
            : [];
  const issue = relevant.find((q) => q.isError);
  const waiting = relevant.some((q) => q.isPending);
  const label = tabs.find(([k]) => k === tab)?.[1];
  const benchmark = tab !== "plan" && tab !== "pattern" && tab !== "week";
  const dayText = t("күн", "дн.");
  const intro: Record<Model, string> = {
    MLP: t(
      "MLP соңғы 28 күнді бір вектор ретінде оқиды.",
      "MLP читает последние 28 дней как один вектор.",
    ),
    LSTM: t(
      "LSTM тізбекті күн сайын оқып, нені сақтау мен ұмытуды жеке қақпалармен реттейді.",
      "LSTM читает дни по порядку. Отдельные затворы управляют записью и забыванием.",
    ),
    GRU: t(
      "GRU әр күн сайын өткен күй мен жаңа ақпаратты жаңарту қақпасы арқылы біріктіреді.",
      "GRU на каждом шаге смешивает прежнее состояние с новой информацией через затвор обновления.",
    ),
  };
  return (
    <section className="neural-lab" id="coursework-lab">
      <header className="neural-cover">
        <div>
          <h1>{t("Сауда студиясы", "Студия продаж")}</h1>
          <p>
            {t(
              "Бүгінгі түсімді жоспарлаңыз. Дүкенге тән сату ырғағы қай кезде өзгергенін тексеріңіз.",
              "Спланируйте поступления на сегодня и проверьте, когда изменился привычный ритм продаж вашего магазина.",
            )}
          </p>
        </div>
      </header>
      <nav
        className="neural-tabs"
        aria-label={t("Дүкен құралдары", "Инструменты магазина")}
      >
        <button
          type="button"
          aria-pressed={tab === "sources"}
          onClick={() => setTab("sources")}
        >
          {t("Зерттеу көмекшісі", "Помощник по вопросам")}
        </button>
        <Link className="basket-entry" to="/seller/deep-learning/basket">
          {t("Себетті толықтыру", "Дополнить корзину")} →
        </Link>
        <Link className="basket-entry" to="/seller/deep-learning/stock">
          {t("Тауар қорын жоспарлау", "Планирование запаса")} →
        </Link>
        <button
          type="button"
          aria-pressed={tab === "plan"}
          onClick={() => setTab("plan")}
        >
          {t("Күн жоспары", "План дня")}
        </button>
        <button
          type="button"
          aria-pressed={tab === "week"}
          onClick={() => setTab("week")}
        >
          {t("Апта болжамы", "Прогноз недели")}
        </button>
        <button
          type="button"
          aria-pressed={tab === "pattern"}
          onClick={() => setTab("pattern")}
        >
          {t("Сату ырғағы", "Ритм продаж")}
        </button>
        <button
          type="button"
          aria-pressed={benchmark}
          onClick={() => setTab("compare")}
        >
          {t("Модельдерді сынау", "Испытать модели")}
        </button>
      </nav>
      {tab === "plan" ? (
        <CashPlan />
      ) : tab === "week" ? (
        <>
          <WeekForecast />
          <RangeForecast />
        </>
      ) : tab === "pattern" ? (
        <ShopPattern />
      ) : (
        <>
          {tab !== "sources" && (
            <div className="neural-source">
              <strong>UCI Online Retail</strong>
              <span>
                {t(
                  "Ұлыбритания · күндік сатылым · GBP",
                  "Великобритания · дневные продажи · GBP",
                )}
              </span>
              <a href="/local/research-dataset.xlsx" download>
                {t("Деректерді жүктеу", "Скачать данные")} ↗
              </a>
            </div>
          )}
          <nav
            className="neural-tabs"
            aria-label={t("Тәжірибелер", "Эксперименты")}
          >
            {tabs.map(([key, name]) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={() => setTab(key)}
              >
                {name}
              </button>
            ))}
          </nav>
          {tab === "sources" ? (
            <CourseworkLab />
          ) : (
            <Card>
              <h2>{label}</h2>
              <div className="neural-controls">
                {tab !== "anomalies" && (
                  <Select
                    label={t("Модель", "Модель")}
                    value={model}
                    onChange={(e) => setModel(e.target.value as Model)}
                  >
                    {models.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </Select>
                )}
                {(tab === "compare" || tab === "simulate") && (
                  <Select
                    label={t("Болжам мерзімі", "Горизонт")}
                    value={h}
                    onChange={(e) => setH(Number(e.target.value))}
                  >
                    {[7, 30].map((v) => (
                      <option key={v} value={v}>
                        {v} {dayText}
                      </option>
                    ))}
                  </Select>
                )}
                {tab === "simulate" && (
                  <>
                    <Select
                      label={t(
                        "Өзгеретін соңғы күндер",
                        "Изменить последние дни",
                      )}
                      value={span}
                      onChange={(e) => setSpan(Number(e.target.value))}
                    >
                      {[1, 7, 14].map((v) => (
                        <option key={v} value={v}>
                          {v} {dayText}
                        </option>
                      ))}
                    </Select>
                    <Select
                      label={t("Сатылым өзгерісі", "Изменение продаж")}
                      value={percent}
                      onChange={(e) => setPercent(Number(e.target.value))}
                    >
                      {[-50, -25, 0, 25, 50].map((v) => (
                        <option key={v} value={v}>
                          {v > 0 ? "+" : ""}
                          {v}%
                        </option>
                      ))}
                    </Select>
                  </>
                )}
                {tab === "anomalies" && (
                  <Select
                    label={t("Валидация перцентилі", "Перцентиль валидации")}
                    value={quantile}
                    onChange={(e) => setQuantile(e.target.value)}
                  >
                    {[90, 95, 99].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </Select>
                )}
              </div>
              {tab !== "anomalies" && <p>{intro[model]}</p>}
              {issue ? (
                <ErrorState
                  error={issue.error}
                  retry={() => void issue.refetch()}
                />
              ) : waiting ? (
                <Spinner />
              ) : (
                <>
                  {tab === "compare" && r && (
                    <>
                      <p>
                        {t(
                          "Барлық модель 8 қарашаға дейінгі бірдей тарихтан бастайды. Баға кейінгі нақты сатылым бойынша есептеледі. MAE және RMSE неғұрлым төмен болса, қате соғұрлым аз.",
                          "Все модели стартуют с одной истории по 8 ноября. Оценка использует последующие фактические продажи. Чем меньше MAE и RMSE, тем меньше ошибка.",
                        )}
                      </p>
                      <div className="neural-table">
                        <table>
                          <caption>
                            {r.dates[0]} — {r.dates[r.dates.length - 1]} · GBP
                          </caption>
                          <thead>
                            <tr>
                              <th>{t("Әдіс", "Метод")}</th>
                              <th>MAE</th>
                              <th>RMSE</th>
                            </tr>
                          </thead>
                          <tbody>
                            {([...models, "Seasonal Naive"] as Method[])
                              .sort(
                                (a, b) => r.metrics[a].mae - r.metrics[b].mae,
                              )
                              .map((m) => (
                                <tr
                                  key={m}
                                  className={m === model ? "neural-chosen" : ""}
                                >
                                  <th>{m}</th>
                                  <td>{fmt(r.metrics[m].mae)}</td>
                                  <td>{fmt(r.metrics[m].rmse)}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                      <details key={model + h}>
                        <summary>
                          {t(
                            "Қатесі ең үлкен күндер",
                            "Дни с наибольшей ошибкой",
                          )}{" "}
                          · {model}
                        </summary>
                        <ol className="neural-list">
                          {r.dates
                            .map((d, i) => ({
                              d,
                              i,
                              error: r.forecasts[model][i] - r.actual[i],
                            }))
                            .sort(
                              (a, b) => Math.abs(b.error) - Math.abs(a.error),
                            )
                            .slice(0, 5)
                            .map(({ d, i, error }) => (
                              <li key={d}>
                                <strong>{d}</strong>
                                <span>
                                  {t("Нақты", "Факт")} {money(r.actual[i])} ·{" "}
                                  {t("Болжам", "Прогноз")}{" "}
                                  {money(r.forecasts[model][i])} · Δ{" "}
                                  {signed(error)}
                                </span>
                              </li>
                            ))}
                        </ol>
                      </details>
                    </>
                  )}
                  {tab === "simulate" && scenario.data && r && (
                    <>
                      <p>
                        {t(
                          "Тәжірибе тек таңдалған күндердің кірісін өзгертеді. Одан кейін модель өз болжамдарын келесі қадамға береді.",
                          "Меняются входные продажи только за выбранные дни. Далее модель подаёт собственный прогноз на следующий шаг.",
                        )}{" "}
                        <strong>
                          {scenario.data.start} — {scenario.data.end}
                        </strong>
                      </p>
                      <div className="neural-values">
                        {[
                          [
                            t("Бастапқы болжам", "Исходный прогноз"),
                            money(sum(r.forecasts[model])),
                          ],
                          [
                            t("Сценарий болжамы", "Прогноз сценария"),
                            money(sum(scenario.data.forecast)),
                          ],
                          [
                            t("Айырма", "Разница"),
                            signed(
                              sum(scenario.data.forecast) -
                                sum(r.forecasts[model]),
                            ),
                          ],
                        ].map(([k, v]) => (
                          <div key={k}>
                            <span>
                              {k} · {h} {dayText}
                            </span>
                            <strong>{v}</strong>
                          </div>
                        ))}
                      </div>
                      <details>
                        <summary>
                          {t("Күн бойынша болжам", "Прогноз по дням")}
                        </summary>
                        <ol className="neural-list">
                          {r.dates.map((d, i) => (
                            <li key={d}>
                              <strong>{d}</strong>
                              <span>
                                {money(r.forecasts[model][i])} →{" "}
                                {money(scenario.data!.forecast[i])}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </details>
                    </>
                  )}
                  {tab === "memory" && memory.data && (
                    <>
                      <p>
                        {t(
                          "28 күндік терезеде әр аптаны кезекпен сол апта күндерінің бұрынғы орташа сатылымымен алмастырамыз. Төменде келесі күн болжамына ең көп әсер еткен апта бірінші тұр.",
                          "Каждую неделю из 28-дневного окна по очереди заменяем более ранними средними для тех же дней недели. Первой показана неделя, замена которой сильнее всего изменила прогноз.",
                        )}
                      </p>
                      <p>
                        {memory.data.date} ·{" "}
                        {t("Бастапқы болжам", "Исходный прогноз")}{" "}
                        <strong>{money(memory.data.baseline)}</strong>
                      </p>
                      <ol className="neural-list">
                        {memory.data.effects.map((e) => (
                          <li key={e.start}>
                            <strong>
                              {e.start} — {e.end}
                            </strong>
                            <span>
                              {money(e.forecast)} · Δ {signed(e.delta)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </>
                  )}
                  {tab === "anomalies" && anomaly.data && (
                    <>
                      <p>
                        {t(
                          "Автокодер жеті күндік сатылымды үш санға сығып, қайта қалпына келтіреді. Қалпына келтіру қатесін валидациядағы апталармен салыстырамыз. Жоғары қате әдеттен тыс кезеңді көрсетеді, себебін анықтау үшін бастапқы деректерді қараңыз.",
                          "Автоэнкодер сжимает семь дней продаж до трёх чисел и восстанавливает неделю. Ошибку реконструкции сравниваем с окнами валидации. Высокая ошибка выделяет необычный период для проверки исходных данных.",
                        )}
                      </p>
                      <div className="neural-values">
                        <div>
                          <span>
                            {t("Шектен асқан терезелер", "Окон выше порога")}
                          </span>
                          <strong>
                            {
                              anomaly.data.windows.filter(
                                (v) =>
                                  v.score > anomaly.data!.thresholds[quantile],
                              ).length
                            }{" "}
                            / {anomaly.data.windows.length}
                          </strong>
                        </div>
                        <div>
                          <span>
                            {t("Шек", "Порог")} · P{quantile}
                          </span>
                          <strong>
                            {fmt(anomaly.data.thresholds[quantile], 4)}
                          </strong>
                        </div>
                      </div>
                      <h3>
                        {t(
                          "Қайта құру ең қиын үш кезең",
                          "Три самых трудных для реконструкции периода",
                        )}
                      </h3>
                      <ol className="neural-list">
                        {anomaly.data.windows.slice(0, 3).map((v) => (
                          <li key={v.end}>
                            <strong>
                              {v.start} — {v.end}
                            </strong>
                            <span>
                              {money(v.total)} · RMSE {fmt(v.score, 4)} ·{" "}
                              {v.score > anomaly.data!.thresholds[quantile]
                                ? t("шектен жоғары", "выше порога")
                                : t("шек ішінде", "в пределах порога")}
                            </span>
                          </li>
                        ))}
                      </ol>
                      <small>
                        {t(
                          "Қате стандартталған логарифмдік шкалада. Шек валидациядағы апталық терезелерден алынған.",
                          "Ошибка в стандартизованном логарифмическом масштабе. Порог рассчитан по недельным окнам валидации.",
                        )}{" "}
                        n = {anomaly.data.calibration_count}.
                      </small>
                    </>
                  )}
                </>
              )}
            </Card>
          )}
        </>
      )}
    </section>
  );
}
