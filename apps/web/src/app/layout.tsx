import { Suspense, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "./auth";
import { useBusiness, useRuntime, hasUnsavedResearchFeedback } from "./runtime";
import { LanguageSwitch, useI18n, type TranslationKey } from "../shared/i18n";
import {
  Alert,
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  Select,
  Spinner,
} from "../shared/ui";
import { Brand, QadamMark } from "../shared/ui/Brand";
import { Icon, type IconName } from "../shared/ui/Icon";
import { AiFab } from "../features/assistant/AiFab";
import "./seller-navigation.css";
import "./motion.css";
import "./page-style.css";

type SellerLink = { path: string; label: TranslationKey; icon: IconName };
const primaryLinks: SellerLink[] = [
  { path: "", label: "home", icon: "home" },
  { path: "sale", label: "sale", icon: "sale" },
  { path: "debts", label: "debts", icon: "debts" },
  { path: "analytics", label: "analytics", icon: "summary" },
];
const businessLinks: SellerLink[] = [
  { path: "inquiries", label: "inquiries", icon: "inquiries" },
  { path: "customers", label: "customers", icon: "customers" },
  { path: "catalog", label: "catalog", icon: "catalog" },
  { path: "history", label: "history", icon: "history" },
  { path: "summary", label: "summary", icon: "summary" },
];
/** Forecasts, risk tools and experiments live apart from daily work. */
const researchLink: SellerLink = {
  path: "research",
  label: "research",
  icon: "forecast",
};
const studioLink: SellerLink = {
  path: "deep-learning",
  label: "neuralLab",
  icon: "pulse",
};
const aiLink: SellerLink = { path: "ai", label: "aiHub", icon: "spark" };
export function SellerLayout() {
  const { t } = useI18n();
  const auth = useAuth();
  // The risk studio needs the server; demo mode has no backend.
  const labLinks: SellerLink[] = auth.demo
    ? [aiLink, researchLink]
    : [aiLink, studioLink, researchLink];
  const allSecondary = [...businessLinks, ...labLinks];
  const { drafts } = useRuntime();
  const { business, businesses, selectBusiness } = useBusiness();
  const navigate = useNavigate();
  const { pathname, key: locationKey } = useLocation();
  const [menu, setMenu] = useState({ locationKey, open: false });
  // Reset for every history entry, including Back/Forward, without reopening
  // a previously visited entry that happened to have its menu open.
  if (menu.locationKey !== locationKey) {
    setMenu({ locationKey, open: false });
  }
  const menuOpen = menu.locationKey === locationKey && menu.open;
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  async function logout() {
    if (
      hasUnsavedResearchFeedback(drafts) &&
      !window.confirm(t("researchUnsavedLogout"))
    )
      return;
    setLogoutPending(true);
    setLogoutError(false);
    try {
      await auth.signOut();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError(true);
    } finally {
      setLogoutPending(false);
    }
  }
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        {t("skip")}
      </a>
      <aside className="sidebar">
        <Brand to="/seller" />
        <p className="sidebar-label">{t("cabinet")}</p>
        <nav className="seller-primary-nav" aria-label={t("cabinet")}>
          {primaryLinks.map((link) => (
            <NavLink
              key={link.path}
              end
              to={`/seller${link.path ? `/${link.path}` : ""}`}
            >
              <Icon name={link.icon} />
              <span>{t(link.label)}</span>
            </NavLink>
          ))}
        </nav>
        <NavLink className="sidebar-ai" to="/seller/ai">
          <span className="sidebar-ai-orb" aria-hidden="true">
            <Icon name="spark" />
          </span>
          <span>
            <strong>{t("aiHub")}</strong>
            <small>{t("aiHubHint")}</small>
          </span>
        </NavLink>
        <details
          className="seller-secondary-nav"
          key={locationKey}
          open={allSecondary.some(
            (link) => pathname === `/seller/${link.path}`,
          )}
        >
          <summary>
            <Icon name="menu" />
            <span>{t("menu")}</span>
          </summary>
          <nav aria-label={t("more")}>
            {allSecondary
              .filter((link) => link !== aiLink)
              .map((link) => (
                <NavLink key={link.path} end to={`/seller/${link.path}`}>
                  <Icon name={link.icon} />
                  <span>{t(link.label)}</span>
                </NavLink>
              ))}
          </nav>
        </details>
        <div className="sidebar-footer">
          <Icon name="shop" />
          <strong>Qadam · Қазақстан</strong>
          <small>{t("storefrontHint")}</small>
          <Link to="/">
            {t("storefront")} <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="mobile-brand">
            <Link to="/seller" aria-label={t("home")}>
              <QadamMark />
            </Link>
          </div>
          <div className="business-control">
            <span className="business-control-icon">
              <Icon name="shop" />
            </span>
            <Select
              label={t("business")}
              value={business.id}
              onChange={(e) => selectBusiness(e.target.value)}
            >
              {businesses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="topbar-actions">
            <span className="mode-label">
              <span className="mode-dot" />
              {t(auth.demo ? "demo" : "liveMode")}
            </span>
            <LanguageSwitch />
            <Button
              variant="ghost"
              disabled={logoutPending}
              onClick={() => void logout()}
            >
              {t("logout")}
            </Button>
          </div>
        </header>
        <div className="content-wrap">
          {auth.demo && (
            <div className="demo-banner" role="status">
              <Badge>{t("demo")}</Badge>
              <div>
                <strong>{t("demoTitle")}</strong>
                <p>{t("demoHint")}</p>
              </div>
            </div>
          )}
          {!auth.demo && business.is_demo && (
            <div className="demo-banner synthetic-banner" role="status">
              <Badge>{t("syntheticBadge")}</Badge>
              <div>
                <strong>{t("syntheticTitle")}</strong>
                <p>{t("syntheticHint")}</p>
              </div>
            </div>
          )}
          {logoutError && <Alert tone="error">{t("signoutError")}</Alert>}
          <main id="main-content" tabIndex={-1} key={business.id}>
            <Suspense fallback={<Spinner />}>
              <Outlet />
            </Suspense>
            {auth.demo &&
              ["debts", "history", "summary"].some(
                (path) => pathname === `/seller/${path}`,
              ) && (
                <Card className="financial-demo-state">
                  <Icon name="summary" />
                  <EmptyState
                    title={t("financialDemoTitle")}
                    description={t("financialDemoHint")}
                  />
                </Card>
              )}
          </main>
        </div>
      </div>
      {pathname !== "/seller/ai" && <AiFab />}
      <nav className="bottom-nav seller-bottom-nav" aria-label={t("cabinet")}>
        {primaryLinks.map((link) => (
          <NavLink
            key={link.path}
            end
            to={`/seller${link.path ? `/${link.path}` : ""}`}
          >
            <Icon name={link.icon} />
            <span>{t(link.label)}</span>
          </NavLink>
        ))}
        <button
          type="button"
          aria-label={t("more")}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          className={
            allSecondary.some((link) => pathname === `/seller/${link.path}`)
              ? "is-active"
              : ""
          }
          onClick={() => setMenu({ locationKey, open: true })}
        >
          <Icon name="menu" />
          <span>{t("menu")}</span>
        </button>
      </nav>
      <Dialog
        title={t("more")}
        open={menuOpen}
        onClose={() => setMenu({ locationKey, open: false })}
      >
        <nav className="section-menu" aria-label={t("more")}>
          <p className="section-menu-heading">{t("menuDaily")}</p>
          {businessLinks.map((link) => (
            <NavLink
              key={link.path}
              end
              to={`/seller/${link.path}`}
              onClick={() => setMenu({ locationKey, open: false })}
            >
              <Icon name={link.icon} />
              <span>{t(link.label)}</span>
              <span aria-hidden="true">→</span>
            </NavLink>
          ))}
          <p className="section-menu-heading">{t("menuLabs")}</p>
          {labLinks.map((link) => (
            <NavLink
              key={link.path}
              end
              to={`/seller/${link.path}`}
              onClick={() => setMenu({ locationKey, open: false })}
            >
              <Icon name={link.icon} />
              <span>{t(link.label)}</span>
              <span aria-hidden="true">→</span>
            </NavLink>
          ))}
          <Link to="/" onClick={() => setMenu({ locationKey, open: false })}>
            <Icon name="shop" />
            <span>{t("storefront")}</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </Dialog>
    </div>
  );
}
