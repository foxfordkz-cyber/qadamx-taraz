import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useBusiness, useRuntime } from "../../app/runtime";
import { useI18n } from "../../shared/i18n";
import { Alert, ErrorState, Spinner } from "../../shared/ui";
import { localDate } from "../summary/Summary";
import "./today-list.css";

type Item = {
  id: string;
  kind: "old_debt" | "remind" | "day_summary";
  title: string;
  reason: string;
  button: "open_debt" | "copy_reminder" | "open_summary";
  button_label: string;
  link: string;
  text?: string | null;
};
type Today = { items: Item[]; ai: boolean; model?: string | null };

/** At most 3 actions chosen by fixed rules on the server; AI may only reword the reasons. */
export function TodayList() {
  const { scope, api, gateway } = useRuntime();
  const { business } = useBusiness();
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const demo = gateway.mode === "demo";
  const [worded, setWorded] = useState<Today | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const base = `/businesses/${business.id}/today`;
  const q = useQuery({
    queryKey: [scope, business.id, "today", locale, localDate()],
    enabled: !demo,
    retry: false,
    staleTime: 30_000,
    queryFn: async ({ signal }) =>
      (await api.request(`${base}?locale=${locale}`, { signal })) as Today,
  });
  const polish = useMutation({
    mutationFn: async () =>
      (await api.request(`${base}/polish`, {
        method: "POST",
        body: JSON.stringify({ locale }),
      })) as Today,
    onSuccess: (data) => setWorded(data.ai ? data : null),
  });
  const data = worded && worded.items.length ? worded : q.data;
  async function copy(item: Item) {
    try {
      await navigator.clipboard.writeText(item.text ?? "");
      setCopied(item.id);
    } catch {
      setCopied(null);
    }
  }
  return (
    <section className="today-list" aria-labelledby="today-title">
      <div className="cabinet-section-heading">
        <h2 id="today-title">
          {t("Бүгін не істеу керек", "Что сделать сегодня")}
        </h2>
        {data?.items.length ? (
          <button
            type="button"
            className="today-polish"
            disabled={polish.isPending}
            onClick={() => polish.mutate()}
          >
            {polish.isPending
              ? t("Жазылуда…", "Пишу…")
              : t("✦ AI мәтінін жақсарту", "✦ Улучшить текст AI")}
          </button>
        ) : null}
      </div>
      <p className="muted cabinet-period">
        {t(
          "Үш әрекеттен аспайды. Ереже бойынша сервердегі деректерден есептеледі.",
          "Не больше трёх действий. Считается по правилам из данных сервера.",
        )}
        {data?.ai && ` ${t("Мәтінді AI жазды.", "Текст переписал AI.")}`}
      </p>
      {demo ? (
        <Alert>
          {t(
            "Демо режимде тізім жоқ: ол нақты дүкен деректерін қажет етеді.",
            "В демо-режиме списка нет: ему нужны данные настоящего магазина.",
          )}
        </Alert>
      ) : q.isError ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : q.isPending ? (
        <Spinner />
      ) : !data || data.items.length === 0 ? (
        <p className="today-empty">
          {t(
            "Бүгін шұғыл ештеңе жоқ. Сатылым мен қарыз пайда болса, осында шығады.",
            "Срочного ничего нет. Когда появятся продажи и долги, они будут здесь.",
          )}
        </p>
      ) : (
        <ol className="today-items">
          {data.items.map((item) => (
            <li key={item.id} className={`today-item today-${item.kind}`}>
              <div>
                <strong>{item.title}</strong>
                <p>{item.reason}</p>
                {item.text && (
                  <blockquote className="today-text">{item.text}</blockquote>
                )}
              </div>
              {item.button === "copy_reminder" ? (
                <button
                  type="button"
                  className="today-button"
                  onClick={() => void copy(item)}
                >
                  {copied === item.id
                    ? t("Көшірілді", "Скопировано")
                    : item.button_label}
                </button>
              ) : (
                <Link className="today-button" to={item.link}>
                  {item.button_label}
                </Link>
              )}
            </li>
          ))}
        </ol>
      )}
      {polish.isError && (
        <p className="muted" role="status">
          {t(
            "AI қазір жауап бермеді, ереже мәтіні қалды.",
            "AI сейчас не ответил, остался текст по правилам.",
          )}
        </p>
      )}
    </section>
  );
}
