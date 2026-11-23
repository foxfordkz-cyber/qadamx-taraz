import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useBusiness, useRuntime } from "../../../app/runtime";
import { useI18n } from "../../../shared/i18n";
import { formatKZT } from "../../../shared/format";
import {
  Button,
  Card,
  Select,
  Input,
  Spinner,
  ErrorState,
} from "../../../shared/ui";
import { localDate, useSummary } from "../../summary/Summary";
import { toMinor } from "../../ledger/data";

type Plan = { goal: string; sales: string; collection: string };
const fields = ["goal", "sales", "collection"] as const;
export function CashPlan() {
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const { api } = useRuntime();
  const { business } = useBusiness();
  const date = localDate();
  const summary = useSummary(date);
  const [values, setValues] = useState<Plan>({
    goal: "",
    sales: "0",
    collection: "0",
  });
  const [rate, setRate] = useState(100);
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<Partial<Plan> | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const names: Plan = {
    goal: t("Бүгінгі түсім мақсаты", "Цель поступлений за сегодня"),
    sales: t("Қосымша сатылым жоспары", "План дополнительных продаж"),
    collection: t(
      "Бұрынғы қарыздан қайтатын ақша",
      "Ожидаемые погашения старых долгов",
    ),
  };
  const money = (v: number) => formatKZT(v, locale);
  async function read() {
    if (!text.trim() || busy) return;
    setFailed(false);
    setDraft(null);
    setBusy(true);
    try {
      const result = (await api.request(
        `/businesses/${business.id}/local-ai/deep-learning/plan`,
        {
          method: "POST",
          body: JSON.stringify({ question: text.trim(), locale }),
        },
      )) as Record<keyof Plan, unknown>;
      const verified: Partial<Plan> = {};
      for (const f of fields) {
        const value = result[f];
        if (typeof value === "string" && toMinor(value) !== null)
          verified[f] = value;
      }
      setDraft(verified);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  if (summary.isError)
    return (
      <ErrorState error={summary.error} retry={() => void summary.refetch()} />
    );
  if (!summary.data) return <Spinner />;
  const { sales, receipts, balance } = summary.data;
  const goal = toMinor(values.goal),
    gross = toMinor(values.sales),
    collection = toMinor(values.collection);
  const over = collection !== null && collection > balance;
  const planned =
    gross !== null && collection !== null && !over
      ? receipts + Math.round((gross * rate) / 100) + collection
      : null;
  const gap =
    planned !== null && goal !== null ? Math.max(0, goal - planned) : null;
  return (
    <Card>
      <h2>{t("Күннің ақша жоспары", "Денежный план дня")}</h2>
      <p>
        {business.name} · {date} ·{" "}
        {t("Кабинеттегі нақты көрсеткіштер", "Текущие показатели кабинета")}
      </p>
      <div className="neural-values">
        {[
          [t("Бүгінгі сатылым", "Продано сегодня"), sales],
          [t("Түскен ақша", "Уже поступило"), receipts],
          [t("Ашық қарыз", "Открытый долг"), balance],
        ].map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{money(Number(value))}</strong>
          </div>
        ))}
      </div>
      <h3>
        {t(
          "Бүгін қандай нәтижеге жеткіңіз келеді?",
          "Какого результата хотите достичь сегодня?",
        )}
      </h3>
      <label className="field">
        <span>
          {t(
            "Жоспарды өз сөзіңізбен жазыңыз · жергілікті Qwen",
            "Опишите план своими словами · локальная Qwen",
          )}
        </span>
        <textarea
          rows={2}
          maxLength={1000}
          value={text}
          disabled={busy}
          placeholder={t(
            "Мақсат 20000 теңге, тағы 12000 теңгеге сатамын.",
            "Цель 20000 тенге, планирую продать ещё на 12000.",
          )}
          onChange={(e) => {
            setText(e.target.value);
            setDraft(null);
            setFailed(false);
          }}
        />
      </label>
      <Button
        variant="secondary"
        disabled={busy || !text.trim()}
        onClick={() => void read()}
      >
        {busy
          ? t("Модель талдап жатыр…", "Модель разбирает…")
          : t("Жоспарды талдау", "Разобрать план")}
      </Button>
      {failed && (
        <p role="alert">
          {t(
            "Жергілікті модель жауап бере алмады. Сомаларды төменге енгізіңіз.",
            "Локальная модель не ответила. Введите суммы ниже.",
          )}
        </p>
      )}
      {draft && (
        <div aria-live="polite">
          <p>
            {Object.keys(draft).length
              ? t(
                  "Модель тапқан сомаларды тексеріңіз.",
                  "Проверьте суммы, которые выделила модель.",
                )
              : t(
                  "Сомалар анықталмады. Оларды өрістерге енгізіңіз.",
                  "Не удалось определить суммы. Введите их в поля.",
                )}
          </p>
          {fields
            .filter((f) => draft[f] !== undefined)
            .map((f) => (
              <p key={f}>
                {names[f]} · <strong>{money(toMinor(draft[f]!)!)}</strong>
              </p>
            ))}
          {!!Object.keys(draft).length && (
            <Button
              onClick={() => {
                setValues((v) => ({ ...v, ...draft }));
                setDraft(null);
              }}
            >
              {t("Есепке қолдану", "Применить к расчёту")}
            </Button>
          )}
        </div>
      )}
      <div className="neural-controls">
        {fields.map((f) => (
          <Input
            key={f}
            label={names[f] + ", ₸"}
            inputMode="decimal"
            value={values[f]}
            onChange={(e) => setValues({ ...values, [f]: e.target.value })}
          />
        ))}
        <Select
          label={t(
            "Сатылғанда бірден төленетін үлес",
            "Доля оплаты при продаже",
          )}
          value={rate}
          onChange={(e) => setRate(Number(e.target.value))}
        >
          {[0, 25, 50, 75, 100].map((x) => (
            <option value={x} key={x}>
              {x}%
            </option>
          ))}
        </Select>
      </div>
      {over && (
        <p role="alert">
          {t(
            "Күтілетін қайтарым ашық қарыздан асып тұр.",
            "Ожидаемые погашения превышают открытый долг.",
          )}
        </p>
      )}
      {fields.some((f) => values[f] !== "" && toMinor(values[f]) === null) && (
        <p role="alert">
          {t(
            "Соманы теңгемен, ең көбі екі ондық таңбамен енгізіңіз.",
            "Введите сумму в тенге, не более двух знаков после запятой.",
          )}
        </p>
      )}
      {goal !== null && goal > 0 && planned !== null && gap !== null && (
        <div className="neural-values" aria-live="polite">
          <div>
            <span>{t("Жоспардағы жалпы түсім", "Поступления по плану")}</span>
            <strong>{money(planned)}</strong>
          </div>
          <div>
            <span>{t("Мақсатқа жетпейді", "До цели осталось")}</span>
            <strong>{money(gap)}</strong>
          </div>
        </div>
      )}
      {gap !== null && goal !== null && goal > 0 && gap > 0 && rate > 0 && (
        <p>
          {t(
            "Осы төлем үлесімен мақсатқа жету үшін жоспарға қосылатын сатылым",
            "При этой доле оплаты для достижения цели нужны дополнительные продажи на",
          )}{" "}
          <strong>{money(Math.ceil((gap * 100) / rate))}</strong>.
        </p>
      )}
      <small>
        {t(
          "Бұл жоспарды өзгерту касса мен қарыз жазбаларына әсер етпейді.",
          "Расчёт плана не создаёт продаж или погашений.",
        )}
      </small>
    </Card>
  );
}

