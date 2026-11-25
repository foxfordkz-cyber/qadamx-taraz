import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { Button, Card, Select } from "../../../shared/ui";

type Scope = "auto" | "sources" | "general" | "text";
type Reply = {
  mode: string;
  basis: "general" | "sources" | "text" | null;
  answer: string;
  sources: { text: string; source: string; url: string | null }[];
};

export function CourseworkLab() {
  const { locale } = useI18n();
  const { business } = useBusiness();
  const { scope } = useRuntime();
  const [mode, setMode] = useState<Scope>("auto");
  const kk = locale === "kk";
  return (
    <Card id="research-rag">
      <h2>{kk ? "QadamX зерттеу көмекшісі" : "Помощник QadamX"}</h2>
      <Select
        label={kk ? "Жауап режимі" : "Режим ответа"}
        value={mode}
        onChange={(e) => setMode(e.target.value as Scope)}
      >
        <option value="auto">{kk ? "Автоматты" : "Автоматически"}</option>
        <option value="sources">
          {kk ? "Жоба дереккөздері" : "Источники проекта"}
        </option>
        <option value="general">{kk ? "Жалпы білім" : "Общие знания"}</option>
        <option value="text">{kk ? "Менің мәтінім" : "Мой текст"}</option>
      </Select>
      <QuestionForm
        key={JSON.stringify([scope, business.id, locale, mode])}
        kk={kk}
        mode={mode}
      />
    </Card>
  );
}

