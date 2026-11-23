import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { Button, Card } from "../../../shared/ui";

type Day = { date: string; actual: number; gru: number; weekly: number };
type Metric = { mae: number; rmse: number };
type Report = { rows: Day[]; gru: Metric; weekly: Metric };
type Reply = {
  mode: string;
  answer: string;
  sources: { text: string; source: string; url: string }[];
};
export function CourseworkLab() {
  const { locale } = useI18n();
  return <Lab key={locale} kk={locale === "kk"} />;
}
function Lab({ kk }: { kk: boolean }) {
  const { api, scope } = useRuntime();
  const { business } = useBusiness();
  const base = `/businesses/${business.id}/local-ai/coursework`;
  const [h, setH] = useState(7);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const forecast = useQuery({
    queryKey: [scope, base, h],
    retry: false,
    queryFn: async ({ signal }) =>
      (await api.request(base + "/" + h, { signal })) as Report,
  });
  const reply = useQuery({
    queryKey: [scope, base, "rag", kk, asked],
    enabled: !!asked,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
    queryFn: async ({ signal }) =>
      (await api.request(base, {
        method: "POST",
        signal,
        body: JSON.stringify({ question: asked, locale: kk ? "kk" : "ru" }),
      })) as Reply,
  });
  const fmt = (n: number) =>
    n.toLocaleString(kk ? "kk-KZ" : "ru-KZ", { maximumFractionDigits: 2 });
  const examples = kk
    ? [
        "2010-05 айындағы сатылым қанша?",
        "30 күндік болжам қатесі қандай?",
        "Деректер қалай тазаланды?",
        "Валидацияда болашақ ақпараттың әсері қалай шектелді?",
        "Қарыздың жасы қалай есептеледі?",
        "Клиентті қайта сақтасам не болады?",
      ]
    : [
        "Какие продажи за 2010-05?",
        "Какова ошибка за 30 дней?",
        "Как очищены данные?",
        "Как при валидации исключили утечку будущего?",
        "Как определяется возраст долга?",
        "Как проверить результат повторного создания клиента?",
      ];
  const r = forecast.data;
  const labels = [kk ? "Нақты" : "Факт", "GRU", "Seasonal Naive"];
  const series = ["actual", "gru", "weekly"] as const;
  const colors = ["#165947", "#905312", "#4c63a6"];
  const max = r
    ? Math.max(1, ...r.rows.flatMap((d) => series.map((k) => d[k])))
    : 1;
  return (
    <Card id="coursework-lab">
      <h2>
        {kk ? "Сатылымды болжау зертханасы" : "Лаборатория прогноза продаж"}
      </h2>
      <p>
        UCI Online Retail · UK · GBP.{" "}
        {kk
          ? "2011 жылғы 9 қарашадан бастап нақты сатылымды GRU және өткен аптаның болжамымен салыстырыңыз."
          : "Сравните реальные продажи с прогнозом GRU и повторением прошлой недели начиная с 9 ноября 2011 года."}
      </p>
      <div className="actions">
        {[7, 30].map((n) => (
          <Button
            key={n}
            variant={h === n ? "primary" : "secondary"}
            aria-pressed={h === n}
            onClick={() => setH(n)}
          >
            {n} {kk ? "күн" : "дней"}
          </Button>
        ))}
      </div>
      {forecast.isPending && (
        <p role="status">{kk ? "Есептелуде…" : "Расчёт…"}</p>
      )}
      {forecast.isError && (
        <Button onClick={() => void forecast.refetch()}>
          {kk ? "Болжамды қайта жүктеу" : "Повторить загрузку прогноза"}
        </Button>
      )}
      {r && (
        <>
          <p>
            {labels.map((l, i) => (
              <strong key={l} style={{ color: colors[i], marginRight: "1em" }}>
                {l}
              </strong>
            ))}
          </p>
          <svg
            viewBox="0 0 600 150"
            role="img"
            aria-label={labels.join(" / ")}
            style={{ width: "100%", maxHeight: 220 }}
          >
            {series.map((key, j) => (
              <polyline
                key={key}
                fill="none"
                stroke={colors[j]}
                strokeWidth="2.4"
                strokeDasharray={j === 2 ? "5 4" : undefined}
                points={r.rows
                  .map(
                    (d, i) =>
                      `${4 + (i * 592) / (h - 1)},${145 - (140 * d[key]) / max}`,
                  )
                  .join(" ")}
              />
            ))}
          </svg>
          <p>
            GRU · MAE {fmt(r.gru.mae)} GBP · RMSE {fmt(r.gru.rmse)} GBP
            <br />
            Seasonal Naive · MAE {fmt(r.weekly.mae)} GBP · RMSE{" "}
            {fmt(r.weekly.rmse)} GBP
          </p>
          <details>
            <summary>
              {kk ? "Күндер бойынша салыстыру" : "Сравнить по дням"}
            </summary>
            <table>
              <thead>
                <tr>
                  {[kk ? "Күні" : "Дата", ...labels].map((l) => (
                    <th key={l}>{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.rows.map((d) => (
                  <tr key={d.date}>
                    <td>{d.date}</td>
                    {series.map((k) => (
                      <td key={k}>{fmt(d[k])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
      <h3 id="research-rag">{kk ? "Дереккөзден сұрау · RAG" : "Спросить по источникам · RAG"}</h3>
      <p>
        {kk
          ? "Жергілікті Qwen · Gemini сұрауын жұмсамайды. Болжам, модельді бағалау, төлем, қарыз, клиент немесе дауыс нобайы туралы сұраңыз. UCI сатылымын күн (YYYY-MM-DD) немесе ай (YYYY-MM) бойынша іздеуге болады."
          : "Локальная Qwen · без расхода запросов Gemini. Спросите о прогнозе, оценке моделей, оплате, долгах, клиентах или голосовых черновиках. Продажи UCI можно искать по дню (YYYY-MM-DD) и месяцу (YYYY-MM)."}
      </p>
      <div className="actions">
        {examples.map((q) => (
          <Button variant="secondary" key={q} onClick={() => setQuestion(q)}>
            {q}
          </Button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (asked === question.trim()) void reply.refetch();
          else setAsked(question.trim());
        }}
      >
        <label>
          {kk ? "Сұрақ" : "Вопрос"}
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={1000}
          />
        </label>
        <Button type="submit" disabled={!question.trim() || reply.isFetching}>
          {kk ? "Жауап алу" : "Получить ответ"}
        </Button>
      </form>
      {reply.isFetching ? (
        <p role="status">
          {kk ? "Дереккөздер қаралуда…" : "Поиск по источникам…"}
        </p>
      ) : reply.isError ? (
        <p role="alert">{kk ? "Сұрауды қайталаңыз." : "Повторите запрос."}</p>
      ) : (
        reply.data && (
          <>
            <p>
              <strong>{asked}</strong>
            </p>
            <p role="status">
              {reply.data.mode === "empty"
                ? kk
                  ? "Осы сұраққа дерек табылмады."
                  : "Данных для ответа не найдено."
                : reply.data.mode === "retrieval"
                  ? kk
                    ? "Модель жауап бермеді. Іздеу нәтижелері төменде."
                    : "Модель не дала ответ. Ниже результаты поиска."
                  : "Qwen3 · " + reply.data.answer}
            </p>
            <ul>
              {reply.data.sources.map((s) => (
                <li key={s.text}>
                  {s.text} ·{" "}
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.source}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )
      )}
      <a href="/local/research-dataset.xlsx" download>
        {kk
          ? "738 күндік деректерді жүктеу (Excel)"
          : "Скачать данные за 738 дней (Excel)"}
      </a>
    </Card>
  );
}
