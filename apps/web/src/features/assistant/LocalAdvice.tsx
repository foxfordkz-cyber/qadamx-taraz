import { useEffect, useRef, useState } from "react";
import { useBusiness, useRuntime } from "../../app/runtime";
import { useI18n } from "../../shared/i18n";
import { ApiError } from "../../shared/api/client";
import { Button } from "../../shared/ui";
import { localError, localText, useLocalAIStatus } from "../../shared/localAI";

export function LocalAdvice() {
  const { scope } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  return <AdviceForm key={`${scope}:${business.id}:${locale}`} />;
}
function AdviceForm() {
  const { api } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  const status = useLocalAIStatus();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const current = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      current.current?.abort();
      current.current = null;
    },
    [],
  );
  async function ask() {
    if (
      current.current ||
      !question.trim() ||
      status.data?.remaining === 0 ||
      !status.data?.advice
    )
      return;
    const controller = new AbortController();
    current.current = controller;
    const timer = setTimeout(() => controller.abort(), 30_000);
    setPending(true);
    setError(undefined);
    setAnswer("");
    try {
      const value = await api.request(
        `/businesses/${business.id}/local-ai/advice`,
        {
          method: "POST",
          body: JSON.stringify({ question: question.trim(), locale }),
          signal: controller.signal,
        },
      );
      if (current.current !== controller) return;
      if (
        !value ||
        typeof value !== "object" ||
        !("answer" in value) ||
        typeof value.answer !== "string" ||
        !("source" in value) ||
        value.source !== "ai_advice"
      )
        throw new ApiError(502, "INVALID_RESPONSE");
      setAnswer(value.answer);
    } catch (e) {
      if (current.current === controller)
        setError(
          controller.signal.aborted ? new ApiError(504, "AI_TIMEOUT") : e,
        );
    } finally {
      clearTimeout(timer);
      if (current.current === controller) {
        current.current = null;
        setPending(false);
        void status.refetch();
      }
    }
  }
  return (
    <section aria-label={localText(locale, "advice")}>
      <p>{localText(locale, "adviceHint")}</p>
      {status.isError && <p role="alert">{localText(locale, "statusError")}</p>}
      {status.isError && (
        <Button variant="secondary" onClick={() => void status.refetch()}>
          {localText(locale, "retryStatus")}
        </Button>
      )}
      <p role="status">
        {locale === "kk" ? "Gemini тест сұрауларының қалдығы" : "Остаток тестовых запросов Gemini"}: {status.data?.remaining ?? "…"}
      </p>
      <a href="/seller/deep-learning#research-rag">
        {locale === "kk" ? "Құжаттар бойынша жергілікті AI · Gemini лимитін жұмсамайды" : "Локальный AI по документам · без расхода Gemini"}
      </a>
      {status.data?.advice && status.data.remaining === 0 && (
        <p role="alert">{localText(locale, "limit")}</p>
      )}
      {status.data && !status.data.advice && (
        <p role="alert">{localText(locale, "disabled")}</p>
      )}
      <form
        className="assistant-form"
        onSubmit={(e) => {
          e.preventDefault();
          void ask();
        }}
      >
        <label className="field">
          <span>{localText(locale, "adviceQuestion")}</span>
          <textarea
            rows={3}
            maxLength={1000}
            value={question}
            disabled={pending}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </label>
        <Button
          type="submit"
          disabled={
            pending ||
            !question.trim() ||
            !status.data?.advice ||
            status.data.remaining === 0
          }
        >
          {localText(locale, "adviceAsk")}
        </Button>
      </form>
      {pending && <p role="status">{localText(locale, "adviceBusy")}</p>}
      {error ? <p role="alert">{localError(locale, error)}</p> : null}
      {answer && (
        <article
          className="assistant-answer"
          aria-label={localText(locale, "adviceSource")}
        >
          <p style={{ whiteSpace: "pre-wrap" }}>{answer}</p>
          <small>{localText(locale, "adviceSource")}</small>
        </article>
      )}
    </section>
  );
}
