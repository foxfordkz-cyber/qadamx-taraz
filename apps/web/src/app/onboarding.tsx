import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRuntime } from "./runtime";
import type { BusinessInput } from "../shared/api/gateway";
import { useI18n } from "../shared/i18n";
import { Alert, Button, Input, Select } from "../shared/ui";

const categories = [
  ["food", "categoryFood"],
  ["clothes", "categoryClothes"],
  ["home", "categoryHome"],
  ["other", "categoryOther"],
] as const;

/** Shown to a signed-in seller who owns no business yet (self-service onboarding). */
export function CreateBusinessForm({
  onCreated,
  onRefresh,
  refreshing,
}: {
  onCreated: () => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const { gateway } = useRuntime();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<BusinessInput["category"]>("food");
  const create = useMutation({
    mutationFn: (input: BusinessInput) => {
      if (!gateway.createBusiness) throw new Error("onboarding unavailable");
      return gateway.createBusiness(input);
    },
    onSuccess: onCreated,
  });
  const valid = name.trim().length >= 2 && name.trim().length <= 80;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (valid && !create.isPending) create.mutate({ name, category });
  };
  return (
    <form className="onboarding-card" onSubmit={submit} noValidate>
      <h1>{t("createBusinessTitle")}</h1>
      <p>{t("createBusinessHint")}</p>
      <Input
        label={t("createBusinessName")}
        value={name}
        maxLength={80}
        autoComplete="organization"
        onChange={(event) => setName(event.target.value)}
      />
      <Select
        label={t("createBusinessCategory")}
        value={category}
        onChange={(event) =>
          setCategory(event.target.value as BusinessInput["category"])
        }
      >
        {categories.map(([value, key]) => (
          <option key={value} value={value}>
            {t(key)}
          </option>
        ))}
      </Select>
      {create.isError && <Alert tone="error">{t("createBusinessError")}</Alert>}
      <Button type="submit" disabled={!valid || create.isPending}>
        {t(create.isPending ? "createBusinessWorking" : "createBusinessAction")}
      </Button>
      <Button variant="ghost" disabled={refreshing} onClick={onRefresh}>
        {t(refreshing ? "loading" : "refreshAccess")}
      </Button>
    </form>
  );
}
