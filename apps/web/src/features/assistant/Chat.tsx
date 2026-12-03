import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useBusiness, useRuntime } from "../../app/runtime";
import { ApiError } from "../../shared/api/client";
import type { components } from "../../shared/api/generated";
import { formatKZT } from "../../shared/format";
import { useI18n } from "../../shared/i18n";
import { WhatsAppLink } from "../../shared/WhatsAppLink";
import { useLedgerCustomers } from "../ledger/customers";
import { AudioCapture } from "../voice/recorder";
import { chatText, type ChatTextKey } from "./chatText";
import "./chat.css";

export type ChatResponse = components["schemas"]["ChatResponse"];
type ChatFile = components["schemas"]["ChatFile"];
type Message =
  | { id: number; role: "user"; text: string; files: string[] }
  | { id: number; role: "assistant"; reply: ChatResponse; question: string }
  | { id: number; role: "error"; error: unknown; question: string };

const routes: Record<string, string> = {
  open_debts: "/seller/debts",
  new_sale: "/seller/sale",
  open_history: "/seller/history",
  open_analytics: "/seller/analytics",
  open_customers: "/seller/customers",
  open_risk: "/seller/deep-learning",
  open_research: "/seller/deep-learning#research-rag",
};
const MAX_FILE_BYTES = 32 * 1024;

/** Minimal runtime check so a broken response never renders as an answer. */
export function readChatResponse(value: unknown): ChatResponse {
  const data = value as ChatResponse;
  if (
    !data ||
    typeof data !== "object" ||
    typeof data.answer !== "string" ||
    !data.answer.trim() ||
    !Array.isArray(data.sources) ||
    !Array.isArray(data.facts) ||
    !Array.isArray(data.actions) ||
    typeof data.mode !== "string"
  )
    throw new ApiError(0, "INVALID_RESPONSE");
  return data;
}

function safeRoute(link?: string | null) {
  return link && link.startsWith("/") && !link.startsWith("//") ? link : null;
}

const REMINDER = /напомин|ескерт|еске сал|reminder/i;

/** WhatsApp draft for "write a reminder" answers about a real debtor of this business. */
function ReminderLink({
  text,
  customerId,
}: {
  text: string;
  customerId: string;
}) {
  const customers = useLedgerCustomers([customerId]);
  return (
    <WhatsAppLink
      text={text}
      contact={customers.get(customerId.toLowerCase())?.contact}
    />
  );
}

