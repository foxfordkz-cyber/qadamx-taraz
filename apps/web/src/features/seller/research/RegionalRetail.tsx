import { useI18n } from "../../../shared/i18n";
import { Card } from "../../../shared/ui";
import data from "./zhambylRetail.json";
import dataUrl from "./zhambylRetail.json?url";

const MONTHS_RU = [
  "янв",
  "фев",
  "мар",
  "апр",
  "май",
  "июн",
  "июл",
  "авг",
  "сен",
  "окт",
  "ноя",
  "дек",
];
const MONTHS_KK = [
  "қаң",
  "ақп",
  "нау",
  "сәу",
  "мам",
  "мау",
  "шіл",
  "там",
  "қыр",
  "қаз",
  "қар",
  "жел",
];
const MODEL_RU: Record<string, string> = {
  naive_last_month: "Как в прошлом месяце",
  seasonal_naive_12: "Как в том же месяце год назад",
  seasonal_with_trend: "Тот же месяц год назад с учётом роста",
};
const MODEL_KK: Record<string, string> = {
  naive_last_month: "Өткен айдағыдай",
  seasonal_naive_12: "Былтырғы сол айдағыдай",
  seasonal_with_trend: "Былтырғы сол ай және өсім ескерілген",
};

function billions(thousand: number) {
  return (thousand / 1_000_000).toLocaleString("ru-KZ", {
    maximumFractionDigits: 1,
  });
}

export function RegionalRetail() {
  const { locale } = useI18n();
  const kk = locale === "kk";
  const names = kk ? MONTHS_KK : MONTHS_RU;
  const label = (month: string) =>
    `${names[Number(month.slice(5)) - 1]} ${month.slice(2, 4)}`;
  const last = (data.series as [string, number][]).slice(-24);
  const peak = Math.max(...last.map(([, v]) => Number(v)));
  const [first, final] = [last[0][0], last[last.length - 1][0]];
  const models = Object.entries(data.summary);
  return (
    <Card id="zhambyl-retail">
      <h2>
        {kk
          ? "Жамбыл облысы: нақты бөлшек сауда айналымы"
          : "Жамбылская область: реальный розничный оборот"}
      </h2>
      <p>
        {kk
          ? "Қазақстан Ұлттық статистика бюросының ресми деректері (облыс бойынша ай сайынғы бөлшек сауда). Бұл дүкеніңіздің сатылымы емес және баланс пен қарызға қосылмайды."
          : "Официальные данные Бюро национальной статистики Казахстана (розничная торговля области по месяцам). Это не продажи вашего магазина; в баланс и долги не входит."}
      </p>
      <div
        className="research-chart-frame"
        role="img"
        aria-label={
          kk
            ? `Бөлшек сауда, ${label(first)} – ${label(final)}, млрд ₸`
            : `Розничная торговля, ${label(first)} – ${label(final)}, млрд ₸`
        }
      >
        <svg
          viewBox="0 0 480 140"
          className="research-retail-chart"
          aria-hidden
        >
          {last.map(([month, value], index) => {
            const height = (value / peak) * 100;
            return (
              <g key={month}>
                <rect
                  x={index * 20 + 4}
                  y={115 - height}
                  width={14}
                  height={height}
                  rx={2}
                  fill="currentColor"
                  opacity={month.endsWith("-12") ? 1 : 0.55}
                />
                {index % 3 === 0 && (
                  <text
                    x={index * 20 + 11}
                    y={132}
                    fontSize={8}
                    textAnchor="middle"
                  >
                    {label(month)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="muted">
        {kk ? "Соңғы ай: " : "Последний месяц: "}
        {label(final)} — {billions(last[last.length - 1][1])} млрд ₸
      </p>
      <h3>
        {kk
          ? "Жыл ішіндегі нақты маусымдылық (2023–2025 орташа)"
          : "Реальная сезонность в году (среднее 2023–2025)"}
      </h3>
      <dl>
        {[
          ["01", kk ? "Қаңтар" : "Январь"],
          ["06", kk ? "Маусым" : "Июнь"],
          ["12", kk ? "Желтоқсан" : "Декабрь"],
        ].map(([key, name]) => (
          <div key={key}>
            <dt>{name}</dt>
            <dd>
              {(data.seasonality.share_pct as Record<string, number>)[key]}
              {kk ? " % жылдық айналымнан" : " % годового оборота"}
            </dd>
          </div>
        ))}
      </dl>
      <h3>
        {kk
          ? `Қарапайым болжамдардың дәлдігі (${label(data.scored_months[0])} – ${label(data.scored_months[1])})`
          : `Точность простых прогнозов (${label(data.scored_months[0])} – ${label(data.scored_months[1])})`}
      </h3>
      <div className="research-table">
        <table>
          <thead>
            <tr>
              <th>{kk ? "Әдіс" : "Метод"}</th>
              <th>{kk ? "Орташа қате" : "Средняя ошибка"}</th>
              <th>{kk ? "Ең үлкен қате" : "Худший месяц"}</th>
            </tr>
          </thead>
          <tbody>
            {models.map(([name, m]) => (
              <tr key={name}>
                <td>{(kk ? MODEL_KK : MODEL_RU)[name]}</td>
                <td>{m.mape_pct} %</td>
                <td>{m.worst_pct} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">
        {kk
          ? "Әр ай тек өзінен бұрынғы айлар бойынша болжанды. Бұл бүкіл облыстың көрсеткіші; жеке дүкен үшін дәлдік басқаша болады — оны тек сіздің нақты сатылым CSV-іңіз көрсетеді."
          : "Каждый месяц прогнозировался только по предыдущим. Это показатель всей области; для отдельного магазина точность будет другой — её покажет только ваш реальный CSV продаж."}
      </p>
      <p>
        <a href={data.source.page} target="_blank" rel="noreferrer">
          {kk
            ? "Ресми дереккөз · stat.gov.kz"
            : "Официальный источник · stat.gov.kz"}
        </a>
      </p>
      <p>
        {kk ? "Жүктелген күні: " : "Загружено: "}
        {data.source.retrieved_at.slice(0, 10)}
      </p>
      <a href={dataUrl} download="zhambyl-retail.json">
        {kk
          ? "Деректер мен дереккөзді жүктеу (JSON)"
          : "Скачать данные и источник (JSON)"}
      </a>
    </Card>
  );
}
