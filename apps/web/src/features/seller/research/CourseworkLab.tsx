import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { Button, Card } from "../../../shared/ui";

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
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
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
        body: JSON.stringify({
          question: asked,
          coursework_only: true,
          locale: kk ? "kk" : "ru",
        }),
      })) as Reply,
  });
  const examples = kk
    ? [
        "GRU мен LSTM жады қалай ерекшеленеді?",
        "Валидацияда болашақ ақпараттың әсері қалай шектелді?",
        "30 күндік болжам қатесі қандай?",
      ]
    : [
        "Чем различается память GRU и LSTM?",
        "Как при валидации исключили утечку будущего?",
        "Какова ошибка за 30 дней?",
      ];
  return (
    <Card id="research-rag">
      <h2>
        {kk ? "Курстық жұмыс бойынша сұрақ" : "Вопрос по курсовой работе"}
      </h2>
      <p>
        {kk
          ? "Жергілікті Qwen жауапты табылған үзінділерге сүйеніп құрастырады. Әр үзіндінің дереккөзін аша аласыз."
          : "Локальная Qwen составляет ответ по найденным фрагментам. У каждого фрагмента можно открыть источник."}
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
    </Card>
  );
}