function Answer({
  reply,
  question,
}: {
  reply: ChatResponse;
  question: string;
}) {
  const { locale } = useI18n();
  const c = (key: ChatTextKey) => chatText(locale, key);
  const [copied, setCopied] = useState(false);
  const notice =
    reply.notice === "numbers_replaced"
      ? c("numbersReplaced")
      : reply.notice === "ai_unavailable"
        ? c("aiUnavailable")
        : reply.notice === "ai_blocked"
          ? c("aiBlocked")
          : reply.notice === "general_unverified"
            ? c("generalUnverified")
            : null;
  return (
    <div className="qchat-answer">
      <div className="qchat-meta">
        <span className={`qchat-mode qchat-mode--${reply.mode}`}>
          {c(`mode_${reply.mode}` as ChatTextKey)}
        </span>
        <span className="qchat-engine">
          {reply.ai ? (reply.model ?? "AI") : c("serverText")}
        </span>
      </div>
      <p className="qchat-text">{reply.answer}</p>
      {notice && <p className="qchat-notice">{notice}</p>}
      {reply.facts.length > 0 && (
        <dl className="qchat-facts" aria-label={c("facts")}>
          {reply.facts.map((fact) => (
            <div key={fact.id}>
              <dt>{fact.label}</dt>
              <dd>
                {fact.value_minor != null
                  ? formatKZT(fact.value_minor, locale)
                  : fact.percent != null
                    ? `${fact.percent}%`
                    : fact.count}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {reply.sources.length > 0 && (
        <ul className="qchat-sources" aria-label={c("sources")}>
          {reply.sources.map((source, index) => {
            const route = safeRoute(source.link);
            return (
              <li
                key={`${source.kind}:${index}`}
                className={`qchat-source qchat-source--${source.kind}`}
                title={source.excerpt ?? undefined}
              >
                <span className="qchat-source-kind">
                  {c(`source_${source.kind}` as ChatTextKey)}
                </span>
                {route ? (
                  <Link to={route}>{source.title}</Link>
                ) : (
                  <span>{source.title}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {reply.mode === "shop" &&
        REMINDER.test(question) &&
        reply.facts.find((fact) => fact.customer_id)?.customer_id && (
          <ReminderLink
            text={reply.answer}
            customerId={
              reply.facts.find((fact) => fact.customer_id)!.customer_id!
            }
          />
        )}
      <div className="qchat-tools">
        {reply.actions.map((action) =>
          routes[action.kind] ? (
            <Link
              key={action.kind}
              className="qchat-chip qchat-chip--link"
              to={routes[action.kind]}
            >
              {c(`action_${action.kind}` as ChatTextKey)} →
            </Link>
          ) : null,
        )}
        <button
          type="button"
          className="qchat-chip"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(reply.answer);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? c("copied") : c("copy")}
        </button>
      </div>
    </div>
  );
}

function errorText(locale: string, error: unknown) {
  const code = error instanceof ApiError ? error.code : "";
  return chatText(
    locale,
    code === "CHAT_LIMIT"
      ? "limit"
      : code === "CHAT_RATE"
        ? "rate"
        : code === "ASSISTANT_DISABLED"
          ? "disabled"
          : "failed",
  );
}

export function QadamChat({
  compact = false,
  initialQuestion,
  request,
}: {
  compact?: boolean;
  initialQuestion?: string;
  /** A question sent from outside the chat (e.g. a button); a new id sends again. */
  request?: { id: number; text: string };
}) {
  const { api, gateway } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  const c = (key: ChatTextKey) => chatText(locale, key);
  const id = useId();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<ChatFile[]>([]);
  const [fileError, setFileError] = useState(false);
  const [pending, setPending] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [micError, setMicError] = useState(false);
  const counter = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const capture = useRef<AudioCapture | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const started = useRef(false);
  const demo = gateway.mode === "demo";

  useEffect(
    () => () => {
      controller.current?.abort();
      capture.current?.cancel();
    },
    [],
  );
  useEffect(() => {
    const node = list.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, pending]);
  // A conversation belongs to one shop: switching the shop drops it and any late answer.
  const owner = useRef(business.id);
  const generation = useRef(0);
  useEffect(() => {
    if (owner.current === business.id) return;
    owner.current = business.id;
    generation.current += 1;
    controller.current?.abort();
    controller.current = null;
    setMessages([]);
    setDraft("");
    setFiles([]);
    setRemaining(null);
    setPending(false);
  }, [business.id]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || pending || Array.from(question).length > 1000) return;
    const history: { role: "user" | "assistant"; text: string }[] = [];
    for (const m of messages) {
      if (m.role === "user")
        history.push({ role: "user", text: m.text.slice(0, 2000) });
      else if (m.role === "assistant")
        history.push({
          role: "assistant",
          text: m.reply.answer.slice(0, 2000),
        });
    }
    history.splice(0, Math.max(0, history.length - 12));
    const attached = files;
    counter.current += 1;
    setMessages((all) => [
      ...all,
      {
        id: counter.current,
        role: "user",
        text: question,
        files: attached.map((f) => f.name),
      },
    ]);
    setDraft("");
    setFiles([]);
    if (demo) {
      counter.current += 1;
      setMessages((all) => [
        ...all,
        {
          id: counter.current,
          role: "assistant",
          question,
          reply: {
            answer: c("demo"),
            language: locale === "kk" ? "kk" : "ru",
            mode: "unavailable",
            ai: false,
            sources: [],
            facts: [],
            actions: [],
            remaining: 0,
            as_of: new Date().toISOString(),
            timezone: "Asia/Almaty",
            currency: "KZT",
          },
        },
      ]);
      return;
    }
    const current = new AbortController();
    const round = generation.current;
    controller.current = current;
    setPending(true);
    const timer = setTimeout(() => current.abort(), 60_000);
    try {
      const reply = readChatResponse(
        await api.request(`/businesses/${business.id}/chat`, {
          method: "POST",
          body: JSON.stringify({
            message: question,
            locale: locale === "kk" ? "kk" : "ru",
            history,
            files: attached,
          }),
          signal: current.signal,
        }),
      );
      if (round !== generation.current) return;
      counter.current += 1;
      setRemaining(reply.remaining);
      setMessages((all) => [
        ...all,
        { id: counter.current, role: "assistant", reply, question },
      ]);
    } catch (error) {
      if (round !== generation.current) return;
      counter.current += 1;
      setMessages((all) => [
        ...all,
        {
          id: counter.current,
          role: "error",
          error: current.signal.aborted
            ? new ApiError(0, "NETWORK_ERROR")
            : error,
          question,
        },
      ]);
    } finally {
      clearTimeout(timer);
      if (controller.current === current) controller.current = null;
      if (round === generation.current) setPending(false);
    }
  }

  useEffect(() => {
    if (!initialQuestion || started.current) return;
    started.current = true;
    queueMicrotask(() => void send(initialQuestion));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);

  const lastRequest = useRef(0);
  useEffect(() => {
    if (!request || request.id === lastRequest.current) return;
    lastRequest.current = request.id;
    queueMicrotask(() => void send(request.text));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.id]);

  async function pickFiles(picked: File[]) {
    const ok =
      picked.length + files.length <= 3 &&
      picked.every(
        (f) =>
          /\.(txt|md|csv)$/i.test(f.name) &&
          f.size > 0 &&
          f.size <= MAX_FILE_BYTES,
      );
    setFileError(!ok);
    if (!ok) return;
    const read = await Promise.all(
      picked.map(async (f) => ({
        name: f.name.slice(0, 255),
        text: new TextDecoder("utf-8")
          .decode(await f.arrayBuffer())
          .slice(0, 32768),
      })),
    );
    setFiles((all) => [...all, ...read.filter((f) => f.text.trim())]);
  }

  async function transcribe(file: File) {
    setTranscribing(true);
    try {
      const form = new FormData();
      form.append("audio", file);
      form.append("locale", locale === "kk" ? "kk" : "ru");
      const result = (await api.request(
        `/businesses/${business.id}/lab/transcribe`,
        { method: "POST", body: form },
      )) as { transcript?: unknown };
      if (typeof result?.transcript !== "string" || !result.transcript.trim())
        throw new ApiError(0, "INVALID_RESPONSE");
      setDraft((value) => (value ? value + " " : "") + result.transcript);
    } catch {
      setMicError(true);
    } finally {
      setTranscribing(false);
    }
  }

  function toggleMic() {
    setMicError(false);
    if (recording) {
      capture.current?.stop();
      return;
    }
    const recorder = new AudioCapture({
      state: (state) => setRecording(state === "recording"),
      ready: (file) => {
        capture.current = null;
        setRecording(false);
        void transcribe(file);
      },
      error: () => {
        capture.current = null;
        setRecording(false);
        setMicError(true);
      },
    });
    capture.current = recorder;
    void recorder.start();
  }

  const suggestions: ChatTextKey[] = ["s1", "s2", "s3", "s4", "s5", "s6"];
  return (
    <section
      className={`qchat${compact ? " qchat--compact" : ""}`}
      aria-labelledby={`${id}-title`}
    >
      <header className="qchat-head">
        <span className="qchat-orb" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <div>
          <h2 id={`${id}-title`}>{c("title")}</h2>
          <p>{c("subtitle")}</p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            className="qchat-chip"
            disabled={pending}
            onClick={() => {
              setMessages([]);
              setRemaining(null);
            }}
          >
            {c("clear")}
          </button>
        )}
      </header>

      <ol className="qchat-list" ref={list} aria-live="polite">
        {messages.length === 0 && (
          <li className="qchat-empty">
            <p className="qchat-suggest-label">{c("suggestions")}</p>
            <div
              className="qchat-suggest"
              role="group"
              aria-label={c("suggestions")}
            >
              {suggestions.map((key, index) => (
                <button
                  key={key}
                  type="button"
                  className="qchat-suggestion"
                  style={{ animationDelay: `${index * 60}ms` }}
                  onClick={() => void send(c(key))}
                >
                  {c(key)}
                </button>
              ))}
            </div>
          </li>
        )}
        {messages.map((message) =>
          message.role === "user" ? (
            <li key={message.id} className="qchat-msg qchat-msg--user">
              <span className="sr-only">{c("you")}: </span>
              <p>{message.text}</p>
              {message.files.length > 0 && (
                <small>📎 {message.files.join(", ")}</small>
              )}
            </li>
          ) : message.role === "assistant" ? (
            <li key={message.id} className="qchat-msg qchat-msg--ai">
              <Answer reply={message.reply} question={message.question} />
            </li>
          ) : (
            <li
              key={message.id}
              className="qchat-msg qchat-msg--error"
              role="alert"
            >
              <p>{errorText(locale, message.error)}</p>
              {!(
                message.error instanceof ApiError &&
                ["CHAT_LIMIT", "ASSISTANT_DISABLED"].includes(
                  message.error.code,
                )
              ) && (
                <button
                  type="button"
                  className="qchat-chip"
                  disabled={pending}
                  onClick={() => void send(message.question)}
                >
                  {c("retry")}
                </button>
              )}
            </li>
          ),
        )}
        {pending && (
          <li className="qchat-msg qchat-msg--ai qchat-typing" role="status">
            <span className="sr-only">{c("thinking")}</span>
            <span className="qchat-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span aria-hidden="true">{c("thinking")}</span>
          </li>
        )}
      </ol>

      <form
        className="qchat-form"
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
      >
        {files.length > 0 && (
          <ul className="qchat-files">
            {files.map((file) => (
              <li key={file.name}>
                📎 {file.name}
                <button
                  type="button"
                  aria-label={`${c("remove")}: ${file.name}`}
                  onClick={() =>
                    setFiles((all) => all.filter((f) => f.name !== file.name))
                  }
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="qchat-input">
          <label className="sr-only" htmlFor={`${id}-q`}>
            {c("label")}
          </label>
          <textarea
            id={`${id}-q`}
            rows={compact ? 1 : 2}
            maxLength={1000}
            value={draft}
            placeholder={transcribing ? c("transcribing") : c("placeholder")}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(draft);
              }
            }}
          />
          <label className="qchat-icon" title={c("attach")}>
            <input
              type="file"
              className="sr-only"
              accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
              multiple
              disabled={demo}
              onChange={(event) => {
                void pickFiles(Array.from(event.target.files ?? []));
                event.target.value = "";
              }}
            />
            <span className="sr-only">{c("attach")}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21 11.5 12.5 20a5 5 0 0 1-7-7l9-9a3.3 3.3 0 0 1 4.7 4.7l-9 9a1.7 1.7 0 0 1-2.4-2.4l8.2-8.2" />
            </svg>
          </label>
          {!demo && (
            <button
              type="button"
              className={`qchat-icon${recording ? " is-recording" : ""}`}
              aria-label={recording ? c("micStop") : c("mic")}
              aria-pressed={recording}
              disabled={transcribing || pending}
              onClick={toggleMic}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>
            </button>
          )}
          <button
            type="submit"
            className="qchat-send"
            disabled={pending || !draft.trim()}
            aria-label={c("send")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
        {fileError && (
          <p role="alert" className="qchat-small">
            {c("fileError")}
          </p>
        )}
        {micError && (
          <p role="alert" className="qchat-small">
            {c("micError")}
          </p>
        )}
        <p className="qchat-small">
          {c("privacy")}
          {remaining != null && (
            <>
              {" "}
              · {c("remaining")}: <strong>{remaining}</strong>
            </>
          )}
        </p>
        {files.length === 0 && !compact && (
          <p className="qchat-small">{c("attachHint")}</p>
        )}
      </form>
    </section>
  );
}
