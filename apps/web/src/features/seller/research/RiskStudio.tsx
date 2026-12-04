import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { formatKZT } from "../../../shared/format";
import {
  Button,
  Card,
  Input,
  Select,
  Spinner,
  ErrorState,
} from "../../../shared/ui";
import { localDate, useSummary } from "../../summary/Summary";
import { RiskReport } from "./ResearchPage";
import { demoRisk, readRisk, researchQuery } from "./data";
import { ShopPattern } from "./ShopStudio";
import { WeekForecast } from "./WeekForecast";
import { RangeForecast } from "./RangeForecast";
import { riskScenario, type ScenarioInputs } from "./riskScenario";
import { priceCheck, type PriceInputs } from "./priceCheck";

export type RiskTab = "cash" | "price" | "debt" | "pattern" | "forecast";
export const riskTabs: RiskTab[] = [
  "cash",
  "price",
  "debt",
  "pattern",
  "forecast",
];

export function RiskStudio({ initialTab = "cash" }: { initialTab?: RiskTab }) {
  const { locale } = useI18n();
  const { business } = useBusiness();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const [tab, setTab] = useState<string>(initialTab);
  const summary = useSummary();
  return (
    <section className="neural-lab risk-studio">
      <header className="neural-cover">
        <div>
          <h1>{t("Бизнес тәуекелдері", "Риски бизнеса")}</h1>
          <p>
            {business.name} ·{" "}
            {t(
              "Ақша тапшылығын алдын ала есептеңіз. Қай қарызға назар аудару керегін анықтаңыз.",
              "Рассчитайте возможную нехватку денег и определите, какие долги требуют внимания.",
            )}
          </p>
        </div>
      </header>
      {summary.isError ? (
        <ErrorState
          error={summary.error}
          retry={() => void summary.refetch()}
        />
      ) : !summary.data ? (
        <Spinner />
      ) : (
        <div className="ledger-stats">
          <Card>
            <p>
              {t("Бүгінгі сатылым", "Продажи сегодня")} · {localDate()}
            </p>
            <strong>{formatKZT(summary.data.sales, locale)}</strong>
          </Card>
          <Card>
            <p>{t("Бүгін түскен ақша", "Поступления сегодня")}</p>
            <strong>{formatKZT(summary.data.receipts, locale)}</strong>
          </Card>
          <Card>
            <p>{t("Қайтарылмаған қарыз", "Непогашенный долг")}</p>
            <strong>{formatKZT(summary.data.balance, locale)}</strong>
          </Card>
        </div>
      )}
      <nav
        className="neural-tabs"
        aria-label={t("Тәуекел құралдары", "Инструменты риска")}
      >
        {[
          ["cash", t("Ақша тапшылығы", "Нехватка денег")],
          ["price", t("Баға мен жеңілдік", "Цена и скидка")],
          ["debt", t("Қарыздар", "Долги")],
          ["pattern", t("Сатылымдағы ауытқу", "Отклонения продаж")],
          ["forecast", t("7 күндік болжам", "Прогноз на 7 дней")],
        ].map(([key, name]) => (
          <button
            type="button"
            key={key}
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
          >
            {name}
          </button>
        ))}
      </nav>
      {tab === "cash" ? (
        <CashRisk />
      ) : tab === "price" ? (
        <PriceRisk />
      ) : tab === "debt" ? (
        <DebtRisk />
      ) : tab === "pattern" ? (
        <>
          <Card>
            <p>
              {t(
                "Белгіленген кезеңнің себебін сатылым тарихынан тексеріңіз. Ауытқу сатылымның өсуінен де пайда болуы мүмкін.",
                "Сверьте отмеченный период с историей продаж. Отклонение может отражать и рост продаж.",
              )}
            </p>
            <Link to="/seller/history">
              {t("Операциялар тарихы", "История операций")}
            </Link>
          </Card>
          <ShopPattern />
        </>
      ) : (
        <>
          <Card>
            <p>
              {t(
                "Болжам сатылым көлемін бағалайды. Ақша түсуі төлем үлесіне байланысты. Сценарийге өзіңіз тексерген соманы енгізіңіз.",
                "Прогноз оценивает продажи. Поступления зависят от доли оплаты. В сценарий внесите сумму после проверки прогноза.",
              )}
            </p>
          </Card>
          <WeekForecast allowPublic={false} />
          <RangeForecast />
        </>
      )}
    </section>
  );
}

