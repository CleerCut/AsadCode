import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getUser } from "@/common/utils/users.util";
import { applyToCampaign } from "@/provider/features/campaigns/campaigns.slice";

const emptyAddress = () => ({
  street: "",
  line2: "",
  line3: "",
  city: "",
  city_country_code: "",
  state: "",
  state_short: "",
  zipCode: "",
  country: "",
  country_code: "",
  mobile: "",
});

const REQUIRED_ADDRESS_FIELDS = [
  ["street", "Address line 1"],
  ["city", "City"],
  ["state", "State or province"],
  ["zipCode", "Postal code"],
  ["country", "Country"],
];

function addressFromProfile() {
  const saved = getUser()?.creator_profile?.shipping_address;
  return {
    ...emptyAddress(),
    ...(saved && typeof saved === "object" ? saved : {}),
    mobile: saved?.mobile || "",
  };
}

function missingAddressFields(address) {
  return REQUIRED_ADDRESS_FIELDS.filter(([field]) => !String(address?.[field] || "").trim()).map(
    ([, label]) => label
  );
}

function campaignQuestions(campaign) {
  return (Array.isArray(campaign?.questions) ? campaign.questions : [])
    .map((question) => String(question || "").trim())
    .filter(Boolean);
}

export default function useApplyModal({ show, campaign, onApplied }) {
  const dispatch = useDispatch();
  const { isLoading: isApplying } = useSelector(
    (state) => state.campaigns.applyToCampaign || {}
  );

  const [step, setStep] = useState(1);
  const [address, setAddress] = useState(emptyAddress);
  const [editing, setEditing] = useState(false);
  const [addressConfirmed, setAddressConfirmed] = useState(false);
  const [addressEdited, setAddressEdited] = useState(false);
  const [saveToProfile, setSaveToProfile] = useState(true);
  const [answers, setAnswers] = useState({});
  const [message, setMessage] = useState("");
  const [addressError, setAddressError] = useState("");
  const [questionError, setQuestionError] = useState("");
  const [submittingAs, setSubmittingAs] = useState(null);
  const [countrySelection, setCountrySelection] = useState(null);
  const [citySelection, setCitySelection] = useState(null);

  const questions = useMemo(() => campaignQuestions(campaign), [campaign]);

  useEffect(() => {
    if (!show) return;
    const nextAddress = addressFromProfile();
    setStep(1);
    setAddress(nextAddress);
    setEditing(false);
    setAddressConfirmed(false);
    setAddressEdited(false);
    setSaveToProfile(true);
    setAnswers({});
    setMessage("");
    setAddressError("");
    setQuestionError("");
    setSubmittingAs(null);
    setCountrySelection(
      nextAddress.country
        ? {
            name: nextAddress.country,
            countryCode: nextAddress.country_code || "",
          }
        : null
    );
    setCitySelection(
      nextAddress.city
        ? {
            name: nextAddress.city,
            cityName: nextAddress.city,
            countryCode: nextAddress.city_country_code || nextAddress.country_code || "",
          }
        : null
    );
  }, [show, campaign?.id]);

  const countryCode = countrySelection?.countryCode || address.country_code || "";

  const handleAddressChange = useCallback((field, value) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
    setAddressError("");
  }, []);

  const handleCountrySelect = useCallback((country) => {
    if (!country) {
      setCountrySelection(null);
      setCitySelection(null);
      setAddress((prev) => ({
        ...prev,
        country: "",
        country_code: "",
        city: "",
        city_country_code: "",
      }));
      return;
    }
    const normalized = {
      name: country.countryName || country.label || country.name || "",
      countryCode: country.countryCode || country.value || country.code || "",
    };
    setCountrySelection(normalized);
    setCitySelection(null);
    setAddress((prev) => ({
      ...prev,
      country: normalized.name,
      country_code: normalized.countryCode,
      city: "",
      city_country_code: normalized.countryCode,
    }));
    setAddressError("");
  }, []);

  const handleCitySelect = useCallback(
    (city) => {
      if (!city) {
        setCitySelection(null);
        setAddress((prev) => ({ ...prev, city: "", city_country_code: "" }));
        return;
      }
      const normalized = {
        name: city.cityName || city.label || city.name || "",
        countryCode: city.countryCode || city.country || countryCode || "",
        cityName: city.cityName || city.label || city.name || "",
      };
      setCitySelection(normalized);
      setAddress((prev) => ({
        ...prev,
        city: normalized.name,
        city_country_code: normalized.countryCode,
      }));
      setAddressError("");
    },
    [countryCode]
  );

  const handleAnswerChange = useCallback((question, value) => {
    setAnswers((prev) => ({ ...prev, [question]: value }));
    setQuestionError("");
  }, []);

  const startEdit = useCallback(() => {
    setEditing(true);
    setAddressConfirmed(false);
    setAddressError("");
  }, []);

  const confirmAddress = useCallback(() => {
    const missing = missingAddressFields(address);
    if (missing.length) {
      setAddressError(`Add ${missing.join(", ")} before confirming this address.`);
      setEditing(true);
      return;
    }
    setAddressConfirmed(true);
    setEditing(false);
    setAddressError("");
  }, [address]);

  const saveEdit = useCallback(() => {
    const missing = missingAddressFields(address);
    if (missing.length) {
      setAddressError(`Add ${missing.join(", ")} before saving this address.`);
      return;
    }
    setAddressEdited(true);
    setEditing(false);
    setAddressConfirmed(false);
    setAddressError("");
  }, [address]);

  const goNext = useCallback(() => {
    if (!addressConfirmed) {
      setAddressError("Confirm your shipping address before continuing.");
      return;
    }
    const unanswered = questions.filter((question) => !String(answers[question] || "").trim());
    if (unanswered.length) {
      setQuestionError("Answer every question before continuing.");
      return;
    }
    setStep(2);
  }, [addressConfirmed, answers, questions]);

  const submit = useCallback(
    (termsAccepted) => {
      if (!campaign?.id || !addressConfirmed || isApplying) return;
      const unanswered = questions.filter((question) => !String(answers[question] || "").trim());
      if (unanswered.length) {
        setStep(1);
        setQuestionError("Answer every question before continuing.");
        return;
      }

      setSubmittingAs(termsAccepted ? "sign" : "apply");
      dispatch(
        applyToCampaign({
          campaignId: campaign.id,
          payload: {
            pitch: message.trim(),
            addressConfirmed: true,
            saveAddressToProfile: addressEdited && saveToProfile,
            shippingAddress: address,
            questionAnswers: questions.map((question) => ({
              question,
              answer: String(answers[question] || "").trim(),
            })),
            termsAccepted,
          },
        })
      ).then((result) => {
        setSubmittingAs(null);
        if (!applyToCampaign.fulfilled.match(result)) return;
        if (addressEdited && saveToProfile) {
          const user = getUser();
          if (user?.creator_profile) {
            getUser({
              ...user,
              creator_profile: {
                ...user.creator_profile,
                shipping_address: { ...address },
              },
            });
          }
        }
        onApplied?.();
      });
    },
    [
      address,
      addressConfirmed,
      addressEdited,
      answers,
      campaign?.id,
      dispatch,
      isApplying,
      message,
      onApplied,
      questions,
      saveToProfile,
    ]
  );

  return {
    step,
    address,
    editing,
    addressConfirmed,
    saveToProfile,
    setSaveToProfile,
    answers,
    message,
    setMessage,
    addressError,
    questionError,
    questions,
    countrySelection,
    citySelection,
    countryCode,
    isApplying,
    submittingAs,
    handleAddressChange,
    handleCountrySelect,
    handleCitySelect,
    handleAnswerChange,
    startEdit,
    confirmAddress,
    saveEdit,
    goNext,
    goBack: () => setStep(1),
    submit,
  };
}
