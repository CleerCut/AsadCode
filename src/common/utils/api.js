"use client";

import axios from "axios";
import { enqueueSnackbar } from "notistack";
import { getAccessToken } from "./access-token.util";
import { delay } from "./generic.util";
import { buildLoginUrl, buildReturnTo } from "./return-to.util";
import { removeUser } from "./users.util";

let isRedirectingToLogin = false;

export const isAuthRedirectInProgress = () => isRedirectingToLogin;

const redirectToLoginOnce = () => {
  if (typeof window === "undefined" || isRedirectingToLogin) return;
  isRedirectingToLogin = true;
  removeUser();
  const path = window.location.pathname || "";
  if (!path.startsWith("/login")) {
    const returnTo = buildReturnTo(path, window.location.search || "");
    window.location.replace(buildLoginUrl(returnTo));
  }
};

const api = (headers = null) => {
  const accessToken = getAccessToken();

  const defaultHeaders = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  const combinedHeaders = accessToken
    ? { ...defaultHeaders, ...headers, Authorization: `Bearer ${accessToken}` }
    : { ...defaultHeaders, ...headers };

  const apiInstance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_MAIN_URL || "http://localhost:5000",
    headers: combinedHeaders,
  });

  apiInstance.interceptors.request.use((config) => {
    if (isRedirectingToLogin) {
      return Promise.reject(new axios.Cancel("Auth redirect in progress"));
    }
    return config;
  });

  apiInstance.interceptors.response.use(
    async (response) => {
      const method = response.config.method;
      const endpoint = response.config.url?.split("/").pop();

      const isSuccessResponse =
        (method === "get" && endpoint === "generate-otp") ||
        (["post", "patch", "delete", "put"].includes(method) &&
          !["get", "get-all"].includes(endpoint) &&
          !["/upload", "/upload/multiple"].includes(response.config.url) &&
          !response.config.url?.includes("/chat"));

      const skipToast =
        response.config.headers?.["x-skip-toast"] ?? response.config.headers?.["X-Skip-Toast"];

      if (isSuccessResponse && !skipToast) {
        enqueueSnackbar(response.data?.message || "Success", { variant: "success" });
        await delay(700);
      }

      return response;
    },
    (error) => {
      if (axios.isCancel(error) || error?.message === "Auth redirect in progress") {
        return Promise.reject(error);
      }

      // Network issues (status 0 / offline / CORS) — toast then reject; do not `throw`
      // (throw can surface as onunhandledrejection in Safari + Sentry).
      if (error.message === "Network Error") {
        enqueueSnackbar(error.message, { variant: "error" });
        return Promise.reject(error);
      }

      let message = error.response?.data?.message || error.message || error.toString();
      if (Array.isArray(message)) {
        message = message[0] ?? message.join(" ");
      }
      const responseURL = error.request?.responseURL || "";

      if (error.response?.status === 401) {
        const reqUrl401 = String(error.config?.url || "");
        const path401 =
          typeof window !== "undefined" ? window.location.pathname || "" : "";
        if (reqUrl401.includes("/auth/impersonate/exit")) {
          return Promise.reject(error);
        }
        if (path401.startsWith("/onboarding") && reqUrl401.includes("/upload")) {
          enqueueSnackbar(message, { variant: "error" });
          return Promise.reject(error);
        }
        redirectToLoginOnce();
        return Promise.reject(error);
      }

      const path403 =
        typeof window !== "undefined" ? window.location.pathname || "" : "";
      const reqUrl403 = String(error.config?.url || "");
      const onboarding403Context =
        error.response?.status === 403 &&
        (path403.startsWith("/onboarding") ||
          reqUrl403.includes("/auth/onboarding") ||
          reqUrl403.includes("/phyllo/") ||
          reqUrl403.includes("social-account"));
      if (error.response?.status === 403 && typeof window !== "undefined" && onboarding403Context) {
        if (!path403.startsWith("/onboarding")) {
          window.location.href = "/onboarding";
        }
      }

      const skipToast =
        error.config?.headers?.["x-skip-toast"] ?? error.config?.headers?.["X-Skip-Toast"];

      const isPaymentMethodError =
        responseURL?.includes("/payment-methods/attach") ||
        responseURL?.includes("/payment-methods/setup-intent");

      if (!skipToast && !isPaymentMethodError && !onboarding403Context) {
        if (message !== "Record Not Found") {
          enqueueSnackbar(message, { variant: "error" });
        }
      }

      return Promise.reject(error);
    }
  );

  return apiInstance;
};

export default api;