function QuestionForm({ kk, mode }: { kk: boolean; mode: Scope }) {
  const t = (kazakh: string, russian: string) => (kk ? kazakh : russian);
  const { api } = useRuntime();
  const { business } = useBusiness();
  const [question, setQuestion] = useState("");
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const hasMaterial = Boolean(note.trim() || files.length);
  const reply = useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: async (asked: string) => {
      const documents = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          text: new TextDecoder("utf-8", { fatal: true }).decode(
            await file.arrayBuffer(),
          ),
        })),
      );
      return (await api.request(
        `/businesses/${business.id}/local-ai/coursework`,
        {
          method: "POST",
          body: JSON.stringify({
            question: asked,
            locale: kk ? "kk" : "ru",
            scope: mode,
            ...(mode === "text" ? { note: note.trim(), files: documents } : {}),
          }),
        },
      )) as Reply;
    },
  });
  const result = reply.data;
  const status: Record<string, string> = {
    empty: t(
      "Бұл сұраққа жеткілікті дерек табылмады.",
      "В выбранных источниках не нашлось данных для ответа.",
    ),
    retrieval: t(
      "Жауапты дереккөзбен растай алмадым. Табылған үзінділерді төменнен қараңыз.",
      "Не удалось подтвердить ответ. Ниже приведены найденные фрагменты.",
    ),
    offline: t(
      "Жергілікті модель жауап бермеді. Ollama іске қосылғанын тексеріп, қайталап көріңіз.",
      "Локальная модель не ответила. Проверьте, запущена ли Ollama, и повторите вопрос.",
    ),
    live: t(
      "Мұнда нақты уақыттағы дерек жоқ. Дереккөздегі жаңа мәтінді «Менің мәтінім» арқылы талдай аласыз.",
      "Здесь нет данных в реальном времени. Свежую сводку можно разобрать в режиме «Мой текст».",
    ),
    shop: t(
      "Дүкеннің нақты сомаларын сатушы кабинетінің есебінен көріңіз.",
      "Текущие суммы вашего магазина доступны в отчёте кабинета.",
    ),
  };
  const examples =
    mode === "auto" || mode === "sources"
      ? [
          t(
            "Валидацияда болашақ ақпараттың әсері қалай шектелді?",
            "Как при валидации исключили утечку будущего?",
          ),
          t(
            "QadamX себет моделі неше чекпен тексерілді?",
            "На скольких чеках проверяли рекомендации корзины в QadamX?",
          ),
        ]
      : [];
  return (
    <>
      <p>
        {
          {
            auto: t(
              "Жоба туралы сұраққа дереккөздер ізделеді. Жалпы тақырыпты жергілікті Qwen түсіндіреді.",
              "Для вопросов о проекте помощник ищет источники. Общие темы объясняет локальная Qwen.",
            ),
            sources: t(
              "Курстық жұмыс, жоба құжаттары және модельдердің тексерілген нәтижелері бойынша сұраңыз.",
              "Задайте вопрос по курсовой, документации проекта или результатам проверки моделей.",
            ),
            general: t(
              "Жергілікті модельден түсініктеме, салыстыру немесе мысал сұраңыз.",
              "Попросите локальную модель объяснить понятие, сравнить идеи или привести пример.",
            ),
            text: t(
              "Мәтінді қойыңыз немесе төртке дейін TXT/MD файлын таңдаңыз (UTF-8, әрқайсысы 32 КиБ дейін). Көмекші оларды осы ноутбукте оқиды.",
              "Вставьте текст или выберите до четырёх файлов TXT/MD в UTF-8, до 32 КиБ каждый. Помощник прочитает их на этом ноутбуке.",
            ),
          }[mode]
        }
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (
            !reply.isPending &&
            question.trim() &&
            (mode !== "text" || hasMaterial)
          )
            reply.mutate(question.trim());
        }}
      >
        {mode === "text" && (
          <>
            <label className="field">
              {t("Мәтін файлдары", "Текстовые файлы")}
              <input
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                multiple
                disabled={reply.isPending}
                onChange={(e) => {
                  const picked = Array.from(e.target.files ?? []);
                  const invalid =
                    picked.length > 4 ||
                    picked.some(
                      (f) =>
                        !/\.(txt|md)$/i.test(f.name) ||
                        !f.size ||
                        f.size > 32768,
                    );
                  setFiles(invalid ? [] : picked);
                  setFileError(
                    invalid
                      ? t(
                          "1–4 бос емес TXT/MD файлын таңдаңыз, әрқайсысы 32 КиБ дейін.",
                          "Выберите до четырёх непустых TXT/MD, до 32 КиБ каждый.",
                        )
                      : "",
                  );
                  if (invalid) e.target.value = "";
                  reply.reset();
                }}
              />
            </label>
            {fileError && <p role="alert">{fileError}</p>}
            <label className="field">
              {t("Мәтін", "Текст")}
              <textarea
                rows={5}
                maxLength={6000}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  reply.reset();
                }}
                disabled={reply.isPending}
              />
            </label>
          </>
        )}
        {examples.length > 0 && (
          <div className="actions">
            {examples.map((q) => (
              <Button
                type="button"
                variant="secondary"
                key={q}
                onClick={() => setQuestion(q)}
              >
                {q}
              </Button>
            ))}
          </div>
        )}
        <label className="field">
          {t("Сұрақ", "Вопрос")}
          <textarea
            rows={2}
            maxLength={1000}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </label>
        <Button
          type="submit"
          disabled={
            !question.trim() ||
            reply.isPending ||
            (mode === "text" && !hasMaterial)
          }
        >
          {t("Жауап алу", "Получить ответ")}
        </Button>
      </form>
      {reply.isPending && (
        <p role="status">
          {t("Ноутбук жауапты дайындап жатыр…", "Ноутбук готовит ответ…")}
        </p>
      )}
      {reply.isError && (
        <p role="alert">
          {t(
            "Жауап алынбады. Қайта жіберіп көріңіз.",
            "Запрос не завершён. Отправьте вопрос ещё раз.",
          )}
        </p>
      )}
      {result && (
        <section aria-live="polite">
          <h3>{reply.variables}</h3>
          {result.answer ? (
            <>
              <strong>
                {result.basis === "general"
                  ? t(
                      "Жалпы білім · жергілікті модель",
                      "Общие знания · локальная модель",
                    )
                  : result.basis === "text"
                    ? t("Сіздің мәтініңіз бойынша", "По вашему тексту")
                    : t("Жоба дереккөздері бойынша", "По источникам проекта")}
              </strong>
              <p style={{ whiteSpace: "pre-line" }}>{result.answer}</p>
              <small>{result.mode}</small>
            </>
          ) : (
            <p role="status">{status[result.mode] ?? status.empty}</p>
          )}
          {result.mode === "shop" && (
            <Link to="/seller/summary">
              {t("Дүкен есебін ашу", "Открыть отчёт магазина")}
            </Link>
          )}
          {result.sources.length > 0 && (
            <>
              <h4>{t("Дереккөздер", "Источники")}</h4>
              <ul>
                {result.sources.map((s) => (
                  <li key={s.source + s.text}>
                    {s.url ? (
                      <a href={s.url} target="_blank" rel="noreferrer">
                        {s.source}
                      </a>
                    ) : (
                      <strong>{s.source}</strong>
                    )}
                    <details open={mode === "text" || !result.answer}>
                      <summary>
                        {t("Үзіндіні оқу", "Прочитать фрагмент")}
                      </summary>
                      <p>{s.text}</p>
                    </details>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </>
  );
}
