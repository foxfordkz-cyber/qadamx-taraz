// Generated from packages/contracts/openapi.json. Do not edit.
export interface paths {
  "/api/v1/health": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Health */
    get: operations["health_api_v1_health_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/health": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Health */
    get: operations["health_health_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/me": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Me */
    get: operations["me_api_v1_me_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Businesses */
    get: operations["businesses_api_v1_businesses_get"];
    put?: never;
    /**
     * Create Business
     * @description Create a private business and owner membership atomically. Required Idempotency-Key scopes retries to the authenticated user. No public listing is created.
     */
    post: operations["create_business_api_v1_businesses_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/business-creation-result": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Business Creation Result
     * @description Recover this user's creation by Idempotency-Key. not_observed is not proof that an in-flight request failed.
     */
    get: operations["business_creation_result_api_v1_business_creation_result_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/catalog": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Owner Catalog */
    get: operations["owner_catalog_api_v1_businesses__id__catalog_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/customers": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Get Customers
     * @description Without ids: existing search and cursor pagination. With repeated query ids (ids=UUID&ids=UUID): 1-100 values before deduplication, first-occurrence order, only customers in the accessible business. Missing/foreign IDs are omitted equally. Explicit q, cursor or limit with ids returns 422. The complete result uses the same Page and server-calculated balances, with next_cursor=null; no default limit truncation.
     */
    get: operations["get_customers_api_v1_businesses__id__customers_get"];
    put?: never;
    /**
     * Create Customer
     * @description Optional Idempotency-Key scopes a durable creation to this user and business. Replay returns the original 201 snapshot; changed validated body returns 409. Without the key, each request creates a new customer (legacy behavior).
     */
    post: operations["create_customer_api_v1_businesses__id__customers_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/customers/{customer_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * Update Customer
     * @description Update full editable customer fields with expected snapshot concurrency. Already-saved desired state returns success; otherwise a stale expected snapshot returns 409 CUSTOMER_EDIT_CONFLICT. Customer identity and ledger references never change.
     */
    patch: operations["update_customer_api_v1_businesses__id__customers__customer_id__patch"];
    trace?: never;
  };
  "/api/v1/businesses/{id}/customer-creation-result": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Get Customer Creation Result
     * @description Recover this user's committed customer creation using Idempotency-Key. not_observed does not rule out an in-flight or delayed request. No automatic expiry.
     */
    get: operations["get_customer_creation_result_api_v1_businesses__id__customer_creation_result_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/operations": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Get Operations */
    get: operations["get_operations_api_v1_businesses__id__operations_get"];
    put?: never;
    /** Create Operation */
    post: operations["create_operation_api_v1_businesses__id__operations_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/operations/{operation_id}/reverse": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Reverse Operation */
    post: operations["reverse_operation_api_v1_businesses__id__operations__operation_id__reverse_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/summary": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Get Summary */
    get: operations["get_summary_api_v1_businesses__id__summary_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/analytics": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Get Analytics */
    get: operations["get_analytics_api_v1_businesses__id__analytics_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/research/forecast": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Get Forecast */
    get: operations["get_forecast_api_v1_businesses__id__research_forecast_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/research/debt-risk": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Get Debt Risk */
    get: operations["get_debt_risk_api_v1_businesses__id__research_debt_risk_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/research/feedback": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Get Feedback */
    get: operations["get_feedback_api_v1_businesses__id__research_feedback_get"];
    put?: never;
    /** Post Feedback */
    post: operations["post_feedback_api_v1_businesses__id__research_feedback_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/drafts": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Create Draft
     * @description RU/KK text or audio → draft. No monetary write. Confirm via POST operations. Exactly one source; 30-minute expiry, author and business scoped, single use. AI failure leaves manual input available. Audio is decoded to WAV in memory.
     */
    post: operations["create_draft_api_v1_businesses__id__drafts_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/assistant": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Ask Assistant
     * @description Seller question → short answer from server-calculated facts of this business. The model only words the answer; every amount, count and customer is checked against facts, otherwise source=fallback with a server template. No ledger writes, nothing is sent: reminder_draft is text to copy. ai=false returns source=facts: the server summary of the same facts without a model call or daily limit, for automatic page loads. Disabled deployments return 404 ASSISTANT_DISABLED; a per-user daily limit returns 429 ASSISTANT_LIMIT.
     */
    post: operations["ask_assistant_api_v1_businesses__id__assistant_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/chat": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Ask Chat
     * @description One chat for any question: this business's data (server facts only), site help, Qadam documents, the attached text files and general knowledge. The model picks the mode; the server labels sources and replaces any shop number that is not one of the facts with its own summary (ai=false, notice=numbers_replaced). No ledger writes, nothing is stored: the browser sends earlier turns in history. When Gemini is down the answer is the server summary, a help passage or mode=unavailable (still 200). Limits: 429 CHAT_RATE (per minute) and 429 CHAT_LIMIT (per day). Disabled: 404 ASSISTANT_DISABLED.
     */
    post: operations["ask_chat_api_v1_businesses__id__chat_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/storefront": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Get Storefront
     * @description Whether this business is listed on the public site, and where.
     */
    get: operations["get_storefront_api_v1_businesses__id__storefront_get"];
    /**
     * Put Storefront
     * @description Choose the venue and publish or hide the shop. Publishing gives the shop a readable public slug once; hiding keeps the slug, venue and catalog. Idempotent.
     */
    put: operations["put_storefront_api_v1_businesses__id__storefront_put"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/catalog/{item_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * Put Catalog Item
     * @description Create or replace one catalog item; repeating the same request is harmless.
     */
    put: operations["put_catalog_item_api_v1_businesses__id__catalog__item_id__put"];
    post?: never;
    /**
     * Delete Catalog Item
     * @description Remove one catalog item. Deleting an item that is already gone is a no-op.
     */
    delete: operations["delete_catalog_item_api_v1_businesses__id__catalog__item_id__delete"];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/status": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Status
     * @description Which model really runs here. Never reports keys; the remaining count is per user.
     */
    get: operations["status_api_v1_businesses__id__lab_status_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/coursework/{horizon}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Coursework Forecast */
    get: operations["coursework_forecast_api_v1_businesses__id__lab_coursework__horizon__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/deep-learning/shop-pattern": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Shop Pattern */
    get: operations["shop_pattern_api_v1_businesses__id__lab_deep_learning_shop_pattern_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/deep-learning/week": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Forecast Week */
    get: operations["forecast_week_api_v1_businesses__id__lab_deep_learning_week_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/deep-learning/range": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Forecast Range
     * @description 7-day forecast with a range from held-out errors; needs only 28 days of history.
     */
    get: operations["forecast_range_api_v1_businesses__id__lab_deep_learning_range_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/deep-learning/plan": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Plan */
    post: operations["plan_api_v1_businesses__id__lab_deep_learning_plan_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/deep-learning/compare/{horizon}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Compare */
    get: operations["compare_api_v1_businesses__id__lab_deep_learning_compare__horizon__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/deep-learning/scenario": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Simulate */
    get: operations["simulate_api_v1_businesses__id__lab_deep_learning_scenario_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/deep-learning/anomalies": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Anomalies */
    get: operations["anomalies_api_v1_businesses__id__lab_deep_learning_anomalies_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/deep-learning/memory/{model}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Memory */
    get: operations["memory_api_v1_businesses__id__lab_deep_learning_memory__model__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/coursework": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Coursework Answer */
    post: operations["coursework_answer_api_v1_businesses__id__lab_coursework_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/transcribe": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Transcribe */
    post: operations["transcribe_api_v1_businesses__id__lab_transcribe_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/photo-text": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Photo Text
     * @description Photo of a receipt or notebook page -> editable text for the sale form. No ledger write.
     */
    post: operations["photo_text_api_v1_businesses__id__lab_photo_text_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/lab/advice": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Business Advice */
    post: operations["business_advice_api_v1_businesses__id__lab_advice_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/today": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Today List
     * @description Up to three actions for today, chosen by fixed rules from this business's server facts (old debt, who to remind, day summary). No AI, no limits, no writes.
     */
    get: operations["today_list_api_v1_businesses__id__today_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/today/polish": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Today Polish
     * @description The same list, with the reasons reworded by Gemini only when every number and customer name is unchanged; otherwise (or without Gemini) the rule text with ai=false.
     */
    post: operations["today_polish_api_v1_businesses__id__today_polish_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/venues": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Venues */
    get: operations["venues_api_v1_venues_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{slug}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Shop */
    get: operations["shop_api_v1_businesses__slug__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/inquiries": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Inquiries */
    get: operations["inquiries_api_v1_businesses__id__inquiries_get"];
    put?: never;
    /** Create Inquiry */
    post: operations["create_inquiry_api_v1_businesses__id__inquiries_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/businesses/{id}/inquiries/{inquiry_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Update Inquiry */
    patch: operations["update_inquiry_api_v1_businesses__id__inquiries__inquiry_id__patch"];
    trace?: never;
  };
  "/api/v1/livestock/markets": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Markets */
    get: operations["markets_api_v1_livestock_markets_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/livestock/markets/{id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Market Detail */
    get: operations["market_detail_api_v1_livestock_markets__id__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/livestock/listings": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Feed */
    get: operations["feed_api_v1_livestock_listings_get"];
    put?: never;
    /** Publish */
    post: operations["publish_api_v1_livestock_listings_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/livestock/me/listings": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Mine */
    get: operations["mine_api_v1_livestock_me_listings_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/livestock/listings/{id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Detail */
    get: operations["detail_api_v1_livestock_listings__id__get"];
    /** Edit */
    put: operations["edit_api_v1_livestock_listings__id__put"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/livestock/listings/{id}/actions": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Action */
    post: operations["action_api_v1_livestock_listings__id__actions_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/livestock/prices": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Prices */
    get: operations["prices_api_v1_livestock_prices_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/livestock/photos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Upload */
    post: operations["upload_api_v1_livestock_photos_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/livestock/listings/{id}/photos/{photo_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Public Photo */
    get: operations["public_photo_api_v1_livestock_listings__id__photos__photo_id__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/livestock/me/photos/{photo_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Private Photo */
    get: operations["private_photo_api_v1_livestock_me_photos__photo_id__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    /** AdviceQuestion */
    AdviceQuestion: {
      /** Question */
      question: string;
      /**
       * Locale
       * @enum {string}
       */
      locale: "ru" | "kk";
    };
    /** AnalyticsCards */
    AnalyticsCards: {
      /** Sales Minor */
      sales_minor: number;
      /** Receipts Minor */
      receipts_minor: number;
      /** Sales Count */
      sales_count: number;
      /** Average Ticket Minor */
      average_ticket_minor: number | null;
      /** Outstanding Minor */
      outstanding_minor: number;
      /** Debtors Count */
      debtors_count: number;
    };
    /**
     * AnalyticsCollection
     * @description Sales made in the period: paid at sale + paid later + still owed = sales.
     */
    AnalyticsCollection: {
      /** Sales Minor */
      sales_minor: number;
      /** Paid At Sale Minor */
      paid_at_sale_minor: number;
      /** Paid Later Minor */
      paid_later_minor: number;
      /** Outstanding Minor */
      outstanding_minor: number;
    };
    /** AnalyticsDay */
    AnalyticsDay: {
      /**
       * Date
       * Format: date
       */
      date: string;
      /** Sales Minor */
      sales_minor: number;
      /** Receipts Minor */
      receipts_minor: number;
      /** Sales Count */
      sales_count: number;
      /** Is Partial */
      is_partial: boolean;
    };
    /**
     * AnalyticsDebtBucket
     * @description All open debts as of as_of, by age of the sale in Asia/Almaty days.
     */
    AnalyticsDebtBucket: {
      /**
       * Key
       * @enum {string}
       */
      key: "0_7" | "8_30" | "31_plus";
      /** Amount Minor */
      amount_minor: number;
      /** Sales Count */
      sales_count: number;
    };
    /** AnalyticsHour */
    AnalyticsHour: {
      /** Hour */
      hour: number;
      /** Sales Count */
      sales_count: number;
    };
    /** AnalyticsResponse */
    AnalyticsResponse: {
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /**
       * Days
       * @enum {integer}
       */
      days: 7 | 30;
      /**
       * Timezone
       * @default Asia/Almaty
       * @constant
       */
      timezone: "Asia/Almaty";
      /**
       * Currency
       * @default KZT
       * @constant
       */
      currency: "KZT";
      /**
       * As Of
       * Format: date-time
       */
      as_of: string;
      /**
       * Period From
       * Format: date
       */
      period_from: string;
      /**
       * Period To
       * Format: date
       */
      period_to: string;
      /**
       * Today Incomplete
       * @default true
       * @constant
       */
      today_incomplete: true;
      cards: components["schemas"]["AnalyticsCards"];
      /** Daily */
      daily: components["schemas"]["AnalyticsDay"][];
      /** Hourly */
      hourly: components["schemas"]["AnalyticsHour"][];
      collection?: components["schemas"]["AnalyticsCollection"] | null;
      /** Debt Aging */
      debt_aging?: components["schemas"]["AnalyticsDebtBucket"][] | null;
    };
    /** AssistantAction */
    AssistantAction: {
      /**
       * Kind
       * @enum {string}
       */
      kind:
        | "open_debts"
        | "new_sale"
        | "open_history"
        | "open_analytics"
        | "reminder_draft";
      /** Customer Id */
      customer_id?: string | null;
      /** Text */
      text?: string | null;
    };
    /**
     * AssistantFact
     * @description A server-calculated value. The model may cite it but never produces it.
     */
    AssistantFact: {
      /**
       * Key
       * @enum {string}
       */
      key:
        | "sales"
        | "sales_previous"
        | "sales_change"
        | "receipts"
        | "outstanding"
        | "debtors"
        | "sales_count"
        | "average_ticket"
        | "today_sales"
        | "today_receipts"
        | "debtor";
      /** Label */
      label: string;
      /** Value Minor */
      value_minor?: number | null;
      /** Count */
      count?: number | null;
      /** Customer Id */
      customer_id?: string | null;
    };
    /** AssistantRequest */
    AssistantRequest: {
      /** Question */
      question: string;
      /**
       * Locale
       * @default ru
       * @enum {string}
       */
      locale: "ru" | "kk";
      /**
       * Days
       * @default 7
       * @enum {integer}
       */
      days: 7 | 30;
      /**
       * Ai
       * @description false: server summary from the same facts, no model call and no daily limit
       * @default true
       */
      ai: boolean;
    };
    /** AssistantResponse */
    AssistantResponse: {
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /**
       * Days
       * @enum {integer}
       */
      days: 7 | 30;
      /**
       * Locale
       * @enum {string}
       */
      locale: "ru" | "kk";
      /**
       * Timezone
       * @default Asia/Almaty
       * @constant
       */
      timezone: "Asia/Almaty";
      /**
       * Currency
       * @default KZT
       * @constant
       */
      currency: "KZT";
      /**
       * As Of
       * Format: date-time
       */
      as_of: string;
      /** Answer */
      answer: string;
      /** Facts */
      facts: components["schemas"]["AssistantFact"][];
      /** Actions */
      actions: components["schemas"]["AssistantAction"][];
      /**
       * Source
       * @enum {string}
       */
      source: "ai" | "fallback" | "facts";
    };
    /** Body_upload_api_v1_livestock_photos_post */
    Body_upload_api_v1_livestock_photos_post: {
      /** File */
      file: string;
    };
    /** BusinessCreate */
    BusinessCreate: {
      /** Name */
      name: string;
      /**
       * Category
       * @default other
       */
      category: string;
    };
    /** BusinessCreationCompleted */
    BusinessCreationCompleted: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      status: "completed";
      business: components["schemas"]["BusinessMembership"];
    };
    /** BusinessCreationNotObserved */
    BusinessCreationNotObserved: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      status: "not_observed";
      /** Business */
      business?: null;
    };
    /** BusinessMembership */
    BusinessMembership: {
      name_i18n?: components["schemas"]["Translations"] | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Slug */
      slug: string;
      /** Name */
      name: string;
      /**
       * Role
       * @default owner
       * @constant
       */
      role: "owner";
      /**
       * Is Demo
       * @default false
       */
      is_demo: boolean;
    };
    /** CatalogItemResponse */
    CatalogItemResponse: {
      name_i18n?: components["schemas"]["Translations"] | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /** Name */
      name: string;
      /** Price Minor */
      price_minor: number | null;
      /** Available */
      available: boolean;
      /** Is Demo */
      is_demo: boolean;
    };
    /**
     * CatalogItemWrite
     * @description Create or replace one item of this business's catalog; the client chooses the id.
     */
    CatalogItemWrite: {
      /** Name */
      name: string;
      /**
       * Price Minor
       * @description Price in tiyn, KZT. null means 'ask the seller'
       */
      price_minor?: number | null;
      /**
       * Available
       * @default true
       */
      available: boolean;
    };
    /** CatalogResponse */
    CatalogResponse: {
      name_i18n?: components["schemas"]["Translations"] | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /** Name */
      name: string;
      /** Price Minor */
      price_minor: number | null;
      /** Available */
      available: boolean;
      /** Is Demo */
      is_demo: boolean;
    };
    /** ChatAction */
    ChatAction: {
      /**
       * Kind
       * @enum {string}
       */
      kind:
        | "open_debts"
        | "new_sale"
        | "open_history"
        | "open_analytics"
        | "open_customers"
        | "open_risk"
        | "open_research";
    };
    /**
     * ChatFact
     * @description A server-calculated value of this business. The model may quote it, never produce it.
     */
    ChatFact: {
      /** Id */
      id: string;
      /** Label */
      label: string;
      /** Value Minor */
      value_minor?: number | null;
      /** Count */
      count?: number | null;
      /** Percent */
      percent?: number | null;
      /**
       * Customer Id
       * @description Only for debtor_N facts: this business's customer
       */
      customer_id?: string | null;
    };
    /**
     * ChatFile
     * @description Plain text read in the browser from a .txt/.md/.csv file. Not stored on the server.
     */
    ChatFile: {
      /** Name */
      name: string;
      /** Text */
      text: string;
    };
    /** ChatRequest */
    ChatRequest: {
      /** Message */
      message: string;
      /**
       * Locale
       * @description Interface language; the answer follows the message language
       * @default ru
       * @enum {string}
       */
      locale: "ru" | "kk";
      /**
       * History
       * @description Earlier turns of this conversation, oldest first. Kept by the browser only
       */
      history?: components["schemas"]["ChatTurn"][];
      /** Files */
      files?: components["schemas"]["ChatFile"][];
    };
    /** ChatResponse */
    ChatResponse: {
      /** Answer */
      answer: string;
      /**
       * Language
       * @enum {string}
       */
      language: "ru" | "kk";
      /**
       * Mode
       * @enum {string}
       */
      mode:
        | "shop"
        | "help"
        | "docs"
        | "files"
        | "general"
        | "refusal"
        | "unknown"
        | "unavailable";
      /**
       * Ai
       * @description true when the model wrote this text; false for server text
       */
      ai: boolean;
      /** Sources */
      sources: components["schemas"]["ChatSource"][];
      /** Facts */
      facts: components["schemas"]["ChatFact"][];
      /** Actions */
      actions: components["schemas"]["ChatAction"][];
      /** Notice */
      notice?:
        | (
            | "numbers_replaced"
            | "ai_unavailable"
            | "ai_blocked"
            | "general_unverified"
          )
        | null;
      /** Model */
      model?: string | null;
      /** Remaining */
      remaining: number;
      /**
       * As Of
       * Format: date-time
       */
      as_of: string;
      /**
       * Timezone
       * @default Asia/Almaty
       * @constant
       */
      timezone: "Asia/Almaty";
      /**
       * Currency
       * @default KZT
       * @constant
       */
      currency: "KZT";
    };
    /** ChatSource */
    ChatSource: {
      /**
       * Kind
       * @enum {string}
       */
      kind: "shop" | "help" | "document" | "file" | "general";
      /** Title */
      title: string;
      /** Excerpt */
      excerpt?: string | null;
      /**
       * Link
       * @description App route such as /seller/debts; never an external URL
       */
      link?: string | null;
    };
    /** ChatTurn */
    ChatTurn: {
      /**
       * Role
       * @enum {string}
       */
      role: "user" | "assistant";
      /** Text */
      text: string;
    };
    /** CourseworkQuestion */
    CourseworkQuestion: {
      /** Question */
      question: string;
      /**
       * Locale
       * @enum {string}
       */
      locale: "ru" | "kk";
      /**
       * Coursework Only
       * @default false
       */
      coursework_only: boolean;
      /**
       * Scope
       * @default sources
       * @enum {string}
       */
      scope: "auto" | "sources" | "general" | "text";
      /**
       * Note
       * @default
       */
      note: string;
      /** Files */
      files?: components["schemas"]["ResearchText"][];
    };
    /** CustomerCandidate */
    CustomerCandidate: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Display Name */
      display_name: string;
    };
    /** CustomerCreate */
    CustomerCreate: {
      /** Display Name */
      display_name: string;
      /**
       * Note
       * @default
       */
      note: string;
      /** Contact */
      contact?: string | null;
    };
    /** CustomerCreationCompleted */
    CustomerCreationCompleted: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      status: "completed";
      customer: components["schemas"]["CustomerResponse"];
    };
    /** CustomerCreationNotObserved */
    CustomerCreationNotObserved: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      status: "not_observed";
      /** Customer */
      customer: null;
    };
    /** CustomerResponse */
    CustomerResponse: {
      /** Display Name */
      display_name: string;
      /**
       * Note
       * @default
       */
      note: string;
      /** Contact */
      contact?: string | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /** Balance Minor */
      balance_minor: number;
    };
    /** CustomerUpdate */
    CustomerUpdate: {
      expected: components["schemas"]["CustomerCreate"];
      changes: components["schemas"]["CustomerCreate"];
    };
    /** DebtRiskItem */
    DebtRiskItem: {
      /**
       * Customer Id
       * Format: uuid
       */
      customer_id: string;
      /** Display Name */
      display_name: string;
      /** Balance Minor */
      balance_minor: number;
      /** Initial Debt Minor */
      initial_debt_minor: number;
      /** Later Paid Minor */
      later_paid_minor: number;
      /** Oldest Open Sale Days */
      oldest_open_sale_days: number;
      /** Open Sales */
      open_sales: number;
      /** Score */
      score: number;
      /**
       * Category
       * @enum {string}
       */
      category: "low" | "medium" | "high";
      /** Factors */
      factors: string[];
    };
    /** DebtRiskResponse */
    DebtRiskResponse: {
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /**
       * As Of
       * Format: date-time
       */
      as_of: string;
      /**
       * Method
       * @default rules-v1
       * @constant
       */
      method: "rules-v1";
      /**
       * Supervised Status
       * @default insufficient_data
       * @constant
       */
      supervised_status: "insufficient_data";
      /**
       * Overdue Status
       * @default unknown_no_due_dates
       * @constant
       */
      overdue_status: "unknown_no_due_dates";
      /** Outcome Metrics */
      outcome_metrics?: null;
      /**
       * Currency
       * @default KZT
       * @constant
       */
      currency: "KZT";
      /** Items */
      items: components["schemas"]["DebtRiskItem"][];
      /** Next Cursor */
      next_cursor: string | null;
    };
    /** DraftResponse */
    DraftResponse: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Transcript */
      transcript: string;
      /**
       * Kind
       * @enum {string}
       */
      kind: "sale" | "repayment" | "unknown";
      /** Customer Query */
      customer_query: string | null;
      /** Customer Candidates */
      customer_candidates: components["schemas"]["CustomerCandidate"][];
      /** Sale Candidates */
      sale_candidates: components["schemas"]["OpenSale"][];
      /** Description */
      description: string | null;
      /** Total Minor */
      total_minor: number | null;
      /** Received Minor */
      received_minor: number | null;
      /** Amount Minor */
      amount_minor: number | null;
      /** Missing Fields */
      missing_fields: string[];
      /** Questions */
      questions: string[];
      /**
       * Expires At
       * Format: date-time
       */
      expires_at: string;
    };
    /** ErrorDetail */
    ErrorDetail: {
      /** Code */
      code: string;
      /** Message */
      message: string;
      /** Fields */
      fields?: {
        [key: string]: string[];
      };
    };
    /** ErrorResponse */
    ErrorResponse: {
      error: components["schemas"]["ErrorDetail"];
      /**
       * Request Id
       * Format: uuid
       */
      request_id: string;
    };
    /** FeedbackCreate */
    FeedbackCreate: {
      /**
       * Client Request Id
       * Format: uuid
       */
      client_request_id: string;
      /**
       * Language
       * @enum {string}
       */
      language: "ru" | "kk";
      /** Consent */
      consent: boolean;
      /**
       * Consent Version
       * @default v1
       * @constant
       */
      consent_version: "v1";
      /** Features Used */
      features_used: (
        | "sales"
        | "debts"
        | "voice"
        | "analytics"
        | "forecast"
        | "risk"
        | "catalog"
        | "inquiries"
      )[];
      /** Sales Debt Clarity */
      sales_debt_clarity: number | null;
      /** Forecast Usefulness */
      forecast_usefulness: number | null;
      /** Risk Clarity */
      risk_clarity: number | null;
      /**
       * Unresolved Problem
       * @default
       */
      unresolved_problem: string;
      /** Improve First */
      improve_first: string;
      /**
       * Suggestion
       * @default
       */
      suggestion: string;
      /**
       * Follow Up
       * @default false
       */
      follow_up: boolean;
    };
    /** FeedbackPage */
    FeedbackPage: {
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /** Items */
      items: components["schemas"]["FeedbackRecord"][];
      /** Next Cursor */
      next_cursor: string | null;
    };
    /** FeedbackReceipt */
    FeedbackReceipt: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Client Request Id
       * Format: uuid
       */
      client_request_id: string;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
    };
    /** FeedbackRecord */
    FeedbackRecord: {
      /**
       * Client Request Id
       * Format: uuid
       */
      client_request_id: string;
      /**
       * Language
       * @enum {string}
       */
      language: "ru" | "kk";
      /** Consent */
      consent: boolean;
      /**
       * Consent Version
       * @default v1
       * @constant
       */
      consent_version: "v1";
      /** Features Used */
      features_used: (
        | "sales"
        | "debts"
        | "voice"
        | "analytics"
        | "forecast"
        | "risk"
        | "catalog"
        | "inquiries"
      )[];
      /** Sales Debt Clarity */
      sales_debt_clarity: number | null;
      /** Forecast Usefulness */
      forecast_usefulness: number | null;
      /** Risk Clarity */
      risk_clarity: number | null;
      /**
       * Unresolved Problem
       * @default
       */
      unresolved_problem: string;
      /** Improve First */
      improve_first: string;
      /**
       * Suggestion
       * @default
       */
      suggestion: string;
      /**
       * Follow Up
       * @default false
       */
      follow_up: boolean;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
    };
    /** ForecastDay */
    ForecastDay: {
      /**
       * Date
       * Format: date
       */
      date: string;
      /** Baseline Minor */
      baseline_minor: number;
      /** Ml Minor */
      ml_minor: number;
      /** Selected Minor */
      selected_minor: number;
    };
    /** ForecastEvaluation */
    ForecastEvaluation: {
      /**
       * Train From
       * Format: date
       */
      train_from: string;
      /**
       * Train To
       * Format: date
       */
      train_to: string;
      /**
       * Validation From
       * Format: date
       */
      validation_from: string;
      /**
       * Validation To
       * Format: date
       */
      validation_to: string;
      /**
       * Test From
       * Format: date
       */
      test_from: string;
      /**
       * Test To
       * Format: date
       */
      test_to: string;
      /**
       * Baseline Method
       * @enum {string}
       */
      baseline_method: "rolling_mean_7" | "seasonal_naive_7";
      /** Ridge Alpha */
      ridge_alpha: number;
      validation_baseline: components["schemas"]["ForecastMetrics"];
      validation_ml: components["schemas"]["ForecastMetrics"];
      baseline: components["schemas"]["ForecastMetrics"];
      ml: components["schemas"]["ForecastMetrics"];
      /**
       * Test Winner
       * @enum {string}
       */
      test_winner: "ml" | "baseline" | "tie";
      /** Test Observations */
      test_observations: number;
    };
    /** ForecastMetrics */
    ForecastMetrics: {
      /** Mae Minor */
      mae_minor: number;
      /** Rmse Minor */
      rmse_minor: number;
    };
    /** ForecastResponse */
    ForecastResponse: {
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /**
       * As Of
       * Format: date-time
       */
      as_of: string;
      /**
       * Status
       * @enum {string}
       */
      status: "insufficient_data" | "experimental";
      /**
       * Model Version
       * @constant
       */
      model_version: "ridge-lags-v1";
      /**
       * Horizon
       * @enum {integer}
       */
      horizon: 7 | 30;
      /**
       * Currency
       * @constant
       */
      currency: "KZT";
      /**
       * Timezone
       * @constant
       */
      timezone: "Asia/Almaty";
      /**
       * Provenance
       * @enum {string}
       */
      provenance:
        | "business_ledger"
        | "demo_business_ledger"
        | "synthetic_example";
      /** Dataset Sha256 */
      dataset_sha256: string;
      /** Observed Days */
      observed_days: number;
      /** Required Days */
      required_days: number;
      /** History */
      history: components["schemas"]["ResearchDay"][];
      /** Forecast */
      forecast: components["schemas"]["ForecastDay"][];
      evaluation: components["schemas"]["ForecastEvaluation"] | null;
      /** Selected Method */
      selected_method:
        | ("ridge-lags-v1" | "rolling_mean_7" | "seasonal_naive_7")
        | null;
      /** Warnings */
      warnings: string[];
    };
    /** HealthResponse */
    HealthResponse: {
      /**
       * Status
       * @default ok
       * @constant
       */
      status: "ok";
      /**
       * Service
       * @default qadam-api
       * @constant
       */
      service: "qadam-api";
      /**
       * Stage
       * @default mvp
       * @constant
       */
      stage: "mvp";
    };
    /** InquiryCreate */
    InquiryCreate: {
      /**
       * Client Request Id
       * Format: uuid
       */
      client_request_id: string;
      /** Visitor Name */
      visitor_name: string;
      /** Contact */
      contact: string;
      /** Message */
      message: string;
    };
    /** InquiryReceipt */
    InquiryReceipt: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
    };
    /** InquiryResponse */
    InquiryResponse: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /** Visitor Name */
      visitor_name: string;
      /** Contact */
      contact: string;
      /** Message */
      message: string;
      /**
       * Status
       * @enum {string}
       */
      status: "new" | "in_progress" | "closed";
    };
    /** InquiryUpdate */
    InquiryUpdate: {
      /**
       * Status
       * @enum {string}
       */
      status: "new" | "in_progress" | "closed";
    };
    /** ListingAction */
    ListingAction: {
      /**
       * Action
       * @enum {string}
       */
      action: "confirm_today" | "sell" | "withdraw";
    };
    /** ListingPhoto */
    ListingPhoto: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Url */
      url: string;
    };
    /** ListingWrite */
    ListingWrite: {
      /** Market Id */
      market_id?: string | null;
      /**
       * Species
       * @enum {string}
       */
      species: "cattle" | "sheep" | "goat" | "horse" | "camel";
      /** Quantity */
      quantity: number;
      /** Price Per Head Minor */
      price_per_head_minor: number;
      /** Locality */
      locality: string;
      /** Market */
      market?: string | null;
      /** Age Months */
      age_months?: number | null;
      /** Sex */
      sex?: ("male" | "female" | "unknown") | null;
      /** Description */
      description?: string | null;
      /**
       * Photo Ids
       * @default []
       */
      photo_ids: string[];
      /** Contact */
      contact: string;
      /** Contact Consent */
      contact_consent: boolean;
    };
    /** MarketResponse */
    MarketResponse: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Key */
      key: string;
      /** Name */
      name: string;
      name_i18n?: components["schemas"]["Translations"] | null;
      /** Locality */
      locality: string;
      /**
       * Verification Status
       * @enum {string}
       */
      verification_status: "unverified" | "verified" | "retired";
      /** Verified At */
      verified_at: string | null;
      /**
       * Accepts Listings
       * @default false
       */
      accepts_listings: boolean;
    };
    /** MeResponse */
    MeResponse: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Businesses */
      businesses: components["schemas"]["BusinessMembership"][];
    };
    /** OpenSale */
    OpenSale: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Customer Id */
      customer_id: string | null;
      /** Description */
      description: string;
      /** Total Minor */
      total_minor: number;
      /** Received Minor */
      received_minor: number;
      /** Balance Minor */
      balance_minor: number;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
    };
    /** Operation */
    Operation: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /** Customer Id */
      customer_id: string | null;
      /**
       * Sale Id
       * Format: uuid
       */
      sale_id: string;
      /**
       * Kind
       * @enum {string}
       */
      kind: "sale" | "repayment" | "reversal";
      /** Sales Delta Minor */
      sales_delta_minor: number;
      /** Receipts Delta Minor */
      receipts_delta_minor: number;
      /** Reversal Of */
      reversal_of: string | null;
      /** Description */
      description: string;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Created By
       * Format: uuid
       */
      created_by: string;
    };
    /** OperationResponse */
    OperationResponse: {
      operation: components["schemas"]["Operation"];
      /** Sale Balance Minor */
      sale_balance_minor: number;
      /** Customer Balance Minor */
      customer_balance_minor: number | null;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
    };
    /** OwnerCatalogResponse */
    OwnerCatalogResponse: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Catalog */
      catalog: components["schemas"]["CatalogResponse"][];
    };
    /** OwnerListing */
    OwnerListing: {
      /** Market Id */
      market_id?: string | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Species
       * @enum {string}
       */
      species: "cattle" | "sheep" | "goat" | "horse" | "camel";
      /** Quantity */
      quantity: number;
      /** Price Per Head Minor */
      price_per_head_minor: number;
      /** Locality */
      locality: string;
      /** Market */
      market?: string | null;
      /** Age Months */
      age_months: number | null;
      /** Sex */
      sex: ("male" | "female" | "unknown") | null;
      /** Description */
      description: string | null;
      /** Contact */
      contact: string;
      /**
       * Currency
       * @default KZT
       * @constant
       */
      currency: "KZT";
      /** Photos */
      photos: components["schemas"]["ListingPhoto"][];
      /**
       * Confirmed On
       * Format: date
       */
      confirmed_on: string;
      /** Is Demo */
      is_demo: boolean;
      /**
       * Status
       * @enum {string}
       */
      status: "active" | "sold" | "withdrawn";
      /** Available Today */
      available_today: boolean;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Updated At
       * Format: date-time
       */
      updated_at: string;
    };
    /** Page[CustomerResponse] */
    Page_CustomerResponse_: {
      /** Items */
      items: components["schemas"]["CustomerResponse"][];
      /** Next Cursor */
      next_cursor?: string | null;
    };
    /** Page[InquiryResponse] */
    Page_InquiryResponse_: {
      /** Items */
      items: components["schemas"]["InquiryResponse"][];
      /** Next Cursor */
      next_cursor?: string | null;
    };
    /** Page[MarketResponse] */
    Page_MarketResponse_: {
      /** Items */
      items: components["schemas"]["MarketResponse"][];
      /** Next Cursor */
      next_cursor?: string | null;
    };
    /** Page[OpenSale] */
    Page_OpenSale_: {
      /** Items */
      items: components["schemas"]["OpenSale"][];
      /** Next Cursor */
      next_cursor?: string | null;
    };
    /** Page[Operation] */
    Page_Operation_: {
      /** Items */
      items: components["schemas"]["Operation"][];
      /** Next Cursor */
      next_cursor?: string | null;
    };
    /** Page[OwnerListing] */
    Page_OwnerListing_: {
      /** Items */
      items: components["schemas"]["OwnerListing"][];
      /** Next Cursor */
      next_cursor?: string | null;
    };
    /** Page[PublicBusiness] */
    Page_PublicBusiness_: {
      /** Items */
      items: components["schemas"]["PublicBusiness"][];
      /** Next Cursor */
      next_cursor?: string | null;
    };
    /** Page[PublicListing] */
    Page_PublicListing_: {
      /** Items */
      items: components["schemas"]["PublicListing"][];
      /** Next Cursor */
      next_cursor?: string | null;
    };
    /** Page[VenueResponse] */
    Page_VenueResponse_: {
      /** Items */
      items: components["schemas"]["VenueResponse"][];
      /** Next Cursor */
      next_cursor?: string | null;
    };
    /** PhotoReceipt */
    PhotoReceipt: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
    };
    /** PriceStats */
    PriceStats: {
      /** Market Id */
      market_id?: string | null;
      /**
       * Species
       * @enum {string}
       */
      species: "cattle" | "sheep" | "goat" | "horse" | "camel";
      /** Locality */
      locality: string;
      /** Market */
      market?: string | null;
      /**
       * Period From
       * Format: date
       */
      period_from: string;
      /**
       * Period To
       * Format: date
       */
      period_to: string;
      /**
       * Timezone
       * @default Asia/Almaty
       * @constant
       */
      timezone: "Asia/Almaty";
      /**
       * Currency
       * @default KZT
       * @constant
       */
      currency: "KZT";
      /**
       * Unit
       * @default head
       * @constant
       */
      unit: "head";
      /** Sample Count */
      sample_count: number;
      /** Min Price Per Head Minor */
      min_price_per_head_minor?: number | null;
      /** Median Price Per Head Minor */
      median_price_per_head_minor: number | null;
      /**
       * Status
       * @enum {string}
       */
      status: "available" | "insufficient_data";
      /**
       * Source
       * @default asking_prices
       * @constant
       */
      source: "asking_prices";
    };
    /** PublicBusiness */
    PublicBusiness: {
      name_i18n?: components["schemas"]["Translations"] | null;
      description_i18n?: components["schemas"]["Translations"] | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Venue Id
       * Format: uuid
       */
      venue_id: string;
      /** Slug */
      slug: string;
      /** Name */
      name: string;
      /** Category */
      category: string;
      /** Description */
      description: string;
      /** Is Demo */
      is_demo: boolean;
    };
    /** PublicListing */
    PublicListing: {
      /** Market Id */
      market_id?: string | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Species
       * @enum {string}
       */
      species: "cattle" | "sheep" | "goat" | "horse" | "camel";
      /** Quantity */
      quantity: number;
      /** Price Per Head Minor */
      price_per_head_minor: number;
      /** Locality */
      locality: string;
      /** Market */
      market?: string | null;
      /** Age Months */
      age_months: number | null;
      /** Sex */
      sex: ("male" | "female" | "unknown") | null;
      /** Description */
      description: string | null;
      /** Contact */
      contact: string;
      /**
       * Currency
       * @default KZT
       * @constant
       */
      currency: "KZT";
      /** Photos */
      photos: components["schemas"]["ListingPhoto"][];
      /**
       * Confirmed On
       * Format: date
       */
      confirmed_on: string;
      /** Is Demo */
      is_demo: boolean;
    };
    /** RepaymentCreate */
    RepaymentCreate: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: "repayment";
      /** Draft Id */
      draft_id?: string | null;
      /**
       * Sale Id
       * Format: uuid
       */
      sale_id: string;
      /** Amount Minor */
      amount_minor: number;
      /** Description */
      description: string;
    };
    /** ResearchDay */
    ResearchDay: {
      /**
       * Date
       * Format: date
       */
      date: string;
      /** Sales Minor */
      sales_minor: number;
    };
    /** ResearchText */
    ResearchText: {
      /** Name */
      name: string;
      /** Text */
      text: string;
    };
    /** ReverseCreate */
    ReverseCreate: {
      /** Description */
      description: string;
    };
    /** SaleCreate */
    SaleCreate: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      kind: "sale";
      /** Draft Id */
      draft_id?: string | null;
      /** Customer Id */
      customer_id?: string | null;
      /** Description */
      description: string;
      /** Total Minor */
      total_minor: number;
      /** Received Minor */
      received_minor: number;
    };
    /** ShopResponse */
    ShopResponse: {
      name_i18n?: components["schemas"]["Translations"] | null;
      description_i18n?: components["schemas"]["Translations"] | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Venue Id
       * Format: uuid
       */
      venue_id: string;
      /** Slug */
      slug: string;
      /** Name */
      name: string;
      /** Category */
      category: string;
      /** Description */
      description: string;
      /** Is Demo */
      is_demo: boolean;
      /** Catalog */
      catalog: components["schemas"]["CatalogResponse"][];
    };
    /** StorefrontResponse */
    StorefrontResponse: {
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /** Published */
      published: boolean;
      /** Venue Id */
      venue_id: string | null;
      /**
       * Slug
       * @description Public slug once the shop was published; private-… before
       */
      slug: string;
      /**
       * Public Path
       * @description /shops/{slug} while published, otherwise null
       */
      public_path?: string | null;
      /** Description */
      description: string;
    };
    /**
     * StorefrontUpdate
     * @description The owner chooses a venue and whether the shop is listed on the public site.
     */
    StorefrontUpdate: {
      /**
       * Venue Id
       * Format: uuid
       */
      venue_id: string;
      /** Published */
      published: boolean;
      /**
       * Description
       * @default
       */
      description: string;
    };
    /** SummaryResponse */
    SummaryResponse: {
      /**
       * Date
       * Format: date
       */
      date: string;
      /**
       * Timezone
       * @default Asia/Almaty
       * @constant
       */
      timezone: "Asia/Almaty";
      /**
       * Currency
       * @default KZT
       * @constant
       */
      currency: "KZT";
      /** Sales Minor */
      sales_minor: number;
      /** Receipts Minor */
      receipts_minor: number;
      /** Outstanding Minor */
      outstanding_minor: number;
      /** New Inquiries Count */
      new_inquiries_count: number;
    };
    /** TodayItem */
    TodayItem: {
      /** Id */
      id: string;
      /**
       * Kind
       * @enum {string}
       */
      kind: "old_debt" | "remind" | "day_summary";
      /** Customer Id */
      customer_id?: string | null;
      /** Title */
      title: string;
      /** Reason */
      reason: string;
      /**
       * Button
       * @enum {string}
       */
      button: "open_debt" | "copy_reminder" | "open_summary";
      /** Button Label */
      button_label: string;
      /** Link */
      link: string;
      /** Amount Minor */
      amount_minor?: number | null;
      /** Days */
      days?: number | null;
      /** Text */
      text?: string | null;
    };
    /** TodayPolish */
    TodayPolish: {
      /**
       * Locale
       * @enum {string}
       */
      locale: "ru" | "kk";
    };
    /** TodayResponse */
    TodayResponse: {
      /**
       * Business Id
       * Format: uuid
       */
      business_id: string;
      /**
       * Locale
       * @enum {string}
       */
      locale: "ru" | "kk";
      /**
       * As Of
       * Format: date-time
       */
      as_of: string;
      /** Items */
      items: components["schemas"]["TodayItem"][];
      /**
       * Ai
       * @default false
       */
      ai: boolean;
      /** Model */
      model?: string | null;
    };
    /** Translations */
    Translations: {
      /** Ru */
      ru?: string | null;
      /** Kk */
      kk?: string | null;
    };
    /** VenueResponse */
    VenueResponse: {
      name_i18n?: components["schemas"]["Translations"] | null;
      address_label_i18n?: components["schemas"]["Translations"] | null;
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Slug */
      slug: string;
      /** Name */
      name: string;
      /** Address Label */
      address_label: string;
      /** Geometry Status */
      geometry_status: string;
      /** Is Demo */
      is_demo: boolean;
    };
  };
  responses: never;
  parameters: never;
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  health_api_v1_health_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["HealthResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  health_health_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["HealthResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  me_api_v1_me_get: {
    parameters: {
      query?: {
        lang?: ("ru" | "kk") | null;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["MeResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  businesses_api_v1_businesses_get: {
    parameters: {
      query?: {
        venue_id?: string | null;
        lang?: ("ru" | "kk") | null;
        category?: string;
        q?: string;
        limit?: number;
        cursor?: string | null;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Page_PublicBusiness_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  create_business_api_v1_businesses_post: {
    parameters: {
      query?: never;
      header: {
        "Idempotency-Key": string;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["BusinessCreate"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["BusinessMembership"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  business_creation_result_api_v1_business_creation_result_get: {
    parameters: {
      query?: never;
      header: {
        "Idempotency-Key": string;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json":
            | components["schemas"]["BusinessCreationCompleted"]
            | components["schemas"]["BusinessCreationNotObserved"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  owner_catalog_api_v1_businesses__id__catalog_get: {
    parameters: {
      query?: {
        lang?: ("ru" | "kk") | null;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["OwnerCatalogResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  get_customers_api_v1_businesses__id__customers_get: {
    parameters: {
      query?: {
        q?: string;
        limit?: number;
        cursor?: string | null;
        /** @description Repeat ids once per UUID (form/explode). Empty values or >100 entries return 422; duplicates count toward the limit and are returned once. Do not combine with q, cursor or limit, even their default/empty values. */
        ids?: string[] | null;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Page_CustomerResponse_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  create_customer_api_v1_businesses__id__customers_post: {
    parameters: {
      query?: never;
      header?: {
        "Idempotency-Key"?: string | null;
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CustomerCreate"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CustomerResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  update_customer_api_v1_businesses__id__customers__customer_id__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
        customer_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CustomerUpdate"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CustomerResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  get_customer_creation_result_api_v1_businesses__id__customer_creation_result_get: {
    parameters: {
      query?: never;
      header: {
        "Idempotency-Key": string;
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json":
            | components["schemas"]["CustomerCreationCompleted"]
            | components["schemas"]["CustomerCreationNotObserved"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  get_operations_api_v1_businesses__id__operations_get: {
    parameters: {
      query?: {
        date?: string | null;
        customer_id?: string | null;
        outstanding_only?: boolean;
        limit?: number;
        cursor?: string | null;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json":
            | components["schemas"]["Page_Operation_"]
            | components["schemas"]["Page_OpenSale_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  create_operation_api_v1_businesses__id__operations_post: {
    parameters: {
      query?: never;
      header: {
        "Idempotency-Key": string;
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json":
          | components["schemas"]["SaleCreate"]
          | components["schemas"]["RepaymentCreate"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["OperationResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  reverse_operation_api_v1_businesses__id__operations__operation_id__reverse_post: {
    parameters: {
      query?: never;
      header: {
        "Idempotency-Key": string;
      };
      path: {
        id: string;
        operation_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ReverseCreate"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["OperationResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  get_summary_api_v1_businesses__id__summary_get: {
    parameters: {
      query?: {
        date?: string | null;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SummaryResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  get_analytics_api_v1_businesses__id__analytics_get: {
    parameters: {
      query?: {
        days?: 7 | 30;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AnalyticsResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  get_forecast_api_v1_businesses__id__research_forecast_get: {
    parameters: {
      query?: {
        horizon?: 7 | 30;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ForecastResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  get_debt_risk_api_v1_businesses__id__research_debt_risk_get: {
    parameters: {
      query?: {
        limit?: number;
        cursor?: string | null;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DebtRiskResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  get_feedback_api_v1_businesses__id__research_feedback_get: {
    parameters: {
      query?: {
        limit?: number;
        cursor?: string | null;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["FeedbackPage"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  post_feedback_api_v1_businesses__id__research_feedback_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["FeedbackCreate"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["FeedbackReceipt"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  create_draft_api_v1_businesses__id__drafts_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "multipart/form-data": {
          text?: string;
          /**
           * Format: binary
           * @description <=8 MiB, <=30s
           */
          audio?: string;
          /**
           * @default auto
           * @enum {string}
           */
          locale?: "ru" | "kk" | "auto";
        } & (unknown | unknown);
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DraftResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Request Entity Too Large */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unsupported Media Type */
      415: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Gateway Timeout */
      504: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  ask_assistant_api_v1_businesses__id__assistant_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["AssistantRequest"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AssistantResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Too Many Requests */
      429: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  ask_chat_api_v1_businesses__id__chat_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ChatRequest"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ChatResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Too Many Requests */
      429: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  get_storefront_api_v1_businesses__id__storefront_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["StorefrontResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  put_storefront_api_v1_businesses__id__storefront_put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["StorefrontUpdate"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["StorefrontResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  put_catalog_item_api_v1_businesses__id__catalog__item_id__put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
        item_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CatalogItemWrite"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CatalogItemResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  delete_catalog_item_api_v1_businesses__id__catalog__item_id__delete: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
        item_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  status_api_v1_businesses__id__lab_status_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  coursework_forecast_api_v1_businesses__id__lab_coursework__horizon__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
        horizon: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  shop_pattern_api_v1_businesses__id__lab_deep_learning_shop_pattern_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  forecast_week_api_v1_businesses__id__lab_deep_learning_week_get: {
    parameters: {
      query?: {
        source?: "shop" | "uci";
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  forecast_range_api_v1_businesses__id__lab_deep_learning_range_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  plan_api_v1_businesses__id__lab_deep_learning_plan_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["AdviceQuestion"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  compare_api_v1_businesses__id__lab_deep_learning_compare__horizon__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
        horizon: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  simulate_api_v1_businesses__id__lab_deep_learning_scenario_get: {
    parameters: {
      query: {
        model: "MLP" | "GRU" | "LSTM";
        horizon: number;
        span: number;
        percent: number;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  anomalies_api_v1_businesses__id__lab_deep_learning_anomalies_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  memory_api_v1_businesses__id__lab_deep_learning_memory__model__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
        model: "MLP" | "GRU" | "LSTM";
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  coursework_answer_api_v1_businesses__id__lab_coursework_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CourseworkQuestion"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  transcribe_api_v1_businesses__id__lab_transcribe_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  photo_text_api_v1_businesses__id__lab_photo_text_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  business_advice_api_v1_businesses__id__lab_advice_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["AdviceQuestion"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  today_list_api_v1_businesses__id__today_get: {
    parameters: {
      query?: {
        locale?: "ru" | "kk";
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TodayResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  today_polish_api_v1_businesses__id__today_polish_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["TodayPolish"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TodayResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  venues_api_v1_venues_get: {
    parameters: {
      query?: {
        limit?: number;
        cursor?: string | null;
        lang?: ("ru" | "kk") | null;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Page_VenueResponse_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  shop_api_v1_businesses__slug__get: {
    parameters: {
      query?: {
        lang?: ("ru" | "kk") | null;
      };
      header?: never;
      path: {
        slug: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ShopResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  inquiries_api_v1_businesses__id__inquiries_get: {
    parameters: {
      query?: {
        limit?: number;
        cursor?: string | null;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Page_InquiryResponse_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  create_inquiry_api_v1_businesses__id__inquiries_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["InquiryCreate"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["InquiryReceipt"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Too Many Requests */
      429: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  update_inquiry_api_v1_businesses__id__inquiries__inquiry_id__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
        inquiry_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["InquiryUpdate"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["InquiryResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  markets_api_v1_livestock_markets_get: {
    parameters: {
      query?: {
        status?: "unverified" | "verified" | "retired";
        lang?: ("ru" | "kk") | null;
        limit?: number;
        cursor?: string | null;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Page_MarketResponse_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  market_detail_api_v1_livestock_markets__id__get: {
    parameters: {
      query?: {
        lang?: ("ru" | "kk") | null;
      };
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["MarketResponse"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  feed_api_v1_livestock_listings_get: {
    parameters: {
      query?: {
        species?: ("cattle" | "sheep" | "goat" | "horse" | "camel") | null;
        locality?: string | null;
        market?: string | null;
        market_id?: string | null;
        limit?: number;
        cursor?: string | null;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Page_PublicListing_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  publish_api_v1_livestock_listings_post: {
    parameters: {
      query?: never;
      header: {
        "Idempotency-Key": string;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ListingWrite"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["OwnerListing"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  mine_api_v1_livestock_me_listings_get: {
    parameters: {
      query?: {
        status?: ("active" | "sold" | "withdrawn") | null;
        species?: ("cattle" | "sheep" | "goat" | "horse" | "camel") | null;
        locality?: string | null;
        market?: string | null;
        market_id?: string | null;
        limit?: number;
        cursor?: string | null;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Page_OwnerListing_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  detail_api_v1_livestock_listings__id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PublicListing"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  edit_api_v1_livestock_listings__id__put: {
    parameters: {
      query?: never;
      header: {
        "Idempotency-Key": string;
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ListingWrite"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["OwnerListing"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  action_api_v1_livestock_listings__id__actions_post: {
    parameters: {
      query?: never;
      header: {
        "Idempotency-Key": string;
      };
      path: {
        id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ListingAction"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["OwnerListing"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  prices_api_v1_livestock_prices_get: {
    parameters: {
      query: {
        species: "cattle" | "sheep" | "goat" | "horse" | "camel";
        locality: string;
        market?: string | null;
        market_id?: string | null;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PriceStats"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  upload_api_v1_livestock_photos_post: {
    parameters: {
      query?: never;
      header: {
        "Idempotency-Key": string;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "multipart/form-data": components["schemas"]["Body_upload_api_v1_livestock_photos_post"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PhotoReceipt"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Request Entity Too Large */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Too Many Requests */
      429: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  public_photo_api_v1_livestock_listings__id__photos__photo_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id: string;
        photo_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "image/jpeg": string;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
  private_photo_api_v1_livestock_me_photos__photo_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        photo_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "image/jpeg": string;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Unprocessable Entity */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ErrorResponse"];
        };
      };
    };
  };
}
