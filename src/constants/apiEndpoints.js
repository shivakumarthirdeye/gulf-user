export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/user/login",
    REGISTER: "/auth/user/register",
    REGISTRATION_RESEND_OTP: "/auth/user/register/resend-otp",
    REGISTRATION_VERIFY_OTP: "/auth/user/register/verify-otp",
    ME: "/user/me",
    REFRESH_TOKEN: "/auth/user/refresh-token",
    LOGOUT: "/auth/user/logout",
    FORGOT_PASSWORD: "/auth/user/forgot-password",
    VERIFY_PASSWORD_OTP: "/auth/user/verify-password-otp",
    RESET_PASSWORD: "/auth/user/reset-password",
    SEND_EMAIL_VERIFICATION: "/auth/user/send-email-verification",
    VERIFY_EMAIL: "/auth/user/verify-email",
    SEND_PHONE_OTP: "/auth/user/send-phone-otp",
    VERIFY_PHONE_OTP: "/auth/user/verify-phone-otp",
    CURRENT_LOCATION: "/user/me/current-location",
    UPDATE_PASSWORD: "/auth/user/update-password",
    DELETE_PREVIEW: "/user/me/delete-preview",
    DELETE_ACCOUNT: "/user/me/delete",
  },

  SUBSCRIPTION: {
    PLANS: "/subscription-plans",
  },
  CATALOG: {
    MEGA_MENU: "/catalog/menu",
  },

  ADVERTISEMENT: {
    SUBSCRIPTIONS: "/advertisement-subscriptions",
    CREATE: "/advertisements",
    DRAFT: "/advertisements/draft",
    MY_LIST: "/advertisements/my",
    MY_DETAIL: (id) => `/advertisements/my/${id}`,
    UPDATE_DRAFT: (id) => `/advertisements/my/${id}/draft`,
    SUBMIT_DRAFT: (id) => `/advertisements/my/${id}/submit`,
    RENEW: (id) => `/advertisements/my/${id}/renew`,
    END: (id) => `/advertisements/${id}/end`,
  },

  USER_SUBSCRIPTION: {
    PURCHASE: "/user-subscriptions/purchase",
    ME: "/user-subscriptions/me",
    FREE_LISTING_ELIGIBILITY: "/user-subscriptions/me/free-listing-eligibility",
    CHECK_ACTIVE: "/user-subscriptions/me/active",
    USABLE: "/user-subscriptions/me/usable",
  },

  WALLET: {
    ME: "/wallet/me",
    TRANSACTIONS: "/wallet/transactions",
    WITHDRAWALS: "/wallet/withdrawals",
  },

  DEALER: {
    DRAFT: "/dealer/draft",
    PLANS: "/dealer/plans",
    ADDON_PLANS: "/dealer/addon-plans",
    SUBMIT: "/dealer/submit",
    PAYMENT: "/dealer/payment",
    STATUS: "/dealer/status",
    CHECK_PROFILE: "/dealer/profile/check",
  },

  DEALER_VERIFICATION: {
    SUBMIT: "/dealer-verification/submit",
    STATUS: "/dealer-verification/status",
    RESEND_OTP: "/dealer-verification/resend-otp",
    VERIFY_OTP: "/dealer-verification/verify-otp",
  },

  // Public careers page: admin manages open positions from the admin panel,
  // and messages submitted here should surface in the admin panel's inbox.
   // Public careers page: admin manages open positions from the admin panel,
  // and messages submitted here should surface in the admin panel's inbox.
  CAREER: {
    OPEN_POSITIONS: "/career/positions",
    SUBMIT_MESSAGE: "/career/applications",
  },

  // Public blog pages: only articles the admin has published are returned.
  BLOG: {
    LIST: "/blogs",
    DETAIL: (slug) => `/blogs/${encodeURIComponent(slug)}`,
  },
};