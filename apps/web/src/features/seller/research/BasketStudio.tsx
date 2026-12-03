import { useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../../../shared/i18n";
import { catalog, examples, metrics, recommend } from "./basketNetwork";
import "./basket-studio.css";

function name(id: number) {
  const label = catalog[id].name.toLowerCase();
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function BasketStudio() {
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const [sample, setSample] = useState<number | null>(0);
  const [items, setItems] = useState<number[]>(examples[0].visible);
  const [revealed, setRevealed] = useState(false);
  const suggested = recommend(items);
  const example = sample === null ? null : examples[sample];
  const nf = new Intl.NumberFormat(locale === "kk" ? "kk-KZ" : "ru-KZ");
  const percent = (value: number) =>
    new Intl.NumberFormat(locale === "kk" ? "kk-KZ" : "ru-KZ", {
      style: "percent",
      maximumFractionDigits: 1,
    }).format(value / metrics.test);
  function edit(next: number[]) {
    setItems(next);
    setRevealed(false);
    setSample(null);
  }
  function nextExample() {
    const next = sample === null ? 0 : (sample + 1) % examples.length;
    setSample(next);
    setItems(examples[next].visible);
    setRevealed(false);
  }
  const rows = [
    [t("Себет нейрожелісі", "Нейросеть корзины"), metrics.neural],
    [
      t("Бірге сатып алу жиілігі (cosine)", "Совместные покупки (cosine)"),
      metrics.pair,
    ],
    [t("Ең танымал тауарлар", "Популярные товары"), metrics.popular],
  ] as const;
  return (
    <section className="basket-studio">
      <Link className="basket-back" to="/seller/deep-learning">
        ← {t("Сауда студиясы", "Студия продаж")}
      </Link>
      <header className="basket-intro">
        <div>
          <h1>{t("Себетті толықтыру", "Дополнить корзину")}</h1>
          <p>
            {t(
              "Сатып алушы таңдаған тауарға не ұсынуға болады? Нейрожелі бір чекте бірге кездескен тауарлардан үйреніп, үш нұсқа ұсынады.",
              "Что предложить к покупке? Нейросеть изучила, какие товары встречаются в одном чеке, и подбирает три дополнения к корзине.",
            )}
          </p>
        </div>
        <div className="basket-source">
          <strong>UCI Online Retail II</strong>
          <span>
            {t(
              "Ұлыбритания · сыйлықтар дүкені",
              "Великобритания · магазин подарков",
            )}
          </span>
        </div>
      </header>
      <div className="basket-panes">
        <section className="basket-panel">
          <h2>{t("Себеттегі тауарлар", "Товары в корзине")}</h2>
          <p>
            {example
              ? t(
                  "Тест чегінің бір бөлігі жасырылды. Ұсыныстан кейін чекті ашып салыстырыңыз.",
                  "Часть тестового чека скрыта. Посмотрите рекомендации, затем откройте оригинал.",
                )
              : t(
                  "Каталогтан үш тауарға дейін таңдап, ұсыныстың өзгеруін бақылаңыз.",
                  "Выберите до трёх товаров и сравните рекомендации.",
                )}
          </p>
          <ul className="basket-items">
            {items.map((id) => (
              <li key={id}>
                <span>{name(id)}</span>
                <button
                  type="button"
                  onClick={() => edit(items.filter((i) => i !== id))}
                  aria-label={t("Алып тастау", "Убрать") + " " + name(id)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <label className="basket-picker">
            {t("Каталогтан қосу", "Добавить из каталога")}
            <select
              value=""
              disabled={items.length >= 3}
              onChange={(e) => {
                if (e.target.value !== "")
                  edit([...items, Number(e.target.value)]);
              }}
            >
              <option value="">
                {items.length >= 3
                  ? t(
                      "Басқа тауар үшін біреуін алып тастаңыз",
                      "Уберите товар, чтобы выбрать другой",
                    )
                  : t("Тауар таңдаңыз", "Выберите товар")}
              </option>
              {catalog
                .map((_, id) => id)
                .filter((id) => !items.includes(id))
                .sort((a, b) => name(a).localeCompare(name(b), "en"))
                .map((id) => (
                  <option key={id} value={id}>
                    {name(id)}
                  </option>
                ))}
            </select>
          </label>
          <button className="basket-action secondary" onClick={nextExample}>
            {t("Келесі тест чегі", "Следующий тестовый чек")} →
          </button>
        </section>
        <section className="basket-panel basket-output" aria-live="polite">
          <h2>{t("Ұсынуға болатын тауарлар", "Что предложить покупателю")}</h2>
          {suggested.length ? (
            <ol className="basket-ranked">
              {suggested.map((id) => (
                <li key={id}>
                  <strong>{name(id)}</strong>
                  {revealed && example?.hidden.includes(id) && (
                    <span className="basket-match">
                      {t("Чекте бар", "Есть в чеке")}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p>
              {t(
                "Ұсыныс алу үшін себетке тауар қосыңыз.",
                "Добавьте товар в корзину, чтобы получить рекомендации.",
              )}
            </p>
          )}
          {example && !revealed && (
            <button className="basket-action" onClick={() => setRevealed(true)}>
              {t("Нақты чекпен салыстыру", "Сравнить с реальным чеком")}
            </button>
          )}
          {revealed && example && (
            <div className="basket-proof">
              <strong>
                {suggested.some((id) => example.hidden.includes(id))
                  ? t("Сәйкестік табылды", "Есть совпадение")
                  : t("Бұл чекте сәйкестік жоқ", "В этом чеке совпадений нет")}
              </strong>
              <p>
                {t("Чектегі жасырылған тауарлар", "Скрытые товары чека")} —{" "}
                {example.hidden.map(name).join(", ")}.
              </p>
            </div>
          )}
        </section>
      </div>
      <section className="basket-panel basket-eval">
        <h2>
          {t(
            "Нақты чектерде қаншалықты дәл?",
            "Как часто рекомендации попадают в чек?",
          )}
        </h2>
        <p>
          {t("2010 жылғы қарашадағы", "Тест за ноябрь 2010 года,")}{" "}
          {nf.format(metrics.test)}{" "}
          {t(
            "чек. Hit@3 — үш ұсыныстың кемінде біреуі жасырылған тауармен сәйкес келген чектер үлесі.",
            "чеков. Hit@3 — доля чеков, где хотя бы одна из трёх рекомендаций совпала со скрытым товаром.",
          )}
        </p>
        <dl>
          {rows.map(([label, count]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{percent(count)}</dd>
              <small>
                {nf.format(count)} / {nf.format(metrics.test)}
              </small>
            </div>
          ))}
        </dl>
        <details>
          <summary>
            {t("Модель қалай оқытылды?", "Как обучалась модель?")}
          </summary>
          <p>
            {t(
              "2009 жылғы желтоқсаннан 2010 жылғы қазанның соңына дейінгі чектерден ең жиі кездесетін 120 тауар таңдалды. Кемінде екі каталог тауары бар чектер қолданылды. Оқытуға алынған чек саны",
              "По чекам с декабря 2009 по октябрь 2010 года отобраны 120 самых частых товаров. Учитывались чеки хотя бы с двумя товарами каталога. Чеков для обучения",
            )}{" "}
            — {nf.format(metrics.train)}.
          </p>
          <p>
            {t(
              "Әр тауар 24 саннан тұратын вектормен беріледі (embedding). Себеттегі векторлардың орташа мәні 48 ReLU нейроны арқылы өтеді. Шығыс қабаты қолда бар тауарларды алып тастап, қалғандарын реттейді. Тестте әр чектен бірден үшке дейін тауар көрсетілді. Қаржы нәтижесіне әсері өлшенген жоқ.",
              "Каждый товар представлен 24 числами (embedding). Средний вектор корзины проходит через слой из 48 нейронов ReLU. Выходной слой ранжирует ассортимент с исключением выбранных позиций. На тесте открывали от одного до трёх товаров из чека. Эффект на выручку не измерялся.",
            )}
          </p>
          <a
            href="https://doi.org/10.24432/C5CG6D"
            target="_blank"
            rel="noreferrer"
          >
            D. Chen · Online Retail II · UCI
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
