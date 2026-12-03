import { useEffect, useId, useRef, useState } from "react";
import { useBusiness, useRuntime } from "../../app/runtime";
import { useI18n } from "../../shared/i18n";
import { ApiError } from "../../shared/api/client";
import "./photo-text.css";

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_SIDE = 1600;

const text = {
  button: ["Фото чека или тетради", "Чек не дәптер фотосы"],
  hint: [
    "AI перепишет текст с фото в поле выше. Проверьте его — запись появится только после вашего подтверждения.",
    "AI фотодағы мәтінді жоғарыдағы өріске көшіреді. Тексеріңіз — жазба тек сіз растағаннан кейін сақталады.",
  ],
  reading: ["Читаю фото…", "Фотоны оқып жатырмын…"],
  done: [
    "Текст с фото вставлен. Проверьте и нажмите «Подготовить черновик».",
    "Фотодағы мәтін қойылды. Тексеріп, «Жазбаны дайындау» батырмасын басыңыз.",
  ],
  empty: ["На фото не найден текст.", "Фотодан мәтін табылмады."],
  type: ["Нужен снимок JPEG, PNG или WebP.", "JPEG, PNG не WebP суреті керек."],
  large: [
    "Фото больше 4 МБ даже после сжатия.",
    "Фото сығылғаннан кейін де 4 МБ-тан үлкен.",
  ],
  limit: [
    "Лимит AI на сегодня исчерпан. Введите текст вручную.",
    "Бүгінгі AI лимиті таусылды. Мәтінді қолмен енгізіңіз.",
  ],
  failed: [
    "Не удалось прочитать фото. Введите текст вручную.",
    "Фотоны оқу мүмкін болмады. Мәтінді қолмен енгізіңіз.",
  ],
} as const;

/** Phone photos are large: scale to 1600 px and re-encode as JPEG before upload. */
async function shrink(file: File): Promise<Blob> {
  if (typeof createImageBitmap !== "function") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= MAX_BYTES) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas
      .getContext("2d")
      ?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

/** Photo of a receipt or a notebook page → editable text in the sale field (Gemini, server side). */
export function PhotoToText({
  disabled,
  autoFocus,
  onText,
}: {
  disabled?: boolean;
  autoFocus?: boolean;
  onText: (value: string) => void;
}) {
  const { locale } = useI18n();
  const { api } = useRuntime();
  const { business } = useBusiness();
  const tx = (k: keyof typeof text) => text[k][locale === "kk" ? 1 : 0];
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hintId = useId();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{
    ok: boolean;
    key: keyof typeof text;
  } | null>(null);

  useEffect(() => {
    if (autoFocus) button.current?.focus();
  }, [autoFocus]);

  const read = async (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setNote({ ok: false, key: "type" });
      return;
    }
    setBusy(true);
    setNote({ ok: true, key: "reading" });
    try {
      const image = await shrink(file);
      if (image.size > MAX_BYTES) {
        setNote({ ok: false, key: "large" });
        return;
      }
      const form = new FormData();
      form.append("photo", image, image === file ? file.name : "photo.jpg");
      const result = await api.request(
        `/businesses/${business.id}/lab/photo-text`,
        {
          method: "POST",
          body: form,
        },
      );
      const value =
        result &&
        typeof result === "object" &&
        "text" in result &&
        typeof result.text === "string"
          ? result.text.trim()
          : "";
      if (!value) {
        setNote({ ok: false, key: "empty" });
        return;
      }
      onText(value);
      setNote({ ok: true, key: "done" });
    } catch (error) {
      const code = error instanceof ApiError ? error.code : "";
      setNote({
        ok: false,
        key:
          code === "LAB_LIMIT" || code === "AI_LIMIT"
            ? "limit"
            : code === "PHOTO_TOO_LARGE"
              ? "large"
              : code === "UNSUPPORTED_PHOTO"
                ? "type"
                : "failed",
      });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="photo-text">
      <button
        ref={button}
        type="button"
        id="qadam-photo-sale"
        className="photo-text-button"
        disabled={disabled || busy}
        aria-describedby={hintId}
        onClick={() => input.current?.click()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" />
          <circle cx="12" cy="13.2" r="3.6" />
        </svg>
        {busy ? tx("reading") : tx("button")}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        hidden
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => void read(e.target.files?.[0])}
      />
      <p id={hintId} className="ledger-hint">
        {tx("hint")}
      </p>
      {note && note.key !== "reading" && (
        <p
          role={note.ok ? "status" : "alert"}
          className={note.ok ? "photo-text-ok" : "ledger-error"}
        >
          {tx(note.key)}
        </p>
      )}
    </div>
  );
}
