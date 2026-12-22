"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, LoadingSpinner } from "@/components";
import { loginAdmin } from "@/services/authService";

export default function AdminLoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | invalid | rate_limited | unavailable | error
  const [statusMessage, setStatusMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (status === "loading") return;

    if (!password.trim()) {
      setFieldError("Admin password is required.");
      setStatus("idle");
      setStatusMessage("");
      return;
    }

    setFieldError("");
    setStatus("loading");
    setStatusMessage("");

    try {
      const result = await loginAdmin(password);

      if (result.ok) {
        setPassword("");
        router.push("/test-tools");
        return;
      }

      setStatus(result.outcome || "error");
      setStatusMessage(result.message);
    } catch {
      setStatus("error");
      setStatusMessage(
        "Network error while contacting POST /api/admin/login. Please try again."
      );
    }
  }

  const isSubmitting = status === "loading";
  const hasError = Boolean(fieldError) || status === "invalid_credentials";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-5"
    >
      <label htmlFor="admin-password" className="flex flex-col gap-1.5">
        <span className="font-label text-label-md text-light-on-surface">
          Admin Password
        </span>
        <div className="relative flex items-center">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
          >
            lock
          </span>
          <input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            disabled={isSubmitting}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldError) setFieldError("");
              if (status === "invalid_credentials") {
                setStatus("idle");
                setStatusMessage("");
              }
            }}
            placeholder="Enter operator password"
            aria-invalid={hasError || undefined}
            aria-describedby={fieldError ? "admin-password-error" : undefined}
            className={`w-full min-h-[44px] pl-9 pr-12 py-2 rounded bg-light-surface-container-lowest border text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:outline-none transition-colors duration-state-change ${
              hasError
                ? "border-light-error focus:border-light-error focus:ring-2 focus:ring-light-error"
                : "border-light-outline-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary-container"
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute right-1 w-10 h-10 inline-flex items-center justify-center text-light-on-surface-variant hover:text-light-on-surface rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {showPassword ? "visibility_off" : "visibility"}
            </span>
          </button>
        </div>

        {fieldError ? (
          <span
            id="admin-password-error"
            role="alert"
            className="font-body text-body-sm text-light-error flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              error
            </span>
            <span>{fieldError}</span>
          </span>
        ) : null}
      </label>

      {statusMessage && status !== "loading" ? (
        <div
          role="alert"
          className={`rounded-md border p-3.5 flex items-start gap-2.5 ${
            status === "unavailable"
              ? "bg-warning-container border-warning text-on-warning-container"
              : "bg-light-error-container border-light-error text-light-on-error-container"
          }`}
        >
          <span
            className="material-symbols-outlined text-[18px] mt-0.5 shrink-0"
            aria-hidden="true"
          >
            {status === "unavailable" ? "info" : "error"}
          </span>
          <p className="font-body text-body-sm break-words">{statusMessage}</p>
        </div>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        disabled={isSubmitting}
        className="w-full min-h-[44px] py-2.5"
      >
        {isSubmitting ? <LoadingSpinner size="sm" label="Signing in" /> : null}
        <span>{isSubmitting ? "Verifying..." : "Unlock Testing Panel"}</span>
      </Button>

      <div className="pt-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Dashboard</span>
        </Link>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          Protected Route
        </span>
      </div>
    </form>
  );
}
