"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { User as UserIcon, Mail, Phone, ArrowLeft, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import LineRoll from "../utils/LineRoll";
import { useAuthStore } from "@/store/useAuthStore";
import { UserType } from "@/types/auth";
import { useOtpInput } from "@/hooks/useOtpInput";
import { useWebOTP } from "@/hooks/useWebOTP";

interface SignUpProps {
  onSwitchToLogin?: () => void;
  redirectUrl?: string;
  redirectTo?: string;
}

export default function SignUp({
  onSwitchToLogin,
  redirectUrl,
  redirectTo,
}: SignUpProps) {
  const router = useRouter();
  const {
    register,
    verifyRegistrationOTP,
    sendRestoreOTP,
    verifyRestoreOTP,
    checkProfileCompletionStatus,
    softDeletedAccountPrompt,
    isRestoringAccount,
    clearSoftDeletedPrompt,
    isLoading,
    error,
    clearError,
  } = useAuthStore();

  const [formData, setFormData] = useState<{
    firstName: string;
    lastName: string;
    email: string;
    mobileNumber: string;
    userType: UserType;
  }>({
    firstName: "",
    lastName: "",
    email: "",
    mobileNumber: "",
    userType: "flatmate",
  });
  const [step, setStep] = useState<"details" | "restore" | "otp">("details");
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [localError, setLocalError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendCount, setResendCount] = useState(0);

  const activeError = localError || error;

  // 6-digit OTP input controller with native iOS & Android autofill support
  const {
    otp,
    fullOtp,
    applyFullOtp,
    resetOtp,
    getInputProps,
  } = useOtpInput({
    idPrefix: "signup-otp-input",
    onChange: () => {
      if (localError) setLocalError("");
      if (error) clearError();
    },
  });

  // Android WebOTP API listener (automatically canceled on step change or unmount)
  useWebOTP({
    enabled: step === "otp",
    triggerKey: resendCount,
    onReceiveOTP: (receivedCode) => {
      applyFullOtp(receivedCode);
    },
  });

  // Resend cooldown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (softDeletedAccountPrompt?.isOpen) {
      setStep("restore");
    }
  }, [softDeletedAccountPrompt]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (localError) setLocalError("");
    if (error) clearError();
  };

  const handleDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName.trim()) {
      setLocalError("Please enter your first name");
      return;
    }
    if (!formData.lastName.trim()) {
      setLocalError("Please enter your last name");
      return;
    }
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) {
      setLocalError("Please enter a valid email address");
      return;
    }
    if (!formData.mobileNumber || formData.mobileNumber.replace(/\D/g, "").length < 10) {
      setLocalError("Please enter a valid 10-digit mobile number");
      return;
    }

    if (!formData.userType) {
      setLocalError("Please select your user type");
      return;
    }

    if (!acceptedPolicy) {
      setLocalError("Please accept the Terms & Conditions and Privacy Policy");
      return;
    }

    setLocalError("");
    clearError();

    const success = await register({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      mobile: formData.mobileNumber,
      userType: formData.userType,
    });

    if (success) {
      resetOtp();
      setResendCooldown(30);
      setResendCount((c) => c + 1);
      setStep("otp");
    } else {
      const currentPrompt = useAuthStore.getState().softDeletedAccountPrompt;
      if (currentPrompt?.isOpen) {
        setStep("restore");
      }
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading) return;
    setLocalError("");
    clearError();

    let success = false;
    if (isRestoringAccount) {
      const targetMobile =
        softDeletedAccountPrompt?.mobile || formData.mobileNumber;
      success = await sendRestoreOTP(targetMobile);
    } else {
      success = await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        mobile: formData.mobileNumber,
        userType: formData.userType,
      });
    }

    if (success) {
      setResendCooldown(30);
      setResendCount((c) => c + 1);
      resetOtp();
    }
  };

  const getDestinationUrl = (): string => {
    const propTarget = redirectUrl || redirectTo;
    if (propTarget && propTarget.startsWith("/") && !propTarget.startsWith("//")) {
      return propTarget;
    }
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const queryTarget = params.get("redirect") || params.get("redirectTo");
      if (queryTarget && queryTarget.startsWith("/") && !queryTarget.startsWith("//")) {
        return queryTarget;
      }
    }
    return "/";
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullOtp.length < 6) {
      setLocalError("Please enter complete 6-digit verification code");
      return;
    }

    setLocalError("");
    clearError();

    let success = false;
    if (isRestoringAccount) {
      success = await verifyRestoreOTP({
        mobile: formData.mobileNumber,
        otp: fullOtp,
      });
    } else {
      success = await verifyRegistrationOTP({
        mobile: formData.mobileNumber,
        otp: fullOtp,
      });
    }

    if (success) {
      const destination = getDestinationUrl();
      const isCompleted = await checkProfileCompletionStatus();
      if (!isCompleted) {
        router.push(destination !== "/" ? `/profile?redirect=${encodeURIComponent(destination)}` : "/profile");
      } else {
        router.push(destination);
      }
    }
  };

  return (
    <div className="w-full max-w-md mx-auto lg:mx-0 my-auto py-4 sm:py-6">
      {step === "details" && (
        <form onSubmit={handleDetailsSubmit} className="space-y-4 sm:space-y-5">
          <div>
            <h1 className="text-gray-900 text-2xl sm:text-3xl lg:text-4xl font-regular tracking-tight mb-2">
              Create An Account
            </h1>
            <p className="text-gray-500 text-sm sm:text-base leading-relaxed">
              Register with your email & mobile number to get started with Flat & Flatmate
            </p>
          </div>

          {/* First & Last Name Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5 px-4 py-3 border border-gray-400 rounded-full focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 transition-all bg-white">
              <UserIcon className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                disabled={isLoading}
                onChange={handleChange}
                placeholder="First Name"
                className="w-full bg-transparent text-gray-900 placeholder:text-gray-300 outline-none text-sm sm:text-base"
              />
            </div>

            <div className="flex items-center gap-2.5 px-4 py-3 border border-gray-400 rounded-full focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 transition-all bg-white">
              <UserIcon className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                type="text"
                name="lastName"
                value={formData.lastName}
                disabled={isLoading}
                onChange={handleChange}
                placeholder="Last Name"
                className="w-full bg-transparent text-gray-900 placeholder:text-gray-300 outline-none text-sm sm:text-base"
              />
            </div>
          </div>

          {/* Email Input */}
          <div className="flex items-center gap-3 px-4 py-3 border border-gray-400 rounded-full focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 transition-all bg-white">
            <Mail className="w-5 h-5 text-gray-400 shrink-0" />
            <input
              type="email"
              name="email"
              value={formData.email}
              disabled={isLoading}
              onChange={handleChange}
              placeholder="Email Address"
              className="w-full bg-transparent text-gray-900 placeholder:text-gray-300 outline-none text-sm sm:text-base"
            />
          </div>

          {/* Mobile Number Input */}
          <div className="flex items-center gap-3 px-4 py-3 border border-gray-400 rounded-full focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 transition-all bg-white">
            <Phone className="w-5 h-5 text-gray-400 shrink-0" />
            <input
              type="tel"
              name="mobileNumber"
              maxLength={10}
              value={formData.mobileNumber}
              disabled={isLoading}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "");
                setFormData((prev) => ({ ...prev, mobileNumber: val }));
                if (localError) setLocalError("");
                if (error) clearError();
              }}
              placeholder="9999 999 999"
              className="w-full bg-transparent text-gray-900 placeholder:text-gray-300 outline-none text-sm sm:text-base tracking-wider"
            />
          </div>

          {/* User Type Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-gray-700 ml-1">
              I am registering as <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: "Owner", value: "owner" as UserType },
                { label: "Flatmate", value: "flatmate" as UserType },
                { label: "Agent", value: "agent" as UserType },
                { label: "Builder", value: "builder" as UserType },
              ].map((item) => {
                const isSelected = formData.userType === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, userType: item.value }));
                      if (localError) setLocalError("");
                      if (error) clearError();
                    }}
                    className={`py-2 px-3 text-xs sm:text-sm font-medium rounded-full border transition-all text-center cursor-pointer ${isSelected
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-gray-700 border-gray-300 hover:border-gray-400"
                      }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Terms & Conditions and Privacy Policy */}
          <label className="flex items-start gap-2.5 pl-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={acceptedPolicy}
              disabled={isLoading}
              onChange={(e) => {
                setAcceptedPolicy(e.target.checked);
                if (localError) setLocalError("");
                if (error) clearError();
              }}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#0066F9] cursor-pointer shrink-0 disabled:opacity-60"
            />
            <span className="text-xs sm:text-sm text-gray-600 leading-snug">
              I accept the{" "}
              <Link
                href="/terms-conditions"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-[#0066F9] font-medium hover:underline"
              >
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-[#0066F9] font-medium hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {activeError && <p className="text-xs text-red-500 pl-4">{activeError}</p>}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-accent hover:bg-accent/80 text-white font-medium py-3.5 rounded-full transition-colors text-base shadow-sm hover:shadow-md active:scale-[0.99] cursor-pointer mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? "Creating Account..." : "Create Account"}
          </button>

          {onSwitchToLogin && (
            <p className="text-center text-sm text-gray-500 pt-2">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  clearError();
                  onSwitchToLogin();
                }}
                className="text-gray-900 font-semibold cursor-pointer bg-transparent border-none p-0 inline"
              >
                <LineRoll text="Log In" lineClassName="bg-gray-900" />
              </button>
            </p>
          )}
        </form>
      )}

      {step === "restore" && (
        <div className="space-y-6">
          <div>
            <button
              type="button"
              onClick={() => {
                clearError();
                clearSoftDeletedPrompt();
                setLocalError("");
                setStep("details");
              }}
              className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 mb-3 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Edit Registration Details
            </button>
            <h1 className="text-gray-900 text-2xl sm:text-3xl lg:text-4xl font-regular tracking-tight mb-2">
              Account Previously Deleted
            </h1>
            <p className="text-gray-500 text-sm sm:text-base leading-relaxed">
              An account associated with this{" "}
              <span className="font-semibold text-gray-800">
                {softDeletedAccountPrompt?.matchedField === "email"
                  ? "email address"
                  : "mobile number"}
              </span>{" "}
              was previously deleted.
            </p>
            <p className="text-gray-500 text-xs sm:text-sm mt-1">
              Would you like to restore your existing account, or register with different details?
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {/* Option 1: Restore Existing Account */}
            <button
              type="button"
              disabled={isLoading}
              onClick={async () => {
                const targetMobile =
                  softDeletedAccountPrompt?.mobile || formData.mobileNumber;
                const ok = await sendRestoreOTP(targetMobile);
                if (ok) {
                  resetOtp();
                  setResendCooldown(30);
                  setResendCount((c) => c + 1);
                  setStep("otp");
                }
              }}
              className="w-full bg-accent hover:bg-accent/80 text-white font-medium py-3.5 rounded-full transition-colors text-base shadow-sm hover:shadow-md active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              {isLoading ? "Sending OTP..." : "Restore Existing Account"}
            </button>

            {/* Option 2: Create a New Account */}
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                // Clear all previously entered registration form fields and reset form to initial state
                setFormData({
                  firstName: "",
                  lastName: "",
                  email: "",
                  mobileNumber: "",
                  userType: "flatmate",
                });
                setLocalError("");
                clearError();
                clearSoftDeletedPrompt();
                setStep("details");
              }}
              className="w-full bg-white hover:bg-gray-50 text-gray-700 font-medium py-3.5 rounded-full border border-gray-300 transition-colors text-base shadow-sm active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Create a New Account
            </button>
          </div>

          {activeError && <p className="text-xs text-red-500 text-center">{activeError}</p>}
        </div>
      )}

      {step === "otp" && (
        <form onSubmit={handleOtpSubmit} className="space-y-6">
          <div>
            <button
              type="button"
              onClick={() => {
                clearError();
                clearSoftDeletedPrompt();
                setLocalError("");
                setStep("details");
              }}
              className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 mb-3 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Edit Registration Details
            </button>
            <h1 className="text-gray-900 text-2xl sm:text-3xl lg:text-4xl font-regular tracking-tight mb-3">
              {isRestoringAccount ? "Restore Account" : "Verification Code"}
            </h1>
            <p className="text-gray-500 text-sm sm:text-base leading-relaxed">
              {isRestoringAccount
                ? `Enter the 6-digit verification code sent to +91 ${formData.mobileNumber} to restore your account`
                : `Enter the 6-digit verification code sent to +91 ${formData.mobileNumber}`}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center gap-1.5 sm:gap-2 py-2">
              {otp.map((_, index) => (
                <input
                  {...getInputProps(index, {
                    disabled: isLoading,
                    className:
                      "w-10 h-12 sm:w-12 sm:h-14 text-center text-xl font-semibold border border-gray-300 rounded-xl sm:rounded-2xl focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition-all bg-white text-gray-900",
                  })}
                />
              ))}
            </div>

            <div className="flex items-center justify-between text-xs sm:text-sm text-gray-500 pt-1">
              <span>Didn't receive code?</span>
              <button
                type="button"
                disabled={resendCooldown > 0 || isLoading}
                onClick={handleResendOtp}
                className="text-blue-600 hover:underline font-medium disabled:text-gray-400 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
              >
                {isLoading ? "Sending..." : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend Code"}
              </button>
            </div>

            {activeError && <p className="text-xs text-red-500 text-center">{activeError}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading || fullOtp.length < 6}
            className="w-full bg-accent hover:bg-accent/80 text-white font-medium py-3.5 rounded-full transition-colors text-base shadow-sm hover:shadow-md active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading
              ? isRestoringAccount
                ? "Restoring Account..."
                : "Verifying..."
              : isRestoringAccount
                ? "Verify & Restore Account"
                : "Verify & Register"}
          </button>
        </form>
      )}
    </div>
  );
}
