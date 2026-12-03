import { useQuery } from "@tanstack/react-query";
import { useBusiness, useRuntime } from "../app/runtime";
import { ApiError } from "./api/client";

// The hosted lab: small models run in the API process; text and speech features call Gemini
// server-side. Everything below says "Gemini" because that is the model that actually runs.
const messages = {
  transcribe: ["Получить текст из записи", "Жазбадан мәтін алу"],
  transcribing: ["Gemini распознаёт речь…", "Gemini сөзді танып жатыр…"],
  transcriptHint: [
    "Текст распознан. Исправьте имена и суммы, затем подготовьте AI-черновик.",
    "Мәтін танылды. Есімдер мен сомаларды түзетіп, AI нобайын дайындаңыз.",
  ],
  transcriptionHint: [
    "Сначала получите текст и поправьте его. Запись один раз уходит в Gemini и нигде не хранится; деньги автоматически не записываются.",
    "Алдымен мәтінді алып, түзетіңіз. Жазба Gemini-ге бір рет жіберіледі де, еш жерде сақталмайды; ақша автоматты жазылмайды.",
  ],
  facts: ["Данные магазина", "Дүкен деректері"],
  advice: ["Бизнес-совет от AI", "AI бизнес-кеңесі"],
  adviceHint: [
    "Общий совет модели, а не отчёт по вашей базе. Здесь AI не получает баланс или список клиентов и не выполняет операции.",
    "Бұл — модельдің жалпы кеңесі, базаңыздың есебі емес. Мұнда AI баланс пен клиенттер тізімін алмайды және операция жасамайды.",
  ],
  adviceQuestion: ["Вопрос о бизнесе", "Бизнес туралы сұрақ"],
  adviceAsk: ["Получить совет", "Кеңес алу"],
  adviceBusy: ["Gemini готовит совет…", "Gemini кеңес дайындап жатыр…"],
  adviceSource: [
    "AI-совет · проверьте применимость к своему бизнесу",
    "AI кеңесі · бизнесіңізге сәйкестігін тексеріңіз",
  ],
  statusError: [
    "Не удалось проверить состояние AI. Повторите позже.",
    "AI күйін тексеру мүмкін болмады. Кейінірек қайталаңыз.",
  ],
  retryStatus: ["Проверить состояние", "Күйін тексеру"],
  remaining: [
    "Запросов Gemini осталось сегодня",
    "Бүгін қалған Gemini сұраулары",
  ],
  limit: [
    "Дневной лимит Gemini закончился. Завтра он обновится. Ручной ввод и расчёты без AI доступны.",
    "Gemini-дің күндік лимиті аяқталды. Ертең жаңарады. Қолмен енгізу және AI-сыз есептер қолжетімді.",
  ],
  disabled: [
    "На этом сервере Gemini не подключён. Ручной ввод и расчёты без AI доступны.",
    "Бұл серверде Gemini қосылмаған. Қолмен енгізу және AI-сыз есептер қолжетімді.",
  ],
  asrError: [
    "Не удалось распознать запись. Проверьте звук, выберите язык или введите текст вручную.",
    "Жазбаны тану мүмкін болмады. Дыбысты тексеріңіз, тілді таңдаңыз немесе мәтінді қолмен енгізіңіз.",
  ],
  timeout: [
    "Ответ не пришёл вовремя. Ваш текст сохранён; повторите по своему решению.",
    "Жауап уақытында келмеді. Мәтініңіз сақталды; өз қалауыңызбен қайталаңыз.",
  ],
  quota: [
    "Gemini сейчас перегружен или исчерпал квоту. Подождите минуту и повторите, либо введите вручную.",
    "Gemini қазір бос емес немесе квотасы таусылды. Бір минут күтіп қайталаңыз немесе қолмен енгізіңіз.",
  ],
  unavailable: [
    "AI не ответил. Это не готовый ответ модели. Проверьте подключение и повторите только по своему решению.",
    "AI жауап бермеді. Бұл модельдің дайын жауабы емес. Байланысты тексеріп, өз қалауыңызбен қайталаңыз.",
  ],
} as const;
export function labText(locale: string, key: keyof typeof messages) {
  return messages[key][locale === "kk" ? 1 : 0];
}
export function labError(locale: string, error: unknown) {
  const code = error instanceof ApiError ? error.code : "";
  return labText(
    locale,
    code === "LAB_LIMIT"
      ? "limit"
      : code === "AI_QUOTA_EXCEEDED"
        ? "quota"
        : code === "AI_TIMEOUT"
          ? "timeout"
          : "unavailable",
  );
}

export interface LabStatus {
  gemini: boolean;
  model: string | null;
  remaining: number;
}

/** Which model really runs for this shop (never a key). Only for signed-in, live shops. */
export function useLabStatus() {
  const { api, scope, gateway } = useRuntime();
  const { business } = useBusiness();
  return useQuery({
    queryKey: ["lab-status", scope, business.id],
    enabled: gateway.mode === "live",
    staleTime: 2000,
    retry: false,
    queryFn: async ({ signal }): Promise<LabStatus> => {
      const value = (await api.request(
        `/businesses/${business.id}/lab/status`,
        {
          signal,
        },
      )) as Record<string, unknown> | null;
      if (
        !value ||
        value.runtime !== "hosted" ||
        typeof value.gemini !== "boolean" ||
        typeof value.remaining !== "number"
      )
        throw new ApiError(502, "INVALID_RESPONSE");
      return {
        gemini: value.gemini,
        model: typeof value.model === "string" ? value.model : null,
        remaining: value.remaining,
      };
    },
  });
}
