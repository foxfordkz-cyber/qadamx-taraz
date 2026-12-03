import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import { RegistrationPage } from "./registration";
import { AuthCallbackPage } from "./auth-callback";
import {
  BusinessProvider,
  RuntimeProvider,
  useMemberships,
  useRuntime,
} from "./runtime";
import { businessSelectionKey } from "./business-selection";
import { SellerLayout } from "./layout";
import { CreateBusinessForm } from "./onboarding";
import { useServerWaking } from "../shared/api/wakeup";
import { ResearchPage } from "../features/seller/research/ResearchPage";
import {
  DashboardPage,
  LoginPage,
  PendingModule,
  PublicPending,
} from "./pages";
import { modules, type FrontendModules } from "./modules";
import {
  AnalyticsPage,
  CatalogPage,
  CustomersPage,
  InquiriesPage,
} from "../features/seller";
import { ApiError } from "../shared/api/client";
import type { SellerGateway } from "../shared/api/gateway";
import { LanguageSwitch, useI18n } from "../shared/i18n";
import { Alert, Button, EmptyState, ErrorState, Spinner } from "../shared/ui";

function ProtectedSeller() {
  const auth = useAuth();
  const { t } = useI18n();
  const me = useMemberships();
  const { gateway } = useRuntime();
  if (auth.loading) return <Spinner />;
  if (!auth.demo && !auth.session) return <Navigate to="/login" replace />;
  if (auth.expired)
    return <ErrorState error={new ApiError(401, "AUTH_REQUIRED")} />;
  if (me.isPending) return <Spinner />;
  if (me.isError)
    return (
      <div className="standalone-state">
        <LanguageHeader />
        <ErrorState error={me.error} retry={() => void me.refetch()} />
      </div>
    );
  if (!me.data.businesses.length && gateway.createBusiness)
    return (
      <div className="standalone-state">
        <LanguageHeader />
        {auth.session?.user.email && (
          <p style={{ overflowWrap: "anywhere" }}>
            {t("email")}: <strong>{auth.session.user.email}</strong>
          </p>
        )}
        <CreateBusinessForm
          onCreated={() => void me.refetch()}
          onRefresh={() => void me.refetch({ cancelRefetch: false })}
          refreshing={me.isFetching}
        />
      </div>
    );
  if (!me.data.businesses.length)
    return (
      <div className="standalone-state">
        <LanguageHeader />
        {auth.session?.user.email && (
          <p style={{ overflowWrap: "anywhere" }}>
            {t("email")}: <strong>{auth.session.user.email}</strong>
          </p>
        )}
        <EmptyState
          title={t("noBusiness")}
          description={t("noBusinessHint")}
          action={
            <Button
              variant="secondary"
              disabled={me.isFetching}
              onClick={() => void me.refetch({ cancelRefetch: false })}
            >
              {t(me.isFetching ? "loading" : "refreshAccess")}
            </Button>
          }
        />
      </div>
    );
  return (
    <BusinessProvider
      businesses={me.data.businesses}
      persistenceKey={businessSelectionKey(
        auth.demo ? "demo" : auth.session!.user.id,
        import.meta.env.VITE_API_BASE_URL ?? "",
      )}
    >
      <SellerLayout />
    </BusinessProvider>
  );
}
function LanguageHeader() {
  const auth = useAuth();
  const { t } = useI18n();
  const [error, setError] = useState(false);
  return (
    <header className="actions">
      <LanguageSwitch />
      <Button
        variant="secondary"
        onClick={() => {
          void auth.signOut().catch(() => setError(true));
        }}
      >
        {t("logout")}
      </Button>
      {error && <Alert tone="error">{t("signoutError")}</Alert>}
    </header>
  );
}
function WakingNotice() {
  const waking = useServerWaking();
  const { t } = useI18n();
  if (!waking) return null;
  return (
    <div className="waking-notice" role="status" aria-live="polite">
      <Spinner />
      <div>
        <strong>{t("serverWakingTitle")}</strong>
        <p>{t("serverWakingText")}</p>
      </div>
    </div>
  );
}
function RouteEffects() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const cabinet = pathname === "/login" || pathname.startsWith("/seller");
  useEffect(() => {
    document.title = `${t(cabinet ? "cabinet" : "publicTitle")} · Qadam Business`;
  }, [t, cabinet]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}
export function App({
  integrations = modules,
  gateway,
}: {
  integrations?: FrontendModules;
  gateway?: SellerGateway;
}) {
  const auth = useAuth();
  const { t } = useI18n();
  return (
    <RuntimeProvider key={auth.scope} gateway={gateway}>
      <RouteEffects />
      <WakingNotice />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegistrationPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route
          path="/"
          element={integrations.public.home ?? <PublicPending />}
        />
        <Route
          path="/venues/:slug"
          element={integrations.public.venue ?? <PublicPending />}
        />
        <Route
          path="/shops/:slug"
          element={integrations.public.shop ?? <PublicPending />}
        />
        <Route path="/seller" element={<ProtectedSeller />}>
          <Route index element={<DashboardPage />} />
          <Route path="inquiries" element={<InquiriesPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="catalog" element={<CatalogPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="research" element={<ResearchPage />} />
          {(["sale", "debts", "history", "summary"] as const).map((key) => (
            <Route
              key={key}
              path={key}
              element={
                integrations.seller[key] ?? <PendingModule label={key} />
              }
            />
          ))}
        </Route>
        <Route path="*" element={<EmptyState title={t("missingPage")} />} />
      </Routes>
    </RuntimeProvider>
  );
}
