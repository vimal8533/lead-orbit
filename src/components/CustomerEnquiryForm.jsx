"use client";

import { useState } from "react";
import { Button, InputField, LoadingSpinner, SelectField, Textarea } from "@/components";
import { submitLeadEnquiry } from "@/services/leadService";

const SERVICE_OPTIONS = [
  { value: "Service 1", label: "Service 1 — Electrical & Wiring" },
  { value: "Service 2", label: "Service 2 — Plumbing & Piping" },
  { value: "Service 3", label: "Service 3 — HVAC & Cooling" },
];

const INITIAL_FORM = {
  name: "",
  mobile: "",
  city: "",
  service: "",
  description: "",
};

function validateForm(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = "Customer name is required.";
  }

  const normalizedMobile = values.mobile.trim();
  if (!/^\d{10}$/.test(normalizedMobile)) {
    errors.mobile = "Enter a valid 10-digit mobile number.";
  }

  if (!values.city.trim()) {
    errors.city = "City is required for provider matching.";
  }

  if (!values.service) {
    errors.service = "Please choose a service category.";
  }

  if (values.description.trim().length < 10) {
    errors.description = "Provide at least 10 characters describing your requirement.";
  }

  return errors;
}

export default function CustomerEnquiryForm() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | loading | success | duplicate | pending | error
  const [feedback, setFeedback] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (status === "loading") return;

    const errors = validateForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStatus("idle");
      setFeedback(null);
      return;
    }

    setFieldErrors({});
    setStatus("loading");
    setFeedback(null);

    try {
      const payload = {
        name: formData.name.trim(),
        mobile: formData.mobile.trim(),
        city: formData.city.trim(),
        service: formData.service,
        description: formData.description.trim(),
      };

      const result = await submitLeadEnquiry(payload);
      setStatus(result.outcome);
      setFeedback({
        message: result.message,
        leadId: result.data?.leadId || null,
        providerName: result.data?.providerName || null,
        service: payload.service,
      });

      if (result.outcome === "success" || result.outcome === "pending") {
        setFormData(INITIAL_FORM);
      }
    } catch {
      setStatus("error");
      setFeedback({
        message:
          "Network error while contacting POST /api/leads. Please check your connection and try again.",
      });
    }
  }

  const isSubmitting = status === "loading";

  return (
    <div className="flex flex-col gap-6">
      {/* Dynamic Status Feedback Banners */}
      {status === "success" && feedback ? (
        <div
          role="status"
          className="bg-success-container border border-success rounded-md p-4 flex items-start gap-3"
        >
          <span
            className="material-symbols-outlined text-[20px] text-on-success-container mt-0.5"
            aria-hidden="true"
          >
            check_circle
          </span>
          <div className="flex-1 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-on-success-container">
                Enquiry submitted and allocated
              </h2>
              {feedback.leadId ? (
                <span className="font-mono text-mono-sm text-on-success-container">
                  {feedback.leadId}
                </span>
              ) : null}
            </div>
            <p className="font-body text-body-sm text-on-success-container">
              {feedback.message}
              {feedback.providerName ? (
                <>
                  {" "}
                  Assigned to <strong>{feedback.providerName}</strong>.
                </>
              ) : null}
            </p>
          </div>
        </div>
      ) : null}

      {status === "duplicate" && feedback ? (
        <div
          role="alert"
          className="bg-warning-container border border-warning rounded-md p-4 flex items-start gap-3"
        >
          <span
            className="material-symbols-outlined text-[20px] text-on-warning-container mt-0.5"
            aria-hidden="true"
          >
            content_copy
          </span>
          <div className="flex-1 flex flex-col gap-1">
            <h2 className="font-title text-title-md text-on-warning-container">
              Duplicate enquiry detected
            </h2>
            <p className="font-body text-body-sm text-on-warning-container">
              {feedback.message}
              {feedback.service ? (
                <>
                  {" "}
                  (<strong>{feedback.service}</strong>)
                </>
              ) : null}
            </p>
          </div>
        </div>
      ) : null}

      {status === "pending" && feedback ? (
        <div
          role="status"
          className="bg-info-container border border-info rounded-md p-4 flex items-start gap-3"
        >
          <span
            className="material-symbols-outlined text-[20px] text-on-info-container mt-0.5"
            aria-hidden="true"
          >
            schedule
          </span>
          <div className="flex-1 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-on-info-container">
                Enquiry queued &mdash; pending allocation
              </h2>
              {feedback.leadId ? (
                <span className="font-mono text-mono-sm text-on-info-container">
                  {feedback.leadId}
                </span>
              ) : null}
            </div>
            <p className="font-body text-body-sm text-on-info-container">
              {feedback.message}
            </p>
          </div>
        </div>
      ) : null}

      {status === "error" && feedback ? (
        <div
          role="alert"
          className="bg-light-error-container border border-light-error rounded-md p-4 flex items-start gap-3"
        >
          <span
            className="material-symbols-outlined text-[20px] text-light-on-error-container mt-0.5"
            aria-hidden="true"
          >
            error
          </span>
          <div className="flex-1 flex flex-col gap-1">
            <h2 className="font-title text-title-md text-light-on-error-container">
              Submission unavailable
            </h2>
            <p className="font-body text-body-sm text-light-on-error-container">
              {feedback.message}
            </p>
          </div>
        </div>
      ) : null}

      {/* Enquiry Form Card */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 sm:p-8 flex flex-col gap-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <InputField
            id="field-name"
            name="name"
            type="text"
            required
            label={
              <>
                Customer Name <span className="text-light-error">*</span>
              </>
            }
            placeholder="e.g. Aarav Mehta"
            value={formData.name}
            onChange={handleChange}
            error={fieldErrors.name}
            disabled={isSubmitting}
          />

          <InputField
            id="field-mobile"
            name="mobile"
            type="tel"
            inputMode="numeric"
            required
            label={
              <>
                Mobile Number <span className="text-light-error">*</span>
              </>
            }
            placeholder="10-digit mobile number"
            value={formData.mobile}
            onChange={handleChange}
            error={fieldErrors.mobile}
            disabled={isSubmitting}
          />

          <InputField
            id="field-city"
            name="city"
            type="text"
            required
            label={
              <>
                City <span className="text-light-error">*</span>
              </>
            }
            placeholder="e.g. Bengaluru"
            value={formData.city}
            onChange={handleChange}
            error={fieldErrors.city}
            disabled={isSubmitting}
          />

          <SelectField
            id="field-service"
            name="service"
            required
            label={
              <>
                Service Type <span className="text-light-error">*</span>
              </>
            }
            placeholder="Select a service..."
            options={SERVICE_OPTIONS}
            value={formData.service}
            onChange={handleChange}
            error={fieldErrors.service}
            disabled={isSubmitting}
          />
        </div>

        <Textarea
          id="field-description"
          name="description"
          rows={4}
          required
          label={
            <>
              Requirement Description <span className="text-light-error">*</span>
            </>
          }
          placeholder="Describe the issue, property type, and preferred visit window..."
          value={formData.description}
          onChange={handleChange}
          error={fieldErrors.description}
          disabled={isSubmitting}
        />

        {/* Form Footer & Submit Button */}
        <div className="pt-4 border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Backend integration pending: submits to{" "}
            <code className="font-mono text-mono-sm">POST /api/leads</code>.
          </span>

          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5"
          >
            {isSubmitting ? <LoadingSpinner size="sm" label="Submitting enquiry" /> : null}
            <span>{isSubmitting ? "Submitting..." : "Submit Enquiry"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
