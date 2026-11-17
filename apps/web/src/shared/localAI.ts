import { useQuery } from "@tanstack/react-query";
import { ApiError } from "./api/client";

export const localAIEnabled = () => import.meta.env.VITE_LOCAL_AI === "true";

const messages = {
  transcribe: ["Распознать речь бесплатно", "Сөзді тегін тану"],
  transcribing: [
    "Whisper распознаёт речь на ноутбуке…",
    "Whisper ноутбукта сөзді танып жатыр…",
  ],
  transcriptHint: [
    "Текст распознан. Исправьте имена и суммы, затем подготовьте AI-черновик.",
    "Мәтін танылды. Есімдер мен сомаларды түзетіп, AI нобайын дайындаңыз.",
  ],
  transcriptionHint: [
    "Сначала получите редактируемый текст без расхода Gemini. Запись и деньги не отправляются автоматически.",
    "Алдымен Gemini лимитін жұмсамай, түзетілетін мәтінді алыңыз. Жазба мен ақша автоматты жіберілмейді.",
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
    "Не удалось проверить локальный AI. Проверьте запуск сервера.",
    "Жергілікті AI күйін тексеру мүмкін болмады. Серверді тексеріңіз.",
  ],
  retryStatus: ["Проверить состояние", "Күйін тексеру"],
  limit: [
    "Разрешённый лимит Gemini закончился. Автоповтора нет. Бесплатное распознавание речи и ручной ввод доступны.",
    "Рұқсат етілген Gemini лимиті аяқталды. Автоматты қайталау жоқ. Тегін сөз тану мен қолмен енгізу қолжетімді.",
  ],
  disabled: [
    "В этом запуске Gemini выключен. Откройте START_QADAM_AI_TEST.cmd.",
    "Бұл іске қосуда Gemini өшірулі. START_QADAM_AI_TEST.cmd ашыңыз.",
  ],
  asrError: [
    "Whisper не смог распознать запись. Проверьте звук, выберите язык или введите текст вручную.",
    "Whisper жазбаны тани алмады. Дыбысты тексеріңіз, тілді таңдаңыз немесе мәтінді қолмен енгізіңіз.",
  ],
  timeout: [
    "Ответ не пришёл вовремя. Автоматического повтора нет; ваш текст сохранён.",
    "Жауап уақытында келмеді. Автоматты қайталау жоқ; мәтініңіз сақталды.",
  ],
  unavailable: [
    "AI не ответил. Это не готовый ответ модели. Проверьте подключение и повторите только по своему решению.",
    "AI жауап бермеді. Бұл модельдің дайын жауабы емес. Байланысты тексеріп, өз қалауыңызбен қайталаңыз.",
  ],
} as const;
export function localText(locale: string, key: keyof typeof messages) {
  return messages[key][locale === "kk" ? 1 : 0];
}
export function localError(locale: string, error: unknown) {
  const code = error instanceof ApiError ? error.code : "";
  return localText(
    locale,
    code === "LOCAL_AI_LIMIT"
      ? "limit"
      : code === "LOCAL_AI_DISABLED"
        ? "disabled"
        : code.startsWith("LOCAL_ASR")
          ? "asrError"
          : code === "AI_TIMEOUT"
            ? "timeout"
            : "unavailable",
  );
}

export function useLocalAIStatus() {
  return useQuery({
    queryKey: ["local-ai-status"],
    enabled: localAIEnabled(),
    staleTime: 2000,
    retry: false,
    queryFn: async ({ signal }) => {
      const r = await fetch("/local/status", {
        signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
        redirect: "error",
      });
      if (!r.ok) throw new Error("Local runtime unavailable");
      const value = await r.json();
      if (
        value.mode !== "LOCAL DEVELOPMENT" ||
        typeof value.external_requests_remaining !== "number"
      )
        throw new Error("Invalid local status");
      return {
        remaining: value.external_requests_remaining as number,
        advice: value.local_tools?.advice === true,
      };
    },
  });
}
