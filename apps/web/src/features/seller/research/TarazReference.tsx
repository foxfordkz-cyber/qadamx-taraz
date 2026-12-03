import { useI18n } from "../../../shared/i18n";
import { Card } from "../../../shared/ui";
import data from "./taraz-open-data.json";
import dataUrl from "./taraz-open-data.json?url";

export function TarazReference() {
  const { locale } = useI18n();
  const kk = locale === "kk";
  return (
    <Card id="taraz-open-data">
      <h2>{kk ? "Тараз: ашық деректер" : "Тараз: открытые данные"}</h2>
      <p>
        {kk
          ? "Ресми тарихи анықтама. Бұл дүкеніңіздің сатылымдары, клиенттері немесе қарыздары емес. Болжам мен балансқа қосылмайды."
          : "Официальная историческая справка. Это не продажи, клиенты или долги вашего магазина. Не включается в прогноз и баланс."}
      </p>
      <h3>{kk ? "Тараз нарықтары" : "Рынки Тараза"}</h3>
      <ul>
        {data.markets.map((market) => (
          <li key={market.name}>{market.name}</li>
        ))}
      </ul>
      <p className="muted">
        {kk
          ? "2023–2025 жылдардағы жаңғырту туралы ресми материалдарда аталған 7 базар. Толық тізім емес; бүгінгі жұмысын, жаңғыртудың аяқталғанын немесе Qadam серіктестігін растамайды."
          : "7 рынков из официальных материалов о модернизации 2023–2025 годов. Это не полный реестр и не подтверждение текущей работы, завершения модернизации или партнёрства с Qadam."}
      </p>
      <h3>
        {kk
          ? "Тараздағы сауда инфрақұрылымы"
          : "Торговая инфраструктура Тараза"}
      </h3>
      <dl>
        <dt>{kk ? "Базарлар саны" : "Всего рынков"}</dt>
        <dd>{data.city_statistics.markets_total}</dd>
        <dt>
          {kk
            ? "Мамандандырылған / әмбебап"
            : "Специализированные / универсальные"}
        </dt>
        <dd>
          {data.city_statistics.specialized_markets} /{" "}
          {data.city_statistics.universal_markets}
        </dd>
        <dt>{kk ? "Сауда орындары" : "Торговые места"}</dt>
        <dd>{data.city_statistics.trading_places.toLocaleString("ru-KZ")}</dd>
        <dt>{kk ? "Базарлардың жалпы ауданы" : "Общая площадь рынков"}</dt>
        <dd>
          {data.city_statistics.market_area_square_metres.toLocaleString(
            "ru-KZ",
          )}{" "}
          м²
        </dd>
      </dl>
      <p className="muted">
        {kk
          ? "Дереккөз 2024 жылғы қорытындылар мен 2025 жылғы жоспарларды сипаттайды. Қала көрсеткіштерінің нақты есеп күні көрсетілмеген; бұл 2026 жылғы өзекті санақ емес."
          : "Источник описывает итоги 2024 года и планы на 2025 год. Точная дата городских показателей не указана; это не актуальная перепись за 2026 год."}
      </p>
      <p>
        <a href={data.city_source.url} target="_blank" rel="noreferrer">
          {kk
            ? "Қала деректерінің көзі · Сауда"
            : "Источник городских данных · Сауда"}
        </a>
      </p>
      <h3>
        {kk
          ? "Жамбыл облысы · қаңтар–сәуір 2025"
          : "Жамбылская область · январь–апрель 2025"}
      </h3>
      <dl>
        <dt>{kk ? "Бөлшек сауда" : "Розничная торговля"}</dt>
        <dd>
          {data.regional_statistics.retail_trade.toLocaleString("ru-KZ")} млрд ₸
        </dd>
        <dt>{kk ? "Көтерме сауда" : "Оптовая торговля"}</dt>
        <dd>
          {data.regional_statistics.wholesale_trade.toLocaleString("ru-KZ")}{" "}
          млрд ₸
        </dd>
      </dl>
      <p className="muted">
        {kk
          ? "Облыс бойынша жиынтық көрсеткіштер, Тараз қаласының жеке көрсеткіштері емес."
          : "Областные агрегаты, не отдельные показатели города Тараз."}
      </p>
      <p>
        <a href={data.source.url} target="_blank" rel="noreferrer">
          {kk
            ? "Ресми дереккөз · 28.05.2025"
            : "Официальный источник · 28.05.2025"}
        </a>
      </p>
      <p>
        {kk ? "Дереккөз тексерілді: " : "Источник проверен: "}
        {data.checked_on}
      </p>
      <a href={dataUrl} download="taraz-open-data.json">
        {kk
          ? "Деректер мен дереккөзді жүктеу (JSON)"
          : "Скачать данные и источник (JSON)"}
      </a>
    </Card>
  );
}
