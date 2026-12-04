import { useEffect, useState } from "react";
import { useT } from "./i18n";

const STEPS = 3;

/** Looping illustration of the core flow: phrase -> draft -> debt. Example numbers, no data. */
export function HeroDemo() {
  const { t } = useT();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setStep(STEPS - 1);
      return;
    }
    const id = window.setInterval(() => setStep((s) => (s + 1) % STEPS), 3200);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="hd" data-step={step}>
      <p className="hd-tag">{t("hd_example")}</p>
      <ol className="hd-steps" aria-hidden="true">
        {[t("step_say"), t("step_check"), t("step_debt")].map((label, i) => (
          <li key={label} data-on={i <= step || undefined}>
            <span>{i + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <div className="hd-bubble">
        <span className="hd-mic" aria-hidden="true" />
        <q key={step === 0 ? "a" : "b"}>{t("hd_phrase")}</q>
      </div>
      <dl className="hd-draft" data-show={step >= 1 || undefined}>
        <div>
          <dt>{t("hd_client")}</dt>
          <dd>Айгүл</dd>
        </div>
        <div>
          <dt>{t("hd_total")}</dt>
          <dd>4 200 ₸</dd>
        </div>
        <div>
          <dt>{t("hd_paid")}</dt>
          <dd>2 200 ₸</dd>
        </div>
      </dl>
      <div className="hd-debt" data-show={step >= 2 || undefined}>
        <span>{t("hd_debt")}</span>
        <strong>2 000 ₸</strong>
        <small>{t("hd_confirm")}</small>
      </div>
    </div>
  );
}
