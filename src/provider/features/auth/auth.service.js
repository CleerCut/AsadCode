import api from "@/common/utils/api";
import { removeUser } from "@/common/utils/users.util";

// Login user
const login = async (userData) => {
  const { data } = await api().post("/auth/login", userData);
  const response = data?.data;
  if (response) {
    localStorage.setItem("user", JSON.stringify(response.user));
    localStorage.setItem("token", response.token);
    if (response.user?.email) {
      localStorage.setItem("email", response.user.email);
    }
  }
  return data;
};

// Logout user
const logout = async () => {
  const response = await api().get("/user/logout");
  if (response.data.Succeeded) {
    removeUser();
  }
  return response.data;
};

const signUp = async (userData) => {
  const { data } = await api().post("/auth/register", userData);
  const response = data?.data;
  if (response?.token && response?.user) {
    localStorage.setItem("user", JSON.stringify(response.user));
    localStorage.setItem("token", response.token);
    if (response.user?.email) {
      localStorage.setItem("email", response.user.email);
    }
  }
  return data;
};

const verifyEmail = async (data) => {
  const response = await api().post("/auth/onboarding/verify-email", data);
  return response.data;
};

const sendVerificationEmail = async (email) => {
  const response = await api().post("/auth/send-verification-email", { email });
  return response.data;
};

const resendEmail = async (email) => {
  const response = await api().post("/auth/resend-email", { email });
  return response.data;
};

const requestPasswordReset = async (email) => {
  const response = await api().post("/auth/forgot-password", { email });
  return response.data;
};

const resetPasswordWithToken = async (payload) => {
  const response = await api().post("/auth/reset-password", payload);
  return response.data;
};

const changePassword = async (payload) => {
  const response = await api().post("/auth/change-password", payload);
  return response.data;
};

const impersonate = async (userId) => {
  const { data } = await api({ "x-skip-toast": "true" }).post("/auth/impersonate", {
    user_id: userId,
  });
  return data;
};

const exitImpersonation = async () => {
  const { data } = await api({ "x-skip-toast": "true" }).post("/auth/impersonate/exit", {});
  return data;
};

const loginAndSignUpWithOAuth = async ({ loginType, email, accessToken }) => {
  const response = await api().post("/auth/login-and-sign-up-with-oauth", {
    loginType,
    email,
    accessToken,
  });
  if (response.data.Succeeded) {
    localStorage.setItem("user", JSON.stringify(response.data.data));
    localStorage.setItem("isOtpVerify", false);
  }
  return response.data;
};

const loginAndSignUpWithLinkedin = async (payload) => {
  const response = await api().post("/auth/login-and-sign-up-with-linkedin", payload);
  if (response.data.Succeeded) {
    localStorage.setItem("user", JSON.stringify(response.data.data));
    localStorage.setItem("isOtpVerify", false);
  }
  return response.data;
};

const authService = {
  logout,
  login,
  signUp,
  verifyEmail,
  sendVerificationEmail,
  resendEmail,
  requestPasswordReset,
  resetPasswordWithToken,
  changePassword,
  impersonate,
  exitImpersonation,
  loginAndSignUpWithOAuth,
  loginAndSignUpWithLinkedin,
};

export default authService;
