import api from "@/common/utils/api";

const getOnboardingStatus = async (_email) => {
  const response = await api().get(`/auth/onboarding/status`);
  return response.data;
};

const onboardingService = {
  getOnboardingStatus,
};

export default onboardingService;
