import { createElement, lazy, type ReactNode } from "react";
export type SellerModule = "sale" | "debts" | "history" | "summary";
/** Integration point owned by seller-web. Import supplied page exports here.
 * Module pages render inside BusinessProvider and useBusiness()/useRuntime().
 * Public pages are outside the authentication guard.
 */
export interface FrontendModules {
  seller: Partial<Record<SellerModule, ReactNode>>;
  public: Partial<Record<"home" | "venues" | "venue" | "shop", ReactNode>>;
}
const Sale = lazy(() =>
  import("../features/voice/Sale").then((m) => ({ default: m.Sale })),
);
const Debts = lazy(() =>
  import("../features/ledger/Ledger").then((m) => ({ default: m.Debts })),
);
const History = lazy(() =>
  import("../features/ledger/Ledger").then((m) => ({ default: m.History })),
);
const Summary = lazy(() =>
  import("../features/summary/Summary").then((m) => ({ default: m.Summary })),
);
import Explore from "../features/explore/ExplorePage";
import Venue from "../features/explore/VenuePage";
import Venues from "../features/explore/VenuesPage";
import Shop from "../features/explore/ShopPage";
export const modules: FrontendModules = {
  seller: {
    sale: createElement(Sale),
    debts: createElement(Debts),
    history: createElement(History),
    summary: createElement(Summary),
  },
  public: {
    home: createElement(Explore),
    venues: createElement(Venues),
    venue: createElement(Venue),
    shop: createElement(Shop),
  },
};
