import { useEffect, useRef, useState } from "react";
import { useBusiness, useRuntime } from "../../app/runtime";
import { useI18n } from "../../shared/i18n";
import { ApiError } from "../../shared/api/client";
import { Button } from "../../shared/ui";
import { labError, labText, useLabStatus } from "../../shared/lab";

export function LabAdvice() {
  const { scope } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  return <AdviceForm key={`${scope}:${business.id}:${locale}`} />;
}
function AdviceForm() {
  const { api } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  const status = useLabStatus();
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
      !status.data?.gemini
    )
      return;
    const controller = new AbortController();
    current.current = controller;
    const timer = setTimeout(() => controller.abort(), 30_000);
    setPending(true);
    setError(undefined);
    setAnswer("");
    try {
      const value = await api.request(`/businesses/${business.id}/lab/advice`, {
        method: "POST",
        body: JSON.stringify({ question: question.trim(), locale }),
        signal: controller.signal,
      });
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
    <section aria-label={labText(locale, "advice")}>
      <p>{labText(locale, "adviceHint")}</p>
      {status.isError && <p role="alert">{labText(locale, "statusError")}</p>}
      {status.isError && (
        <Button variant="secondary" onClick={() => void status.refetch()}>
          {labText(locale, "retryStatus")}
        </Button>
      )}
      <p role="status">
        {labText(locale, "remaining")}: {status.data?.remaining ?? "…"}
      </p>
      <a href="/seller/deep-learning#research-rag">
        {locale === "kk"
          ? "Құжаттар бойынша көмекші · дереккөздермен"
          : "Помощник по документам · с источниками"}
      </a>
      {status.data?.gemini && status.data.remaining === 0 && (
        <p role="alert">{labText(locale, "limit")}</p>
      )}
      {status.data && !status.data.gemini && (
        <p role="alert">{labText(locale, "disabled")}</p>
      )}
      <form
        className="assistant-form"
        onSubmit={(e) => {
          e.preventDefault();
          void ask();
        }}
      >
        <label className="field">
          <span>{labText(locale, "adviceQuestion")}</span>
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
            !status.data?.gemini ||
            status.data.remaining === 0
          }
        >
          {labText(locale, "adviceAsk")}
        </Button>
      </form>
      {pending && <p role="status">{labText(locale, "adviceBusy")}</p>}
      {error ? <p role="alert">{labError(locale, error)}</p> : null}
      {answer && (
        <article
          className="assistant-answer"
          aria-label={labText(locale, "adviceSource")}
        >
          <p style={{ whiteSpace: "pre-wrap" }}>{answer}</p>
          <small>{labText(locale, "adviceSource")}</small>
        </article>
      )}
    </section>
  );
}
