import { useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../../../shared/i18n";
import {
  catalog,
  dates,
  methods,
  readUnits,
  report,
  selectedMethod,
  stockForecast,
  type StockMethod,
} from "./stockNetwork";
import "./basket-studio.css";
import "./stock-studio.css";

export default function StockStudio() {
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const [custom, setCustom] = useState(false);
  const [sku, setSku] = useState(0);
  const [week, setWeek] = useState(0);
  const [method, setMethod] = useState<StockMethod>(selectedMethod);
  const [stock, setStock] = useState("");
  const [upper, setUpper] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [values, setValues] = useState<string[]>(Array(8).fill(""));
  const item = catalog[sku];
  const history = custom
    ? values.map(readUnits)
    : item.weeks.slice(week, week + 8);
  const noSales = custom && history.every((v) => v === 0);
  const forecast =
    !noSales && history.every((v): v is number => v !== null)
      ? stockForecast(history, method)
      : null;
  const onHand = readUnits(stock);
  const target = forecast ? Math.ceil(forecast[upper ? 1 : 0]) : null;
  const quantity =
    target !== null && onHand !== null ? Math.max(0, target - onHand) : null;
  const unit = t("дана", "шт.");
  const format = (n: number, digits = 0) =>
    n.toLocaleString(locale === "kk" ? "kk-KZ" : "ru-KZ", {
      maximumFractionDigits: digits,
    });
  const names: Record<StockMethod, string> = {
    mlp: t("Квантильдік MLP", "Квантильная MLP"),
    rbf: t("RBF желісі", "Сеть RBF"),
    baseline: t("Өткен 8 аптаның статистикасы", "Статистика за 8 недель"),
  };
  const qtyInputProps = {
    type: "text",
    inputMode: "numeric" as const,
    maxLength: 7,
    autoComplete: "off",
  };
  function changeSource(isCustom: boolean) {
    setCustom(isCustom);
    setRevealed(false);
  }
  return (
    <section className="basket-studio stock-studio">
      <Link className="basket-back" to="/seller/deep-learning">
        ← {t("Сауда студиясы", "Студия продаж")}
      </Link>
      <header className="basket-intro">
        <div>
          <h1>{t("Тауар қорын жоспарлау", "Планирование запаса")}</h1>
          <p>
            {t(
              "Соңғы сегіз аптаның сатылымы бойынша келесі аптаға қанша дана дайындау керегін есептеңіз.",
              "Оцените, сколько единиц товара подготовить на следующую неделю по продажам за восемь недель.",
            )}
          </p>
        </div>
      </header>
      <nav
        className="neural-tabs"
        aria-label={t("Дерек режимі", "Источник данных")}
      >
        <button aria-pressed={!custom} onClick={() => changeSource(false)}>
          {t("Тарихи дерекпен тексеру", "Проверить на истории")}
        </button>
        <button aria-pressed={custom} onClick={() => changeSource(true)}>
          {t("Өз сандарым", "Свои числа")}
        </button>
      </nav>
      <div className="basket-panes">
        <section className="basket-panel stock-fields">
          <h2>{t("Сатылым тарихы", "История продаж")}</h2>
          {custom ? (
            <>
              <p>
                {t(
                  "Өз тауарыңыздың толық сегіз аптасын ретімен енгізіңіз. Модель Ұлыбритания дерегімен оқытылған. Осы дүкендегі дәлдігі бөлек тексеруді қажет етеді.",
                  "Введите продажи своего товара за восемь полных недель по порядку. Модели обучены на британских данных. Точность для вашего магазина требует отдельной проверки.",
                )}
              </p>
              <div className="stock-history">
                {values.map((v, i) => (
                  <label key={i}>
                    {t("Апта", "Неделя")} {i + 1}
                    <input
                      {...qtyInputProps}
                      value={v}
                      aria-invalid={v !== "" && readUnits(v) === null}
                      onChange={(e) =>
                        setValues(
                          values.map((old, j) =>
                            j === i ? e.target.value : old,
                          ),
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            </>
          ) : (
            <>
              <p>
                UCI Online Retail II ·{" "}
                {t(
                  "Ұлыбритания · нақты сатылған дана саны",
                  "Великобритания · фактические продажи в штуках",
                )}
              </p>
              <label>
                {t("Тауар", "Товар")}
                <select
                  value={sku}
                  onChange={(e) => {
                    setSku(Number(e.target.value));
                    setRevealed(false);
                  }}
                >
                  {catalog.map((p, i) => (
                    <option key={p.sku} value={i}>
                      {p.name} · {p.sku}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("Болжам аптасының басы", "Начало прогнозной недели")}
                <select
                  value={week}
                  onChange={(e) => {
                    setWeek(Number(e.target.value));
                    setRevealed(false);
                  }}
                >
                  {dates.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {t(
                  "Алдыңғы 8 апта, ертеден соңғысына қарай",
                  "Предыдущие 8 недель, от ранней к поздней",
                )}
              </p>
              <ol className="stock-series">
                {history.map((v, i) => (
                  <li key={i}>{format(v!)}</li>
                ))}
              </ol>
            </>
          )}
          <label>
            {t("Болжам әдісі", "Метод прогноза")}
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as StockMethod)}
            >
              {methods.map((m) => (
                <option key={m} value={m}>
                  {names[m]}
                </option>
              ))}
            </select>
          </label>
        </section>
        <section className="basket-panel basket-output stock-fields">
          <h2>{t("Келесі аптаға жоспар", "План на следующую неделю")}</h2>
          {forecast ? (
            <div className="stock-predictions" aria-live="polite">
              <div>
                <span>{t("Медианалық болжам", "Медианный прогноз")} · P50</span>
                <strong>
                  {format(Math.ceil(forecast[0]))} {unit}
                </strong>
              </div>
              <div>
                <span>{t("Жоғарғы болжам", "Верхний прогноз")} · P90</span>
                <strong>
                  {format(Math.ceil(forecast[1]))} {unit}
                </strong>
              </div>
            </div>
          ) : (
            <p role="status">
              {noSales
                ? t(
                    "Осы сегіз аптада сатылым тіркелмеген. Болжам үшін сатылымы бар кезең қажет.",
                    "За все восемь недель продажи нулевые. Для оценки нужен период с продажами.",
                  )
                : t(
                    "Болжам үшін сегіз аптаға да 0 мен 1 000 000 аралығындағы бүтін сан енгізіңіз.",
                    "Для прогноза введите восемь целых чисел от 0 до 1 000 000.",
                  )}
            </p>
          )}
          <label>
            {t("Жоспарлау деңгейі", "Уровень запаса")}
            <select
              value={upper ? "90" : "50"}
              onChange={(e) => setUpper(e.target.value === "90")}
            >
              <option value="50">
                P50 · {t("әдеттегі сатылым", "обычные продажи")}
              </option>
              <option value="90">P90 · {t("қосымша қор", "с запасом")}</option>
            </select>
          </label>
          <label>
            {t("Қолдағы қор, дана", "Остаток на складе, шт.")}
            <input
              {...qtyInputProps}
              value={stock}
              placeholder={t("Қалдықты енгізіңіз", "Введите остаток")}
              aria-invalid={stock !== "" && onHand === null}
              onChange={(e) => setStock(e.target.value)}
            />
          </label>
          <div className="stock-balance" aria-live="polite">
            <span>{t("Жоспарға қосымша керек", "Дополнительно к плану")}</span>
            <strong>
              {quantity === null ? "—" : format(quantity) + " " + unit}
            </strong>
          </div>
          {stock !== "" && onHand === null && (
            <p role="status">
              {t(
                "Қалдыққа 0 мен 1 000 000 аралығындағы бүтін сан енгізіңіз.",
                "Остаток должен быть целым числом от 0 до 1 000 000.",
              )}
            </p>
          )}
          {!custom &&
            (revealed ? (
              <p className="basket-proof" role="status">
                {t("Нақты сатылғаны", "Фактически продано")}{" "}
                <strong>
                  {format(item.weeks[week + 8])} {unit}
                </strong>
              </p>
            ) : (
              <button
                className="basket-action"
                onClick={() => setRevealed(true)}
              >
                {t("Нақты сатылымды ашу", "Открыть фактические продажи")}
              </button>
            ))}
        </section>
      </div>
      <section className="basket-panel stock-results">
        <h2>{t("Модельдерді тексеру нәтижесі", "Проверка точности")}</h2>
        <p>
          {t(
            "2010 жылғы қарашадағы төрт апта, 80 тауар. Әдепкі әдіс алдыңғы сегіз аптаның квантильдік қатесі бойынша таңдалды",
            "Четыре недели ноября 2010 года, 80 товаров. Метод по умолчанию выбран по квантильной ошибке на предыдущих восьми неделях",
          )}{" "}
          — <strong>{names[selectedMethod]}</strong>.
        </p>
        <div className="neural-table">
          <table>
            <thead>
              <tr>
                <th>{t("Әдіс", "Метод")}</th>
                <th>MAE · {unit}</th>
                <th>{t("P90 қамтуы", "Покрытие P90")}</th>
              </tr>
            </thead>
            <tbody>
              {methods.map((m) => (
                <tr key={m}>
                  <th>{names[m]}</th>
                  <td>{format(report.test[m].mae, 1)}</td>
                  <td>
                    {format(
                      (report.test[m].covered * 100) / report.testCount,
                      1,
                    )}
                    %
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details>
          <summary>{t("Модельдер мен өлшемдер", "Модели и метрики")}</summary>
          <p>
            {t(
              "MLP моделі 32 және 16 нейрондық екі қабатпен үйренеді. RBF желісі сегіз апталық сату тарихын үйренген 24 үлгімен салыстырады. Екі модель де P50 және P90 шығарады. Базалық әдіс сол екі квантильді алдыңғы сегіз аптадан тікелей алады.",
              "MLP обучается с двумя скрытыми слоями на 32 и 16 нейронов. RBF сравнивает историю с 24 обученными центрами. Обе сети предсказывают P50 и P90. Базовый метод берёт эти квантили непосредственно из восьми прошлых недель.",
            )}
          </p>
          <p>
            {t(
              "MAE — медианалық болжамның орташа абсолют қатесі. P90 қамтуы — нақты сатылым жоғарғы болжамнан аспаған жағдайлардың үлесі. Тест тек тіркелген оң сатылымды өлшейді. Қойма жетіспеушілігінен жоғалған сұраныс туралы дерек жоқ.",
              "MAE — средняя абсолютная ошибка медианного прогноза. Покрытие P90 — доля случаев, когда фактические продажи не превысили верхний прогноз. Тест учитывает положительные продажи. Данные об упущенном спросе при отсутствии товара недоступны.",
            )}
          </p>
          <p>
            {t(
              "Оқыту / валидация / тест, тауар-апта",
              "Обучение / валидация / тест, товаро-недели",
            )}{" "}
            — {report.fitCount} / {report.validationCount} / {report.testCount}.
          </p>
          <a
            href="https://doi.org/10.24432/C5CG6D"
            target="_blank"
            rel="noreferrer"
          >
            D. Chen · UCI Online Retail II
          </a>{" "}
          ·{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY 4.0
          </a>
        </details>
      </section>
    </section>
  );
}
