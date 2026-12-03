import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useBusiness, useRuntime } from "../../app/runtime";
import { customerInputErrors, readCustomer } from "../../shared/api/bindings";
import { ApiError } from "../../shared/api/client";
import type { Customer, CustomerInput } from "../../shared/api/models";
import type { components } from "../../shared/api/generated";
import { useI18n } from "../../shared/i18n";
import { Alert, Button, ErrorState, Input } from "../../shared/ui";

export function EditCustomer({
  customer,
  onSaved,
}: {
  customer: Customer;
  onSaved: () => void;
}) {
  const { api, scope } = useRuntime();
  const { business } = useBusiness();
  const { t } = useI18n();
  const cache = useQueryClient();
  const [input, setInput] = useState<CustomerInput>({
    display_name: customer.display_name,
    note: customer.note ?? "",
    contact: customer.contact ?? "",
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState<CustomerInput | null>(null);
  const lock = useRef(false);
  const active = useRef(true);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      request.current?.abort();
    };
  }, []);
  const errors = customerInputErrors(input);
  async function save() {
    if (
      lock.current ||
      Object.keys(errors).length ||
      customer.business_id !== business.id
    )
      return;
    lock.current = true;
    setPending(true);
    setError(null);
    // Ambiguous responses can only retry the same assignment; server checks the original snapshot.
    const desired = attempt ?? input;
    setAttempt(desired);
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const updated = readCustomer(
        await api.request(
          `/businesses/${business.id}/customers/${customer.id}`,
          {
            method: "PATCH",
            signal: controller.signal,
            body: JSON.stringify({
              expected: {
                display_name: customer.display_name,
                note: customer.note ?? "",
                contact: customer.contact,
              },
              changes: {
                display_name: desired.display_name.trim(),
                note: desired.note.trim(),
                contact: desired.contact.trim() || null,
              },
            } satisfies components["schemas"]["CustomerUpdate"]),
          },
        ),
      );
      if (
        updated.id !== customer.id ||
        updated.business_id !== business.id ||
        updated.display_name !== desired.display_name.trim() ||
        updated.note !== desired.note.trim() ||
        updated.contact !== (desired.contact.trim() || null)
      )
        throw new ApiError(0, "INVALID_RESPONSE");
      if (!active.current) return;
      await cache.invalidateQueries({
        queryKey: [scope, business.id, "customers"],
      });
      if (active.current) onSaved();
    } catch (cause) {
      if (active.current) {
        setError(cause);
        if (cause instanceof ApiError && [400, 422].includes(cause.status))
          setAttempt(null);
      }
    } finally {
      clearTimeout(timeout);
      lock.current = false;
      if (active.current) setPending(false);
    }
  }
  const conflict = error instanceof ApiError && error.status === 409;
  return (
    <form
      className="form-stack"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      aria-busy={pending}
    >
      <Input
        label={t("name")}
        value={input.display_name}
        disabled={pending || !!attempt}
        maxLength={400}
        onChange={(event) =>
          setInput({ ...input, display_name: event.target.value })
        }
        error={
          errors.display_name
            ? t(
                errors.display_name === "required"
                  ? "nameRequired"
                  : "customerNameTooLong",
              )
            : undefined
        }
      />
      <Input
        label={t("note")}
        value={input.note}
        disabled={pending || !!attempt}
        maxLength={4000}
        onChange={(event) => setInput({ ...input, note: event.target.value })}
        error={errors.note ? t("customerNoteTooLong") : undefined}
      />
      <Input
        label={t("contact")}
        value={input.contact}
        disabled={pending || !!attempt}
        maxLength={400}
        onChange={(event) =>
          setInput({ ...input, contact: event.target.value })
        }
        error={errors.contact ? t("customerContactTooLong") : undefined}
      />
      {!!error && (
        <>
          <Alert tone="error">
            {t(conflict ? "customerEditConflict" : "customerEditUncertain")}
          </Alert>
          <ErrorState error={error} />
        </>
      )}
      <Button
        type="submit"
        disabled={pending || conflict || !!Object.keys(errors).length}
      >
        {t(pending ? "saving" : "customerEditSave")}
      </Button>
    </form>
  );
}