type Pattern = {
  state: "short" | "sparse" | "ready";
  available: number;
  required: number;
  fit_days?: number;
  threshold?: number;
  windows?: {
    start: string;
    end: string;
    total_minor: number;
    score: number;
    flagged: boolean;
  }[];
};
export function ShopPattern() {
  const { locale } = useI18n();
  const t = (kk: string, ru: string) => (locale === "kk" ? kk : ru);
  const { business } = useBusiness();
  const { scope, api } = useRuntime();
  const q = useQuery({
    queryKey: [scope, business.id, "shop-pattern", localDate()],
    retry: false,
    queryFn: async ({ signal }) =>
      (await api.request(
        `/businesses/${business.id}/local-ai/deep-learning/shop-pattern`,
        { signal },
      )) as Pattern,
  });
  return (
    <Card>
      <h2>{t("Дүкеннің сату ырғағы", "Ритм продаж магазина")}</h2>
      <p>
        {business.name} ·{" "}
        {t(
          "Автокодер дүкеннің өткен апталарынан сату ырғағын үйренеді. Соңғы жеті күннің әрқайсысында аяқталатын апталарды тексеріп, өзгерісі ең күшті кезеңді көрсетеді.",
          "Автоэнкодер учится на прошлых неделях этого магазина. Он проверяет семь недельных окон, заканчивающихся в последние семь полных дней, и выделяет самое необычное.",
        )}
      </p>
      {q.isError ? (
        <ErrorState error={q.error} retry={() => void q.refetch()} />
      ) : !q.data ? (
        <Spinner />
      ) : q.data.state === "ready" ? (
        <>
          <p>
            {t("Оқыту күндері", "Дней обучения")} · {q.data.fit_days}.{" "}
            {t("Валидация шегі", "Порог валидации")} ·{" "}
            {q.data.threshold?.toFixed(3)}.
          </p>
          <ol className="neural-list">
            {q.data.windows?.map((row) => (
              <li key={row.end}>
                <strong>
                  {row.start} — {row.end}
                </strong>
                <span>
                  {formatKZT(row.total_minor, locale)} · {row.score.toFixed(3)}{" "}
                  ·{" "}
                  {row.flagged
                    ? t("тексеру керек", "выше порога")
                    : t("әдеттегі аралық", "в пределах порога")}
                </span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p role="status">
          {q.data.state === "short"
            ? t(
                "Оқытуға кемінде 91 толық күн керек.",
                "Для обучения нужен минимум 91 полный день.",
              )
            : t(
                "Оқыту кезеңінде сатылым әртүрлілігі жеткіліксіз: кемінде 7 сатылымды күн және екі түрлі мән қажет.",
                "В обучающем периоде нужны минимум семь дней с продажами и два различных значения.",
              )}{" "}
          {t("Қолжетімді күндер", "Доступно дней")} · {q.data.available}.
        </p>
      )}
    </Card>
  );
}
