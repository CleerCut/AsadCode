"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { persistOnboardingEmail } from "@/common/utils/users.util";

export default function useOnboardingEmailRecovery({ onRecovered, onBack }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleEmailChange = useCallback((e) => {
    setEmail(e?.target?.value ?? "");
    setError("");
  }, []);

  const handleSubmit = useCallback(async () => {
    const normalized = String(email || "")
      .trim()
      .toLowerCase();
    if (!normalized || !normalized.includes("@")) {
      setError("Enter the email you used to register.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    persistOnboardingEmail(normalized);
    setIsSubmitting(false);
    onRecovered?.(normalized);
    router.push("/login");
  }, [email, onRecovered, router]);

  const handleBack = useCallback(() => {
    onBack?.();
  }, [onBack]);

  return {
    email,
    error,
    isSubmitting,
    handleEmailChange,
    handleSubmit,
    handleBack,
    title: "Continue your setup",
    description:
      "Enter the email you registered with, then log in to pick up where you left off.",
    submitText: "Continue to login",
    backText: "Back",
  };
}