function CashRisk() {
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const money = (v: number) => formatKZT(v, locale);
  const [values, setValues] = useState<ScenarioInputs>({
    cash: "",
    sales: "",
    fixed: "",
    variable: "",
    collected: "",
  });
  const [paid, setPaid] = useState(100);
  const [drop, setDrop] = useState(20);
  const base = riskScenario(values, paid, 0);
  const stress = riskScenario(values, paid, drop);
  const labels: Record<keyof ScenarioInputs, string> = {
    cash: t("Қазір қолдағы ақша", "Деньги на руках сейчас"),
    sales: t("7 күндегі күтілетін сатылым", "Ожидаемые продажи за 7 дней"),
    fixed: t("7 күндік тұрақты шығын", "Постоянные расходы за 7 дней"),
    variable: t("Осы сатылымның өзіндік құны", "Себестоимость этих продаж"),
    collected: t(
      "7 күнде күтілетін қарыз қайтарымы",
      "Ожидаемые погашения за 7 дней",
    ),
  };
  return (
    <Card>
      <h2>
        {t("Келесі 7 күнге стресс-тест", "Стресс-тест на ближайшие 7 дней")}
      </h2>
      <p>
        {t(
          "Өз сандарыңызды енгізіңіз. Тұрақты шығынға жалдау мен басқа міндетті төлемдерді қосыңыз. Өзіндік құн толық осы аптада төленеді деп есептеледі. Сомалар сақталмайды.",
          "Введите свои суммы. В постоянные расходы включите аренду и другие обязательные платежи. Себестоимость предполагается полностью оплаченной на этой неделе. Суммы не сохраняются.",
        )}
      </p>
      <div className="neural-controls">
        {(Object.keys(labels) as (keyof ScenarioInputs)[]).map((key) => (
          <Input
            key={key}
            label={labels[key] + ", ₸"}
            inputMode="decimal"
            value={values[key]}
            onChange={(e) => setValues({ ...values, [key]: e.target.value })}
          />
        ))}
        <Select
          label={t(
            "Сатылымның бірден төленетін бөлігі",
            "Доля немедленной оплаты",
          )}
          value={paid}
          onChange={(e) => setPaid(Number(e.target.value))}
        >
          {[100, 75, 50, 25, 0].map((x) => (
            <option key={x} value={x}>
              {x}%
            </option>
          ))}
        </Select>
        <Select
          label={t("Сатылымның төмендеуі", "Снижение продаж")}
          value={drop}
          onChange={(e) => setDrop(Number(e.target.value))}
        >
          {[10, 20, 30, 50].map((x) => (
            <option key={x} value={x}>
              {x}%
            </option>
          ))}
        </Select>
      </div>
      {!base || !stress ? (
        <p role="status">
          {t(
            "Барлық бес соманы енгізіңіз. Шығын немесе қайтарым болмаса, 0 жазыңыз. Теріс және тым үлкен сомалар қабылданбайды.",
            "Введите все пять сумм. При отсутствии расходов или погашений укажите 0. Отрицательные и слишком большие суммы не принимаются.",
          )}
        </p>
      ) : (
        <section aria-live="polite" className="risk-results">
          <h3>
            {stress.endCash < 0
              ? t("Сценарийде ақша жетіспейді", "В сценарии не хватает денег")
              : stress.withoutCollection < 0
                ? t(
                    "Қарыз қайтарымына тәуелділік бар",
                    "Есть зависимость от погашений",
                  )
                : t(
                    "Сценарийдегі төлемдерге ақша жетеді",
                    "Денег хватает на платежи сценария",
                  )}
          </h3>
          <p>
            {t(
              "Есеп сіз енгізген болжамдарға негізделген. Шығынсыз жұмысқа кепілдік бермейді. Апта ішіндегі төлем күндері есептелмеген.",
              "Расчёт основан на ваших предположениях и не гарантирует отсутствие убытков. Даты платежей внутри недели не учтены.",
            )}
          </p>
          <div className="neural-table">
            <table>
              <thead>
                <tr>
                  <th>{t("Көрсеткіш", "Показатель")}</th>
                  <th>{t("Бастапқы жоспар", "Исходный план")}</th>
                  <th>
                    {t("Сатылым төмендесе", "При снижении продаж")} {drop}%
                  </th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["stressedSales", t("Сатылым", "Продажи")],
                    [
                      "receipts",
                      t("Жаңа сатылымнан түсім", "Поступления от новых продаж"),
                    ],
                    [
                      "profit",
                      t(
                        "Сатылым − өзіндік құн − тұрақты шығын",
                        "Продажи − себестоимость − постоянные расходы",
                      ),
                    ],
                    [
                      "endCash",
                      t("Апта соңындағы ақша", "Деньги к концу недели"),
                    ],
                    [
                      "withoutCollection",
                      t(
                        "Қарыз қайтарылмаса қалған ақша",
                        "Остаток без погашений долгов",
                      ),
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <tr key={key}>
                    <th>{label}</th>
                    <td>{money(base[key])}</td>
                    <td>{money(stress[key])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {t("Шығынды жабатын сатылым", "Продажи для покрытия затрат")} ·{" "}
            <strong>
              {base.breakEven === null
                ? t("Оң маржа қажет", "Нужна положительная маржа")
                : money(base.breakEven)}
            </strong>
          </p>
          <h3>{t("Неге назар аудару керек", "Что требует внимания")}</h3>
          <ul>
            {stress.gap > 0 && (
              <li>
                {t("Төлем тапшылығы", "Дефицит для платежей")} ·{" "}
                {money(stress.gap)}.{" "}
                {t(
                  "Жаңа сатып алуды жоспарламас бұрын міндетті төлемдер мен қолдағы ақшаны тексеріңіз.",
                  "Перед новой закупкой проверьте обязательные платежи и доступные деньги.",
                )}
              </li>
            )}
            {stress.profit < 0 && (
              <li>
                {t(
                  "Жоспарланған түсім шығындарды жаппайды. Өзіндік құнды, тұрақты шығындарды және бағаны қайта тексеріңіз.",
                  "Плановая выручка не покрывает затраты. Перепроверьте себестоимость, постоянные расходы и цену.",
                )}
              </li>
            )}
            {stress.withoutCollection < 0 && (
              <li>
                {t(
                  "Қарыз кеш қайтарылса, ақша жетіспейді. Клиенттермен төлем күнін нақтылаңыз.",
                  "При задержке погашений возникает нехватка денег. Уточните даты платежей с клиентами.",
                )}
              </li>
            )}
            <li>
              {t(
                "Қолдағы ақша мен төлем күндерін апта ішінде қайта тексеріңіз.",
                "Перепроверяйте доступные деньги и даты платежей в течение недели.",
              )}
            </li>
          </ul>
        </section>
      )}
    </Card>
  );
}

function PriceRisk() {
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const money = (v: number) => formatKZT(v, locale);
  const [values, setValues] = useState<PriceInputs>({
    cost: "",
    price: "",
    units: "",
  });
  const [discount, setDiscount] = useState(0);
  const [target, setTarget] = useState(20);
  const r = priceCheck(values, discount, target);
  const labels: Record<keyof PriceInputs, string> = {
    cost: t("Бір тауардың сатып алу бағасы, ₸", "Закупочная цена единицы, ₸"),
    price: t("Сөредегі баға, ₸", "Цена на полке, ₸"),
    units: t("7 күнде сатылатын саны, дана", "Продастся за 7 дней, шт."),
  };
  const tone = !r ? "" : r.loss ? "risk-bad" : r.thin ? "risk-warn" : "risk-ok";
  return (
    <Card>
      <h2>
        {t("Шығынға кірмейтін баға мен жеңілдік", "Цена и скидка без убытка")}
      </h2>
      <p>
        {t(
          "Тауарды сатпас бұрын тексеріңіз: жеңілдіктен кейін пайда қала ма, ең төменгі қауіпсіз баға қанша. Сандар сақталмайды.",
          "Проверьте до продажи: останется ли прибыль после скидки и какая минимальная безопасная цена. Числа не сохраняются.",
        )}
      </p>
      <div className="neural-controls">
        {(Object.keys(labels) as (keyof PriceInputs)[]).map((key) => (
          <Input
            key={key}
            label={labels[key]}
            inputMode={key === "units" ? "numeric" : "decimal"}
            value={values[key]}
            onChange={(e) => setValues({ ...values, [key]: e.target.value })}
          />
        ))}
        <Select
          label={t("Жеңілдік", "Скидка")}
          value={discount}
          onChange={(e) => setDiscount(Number(e.target.value))}
        >
          {[0, 5, 10, 15, 20, 30, 50].map((x) => (
            <option key={x} value={x}>
              {x}%
            </option>
          ))}
        </Select>
        <Select
          label={t("Қалаған маржа", "Желаемая маржа")}
          value={target}
          onChange={(e) => setTarget(Number(e.target.value))}
        >
          {[10, 15, 20, 25, 30, 40].map((x) => (
            <option key={x} value={x}>
              {x}%
            </option>
          ))}
        </Select>
      </div>
      {!r ? (
        <p role="status">
          {t(
            "Үш санды енгізіңіз. Баға 0-ден үлкен болуы керек, саны бүтін сан.",
            "Введите три числа. Цена больше 0, количество целое.",
          )}
        </p>
      ) : (
        <section aria-live="polite" className={"risk-results " + tone}>
          <h3>
            {r.loss
              ? t(
                  "Бұл бағамен әр сатылым шығын әкеледі",
                  "При этой цене каждая продажа убыточна",
                )
              : r.thin
                ? t(
                    "Пайда бар, бірақ қалаған маржадан төмен",
                    "Прибыль есть, но ниже желаемой маржи",
                  )
                : t("Баға қауіпсіз", "Цена безопасна")}
          </h3>
          <div className="ledger-stats">
            <Card>
              <p>{t("Жеңілдіктен кейінгі баға", "Цена после скидки")}</p>
              <strong>{money(r.sold)}</strong>
            </Card>
            <Card>
              <p>{t("Бір тауардан пайда", "Прибыль с единицы")}</p>
              <strong>{money(r.unitProfit)}</strong>
            </Card>
            <Card>
              <p>{t("7 күндік пайда", "Прибыль за 7 дней")}</p>
              <strong>{money(r.weekProfit)}</strong>
            </Card>
            <Card>
              <p>{t("Маржа", "Маржа")}</p>
              <strong>{r.marginPercent}%</strong>
            </Card>
          </div>
          <ul>
            <li>
              {t("Ең төменгі баға", "Минимальная цена")} ({target}%{" "}
              {t("маржа", "маржи")}
              {discount ? `, ${t("жеңілдік", "скидка")} ${discount}%` : ""}) ·{" "}
              <strong>{r.minPrice === null ? "—" : money(r.minPrice)}</strong>
            </li>
            <li>
              {t(
                "Шығынсыз берілетін ең үлкен жеңілдік",
                "Максимальная скидка без убытка",
              )}{" "}
              · <strong>{r.maxDiscount}%</strong>
            </li>
            {r.loss && (
              <li>
                {t(
                  "Жеңілдікті азайтыңыз немесе бағаны көтеріңіз. Сатып алу бағасын жеткізушімен қайта келісіңіз.",
                  "Уменьшите скидку или поднимите цену. Пересогласуйте закупочную цену с поставщиком.",
                )}
              </li>
            )}
          </ul>
          <p>
            {t(
              "Есеп тек тауар бағасын қамтиды: жалдау мен басқа шығындарды «Ақша тапшылығы» бөлімінде тексеріңіз.",
              "Расчёт учитывает только цену товара: аренду и прочие расходы проверьте во вкладке «Нехватка денег».",
            )}
          </p>
        </section>
      )}
    </Card>
  );
}

function DebtRisk() {
  const { api, scope } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  const [cursor, setCursor] = useState("");
  const q = useQuery(
    researchQuery({
      api,
      scope,
      businessId: business.id,
      enabled: true,
      demo: false,
      resource: "debt-risk",
      params: { limit: "25", ...(cursor ? { cursor } : {}) },
      sample: () => demoRisk(business.id),
      read: (v) => readRisk(v, business.id),
    }),
  );
  return (
    <Card>
      <h2>
        {locale === "kk"
          ? "Қай қарызды бірінші тексеру керек"
          : "Какие долги проверить первыми"}
      </h2>
      {q.isError ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : !q.data ? (
        <Spinner />
      ) : (
        <RiskReport snapshot={q.data} allowNavigation />
      )}
      <div className="actions">
        {cursor && (
          <Button variant="secondary" onClick={() => setCursor("")}>
            {locale === "kk" ? "Басына" : "В начало"}
          </Button>
        )}
        {q.data?.next_cursor && (
          <Button onClick={() => setCursor(q.data!.next_cursor!)}>
            {locale === "kk" ? "Келесі" : "Далее"}
          </Button>
        )}
      </div>
    </Card>
  );
}
