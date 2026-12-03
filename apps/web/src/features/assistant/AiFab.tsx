import { useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../../shared/i18n";
import { Dialog } from "../../shared/ui";
import { assistantEnabled } from "./state";
import { QadamChat } from "./Chat";
import { chatText } from "./chatText";
import "./ai-hub.css";

/** Floating "Qadam AI" button on every cabinet page: opens the same chat in a dialog. */
export function AiFab() {
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  if (!assistantEnabled()) return null;
  const label = locale === "kk" ? "Qadam AI-ға сұрақ қою" : "Спросить Qadam AI";
  return (
    <>
      <button
        type="button"
        className="ai-fab"
        aria-haspopup="dialog"
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        <span className="ai-fab-ring" aria-hidden="true" />
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 11 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z" />
        </svg>
        <span className="ai-fab-text">AI</span>
      </button>
      <Dialog
        title={chatText(locale, "title")}
        className="ai-fab-dialog"
        open={open}
        onClose={() => setOpen(false)}
      >
        <QadamChat compact />
        <Link
          className="ai-fab-more"
          to="/seller/ai"
          onClick={() => setOpen(false)}
        >
          {locale === "kk" ? "Барлық AI құралдары →" : "Все AI-инструменты →"}
        </Link>
      </Dialog>
    </>
  );
}
