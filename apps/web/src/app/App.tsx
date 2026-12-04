import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import { RegistrationPage } from "./registration";
import { AuthCallbackPage } from "./auth-callback";
import { BusinessOnboarding } from "./BusinessOnboarding";
import { BusinessProvider, RuntimeProvider, useMemberships } from "./runtime";
import { businessSelectionKey } from "./business-selection";
import { SellerLayout } from "./layout";
import { useServerWaking } from "../shared/api/wakeup";
import { LoginPage, PendingModule, PublicPending } from "./pages";
import { modules, type FrontendModules } from "./modules";
import { ApiError } from "../shared/api/client";
import type { SellerGateway } from "../shared/api/gateway";
import { LanguageSwitch, useI18n } from "../shared/i18n";
import { Alert, Button, EmptyState, ErrorState, Spinner } from "../shared/ui";

// Seller screens load on demand so the public home ships less JavaScript and CSS.
const DashboardPage = lazy(() =>
  import("../features/seller/Dashboard").then((m) => ({
    default: m.DashboardPage,
  })),
);
const InquiriesPage = lazy(() =>
  import("../features/seller/Inquiries").then((m) => ({
    default: m.InquiriesPage,
  })),
);
const CustomersPage = lazy(() =>
  import("../features/seller/Customers").then((m) => ({
    default: m.CustomersPage,
  })),
);
const CatalogPage = lazy(() =>
  import("../features/seller/Catalog").then((m) => ({
    default: m.CatalogPage,
  })),
);
const AnalyticsPage = lazy(() =>
  import("../features/seller/analytics/AnalyticsPage").then((m) => ({
    default: m.AnalyticsPage,
  })),
);
const NeuralLab = lazy(() =>
  import("../features/seller/research/NeuralLab").then((m) => ({
    default: m.NeuralLab,
  })),
);
const ResearchPage = lazy(() =>
  import("../features/seller/research/ResearchPage").then((m) => ({
    default: m.ResearchPage,
  })),
);
const AiHub = lazy(() =>
  import("../features/assistant/AiHub").then((m) => ({ default: m.AiHub })),
);

function ProtectedSeller() {
  const auth = useAuth();
  const { t } = useI18n();
  const me = useMemberships();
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
        <BusinessOnboarding
          onCreated={async (id) => {
            const refreshed = await me.refetch();
            if (
              !refreshed.isSuccess ||
              !refreshed.data?.businesses.some((business) => business.id === id)
            ) {
              throw refreshed.error ?? new ApiError(0, "INVALID_RESPONSE");
            }
          }}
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
          path="/venues"
          element={integrations.public.venues ?? <PublicPending />}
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
          <Route path="deep-learning" element={<NeuralLab />} />
          <Route
            path="deep-learning/basket"
            element={<NeuralLab tool="basket" />}
          />
          <Route
            path="deep-learning/stock"
            element={<NeuralLab tool="stock" />}
          />
          <Route path="research" element={<ResearchPage />} />
          <Route
            path="ai"
            element={
              <Suspense fallback={<Spinner />}>
                <AiHub />
              </Suspense>
            }
          />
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
