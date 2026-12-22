"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  InputField,
  SelectField,
  StatusBadge,
} from "@/components";
import { logoutAdmin } from "@/services/authService";
import { fetchDashboardData } from "@/services/dashboardService";
import {
  retryFailedNotifications,
  retryPendingAllocations,
  runLeadGenerationTest,
  runPaymentWebhookTest,
} from "@/services/testToolsService";

const DataTable = dynamic(() => import("@/components/DataTable"), {
  loading: () => (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-3">
      <div className="h-5 w-40 rounded bg-light-surface-container-high animate-pulse" />
      <div className="h-10 w-full rounded bg-light-surface-container-high animate-pulse" />
      <div className="h-10 w-full rounded bg-light-surface-container-high animate-pulse" />
    </div>
  ),
});

const SERVICE_OPTIONS = [
  { value: "Service 1", label: "Service 1" },
  { value: "Service 2", label: "Service 2" },
  { value: "Service 3", label: "Service 3" },
];

const PROVIDER_OPTIONS = [
  { value: "provider-1", label: "Provider 1" },
  { value: "provider-2", label: "Provider 2" },
  { value: "provider-3", label: "Provider 3" },
  { value: "provider-4", label: "Provider 4" },
  { value: "provider-5", label: "Provider 5" },
  { value: "provider-6", label: "Provider 6" },
  { value: "provider-7", label: "Provider 7" },
  { value: "provider-8", label: "Provider 8" },
];

const INITIAL_PROVIDERS = PROVIDER_OPTIONS.map((p) => ({
  id: p.value,
  name: p.label,
  monthlyQuota: 10,
  received: null,
  remaining: null,
  active: null,
  subscription: null,
}));

export default function TestingPanelClient() {
  const router = useRouter();
  const [selectedService, setSelectedService] = useState("Service 1");
  const [selectedProvider, setSelectedProvider] = useState("provider-1");
  const [paymentReference, setPaymentReference] = useState("");
  const [providers, setProviders] = useState(INITIAL_PROVIDERS);
  const [executionLogs, setExecutionLogs] = useState([]);
  const [busyAction, setBusyAction] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const loadQuotas = useCallback(async () => {
    try {
      const result = await fetchDashboardData();
      if (result.ok && Array.isArray(result.data?.providers)) {
        setProviders(
          result.data.providers.map((p) => ({
            id: p.id,
            name: p.name,
            monthlyQuota: p.monthlyQuota,
            received: p.receivedCount,
            remaining: p.remainingQuota,
            active: p.active,
            subscription: p.subscriptionStatus,
          }))
        );
      }
    } catch {
      // Leave existing quota rows unchanged on transient error
    }
  }, []);

  useEffect(() => {
    loadQuotas();
  }, [loadQuotas]);

  function addLog(action, status, summary) {
    setExecutionLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        action,
        timestamp: new Date().toTimeString().slice(0, 8),
        status,
        summary,
      },
      ...prev,
    ]);
  }

  async function runAction(actionKey, label, fn) {
    if (busyAction) return;
    setBusyAction(actionKey);
    try {
      const result = await fn();
      addLog(label, result.ok ? "success" : "error", result.message || "Completed.");
      if (result.data?.paymentReference && !paymentReference) {
        setPaymentReference(result.data.paymentReference);
      }
      await loadQuotas();
    } catch {
      addLog(label, "error", "Network error while calling backend API.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logoutAdmin();
      router.push("/admin/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  const quotaColumns = [
    {
      key: "name",
      label: "Provider",
      cellClassName: "font-title text-title-md text-light-on-surface whitespace-nowrap",
    },
    {
      key: "monthlyQuota",
      label: "Quota",
      cellClassName: "font-mono text-mono-sm tabular-nums whitespace-nowrap",
    },
    {
      key: "received",
      label: "Received",
      cellClassName: "font-mono text-mono-sm tabular-nums whitespace-nowrap",
      render: (row) => (typeof row.received === "number" ? row.received : "—"),
    },
    {
      key: "remaining",
      label: "Remaining",
      cellClassName: "font-mono text-mono-sm tabular-nums whitespace-nowrap",
      render: (row) => (typeof row.remaining === "number" ? row.remaining : "—"),
    },
    {
      key: "active",
      label: "Status",
      cellClassName: "whitespace-nowrap",
      render: (row) =>
        row.active === null ? (
          <StatusBadge variant="info">Loading</StatusBadge>
        ) : row.active ? (
          <StatusBadge variant="success">Active</StatusBadge>
        ) : (
          <StatusBadge variant="error">Inactive</StatusBadge>
        ),
    },
    {
      key: "subscription",
      label: "Subscription",
      cellClassName: "whitespace-nowrap text-light-on-surface-variant",
      render: (row) => row.subscription || "—",
    },
  ];

  const pendingColumns = [
    { key: "leadId", label: "Lead ID", cellClassName: "font-mono text-mono-sm whitespace-nowrap" },
    { key: "service", label: "Service", cellClassName: "whitespace-nowrap" },
    { key: "reason", label: "Pending Reason", cellClassName: "min-w-[180px] text-light-on-surface-variant" },
    { key: "createdAt", label: "Created Date", cellClassName: "font-mono text-mono-sm whitespace-nowrap" },
    { key: "status", label: "Status", cellClassName: "whitespace-nowrap" },
  ];

  const logColumns = [
    { key: "action", label: "Action", cellClassName: "font-title text-title-md whitespace-nowrap" },
    { key: "timestamp", label: "Timestamp", cellClassName: "font-mono text-mono-sm tabular-nums whitespace-nowrap" },
    {
      key: "status",
      label: "Status",
      cellClassName: "whitespace-nowrap",
      render: (row) => (
        <StatusBadge
          variant={
            row.status === "success" ? "success" : row.status === "error" ? "error" : "warning"
          }
        >
          {row.status}
        </StatusBadge>
      ),
    },
    { key: "summary", label: "Response Summary", cellClassName: "font-mono text-mono-sm text-light-on-surface-variant min-w-[220px]" },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Testing &amp; Operations Panel
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Run live lead generation tests, payment webhook simulations, and retry
            queues against MongoDB Atlas.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            icon="delete_sweep"
            onClick={() => setExecutionLogs([])}
            className="w-full sm:w-auto min-h-[44px]"
          >
            Clear Results
          </Button>
          <Button
            type="button"
            variant="secondary"
            icon="logout"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="w-full sm:w-auto min-h-[44px]"
          >
            {isLoggingOut ? "Signing out..." : "Sign Out"}
          </Button>
        </div>
      </div>

      {/* Top Action Grid: Lead Generation + Payment Webhooks + Retry Queue */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* 1. Lead Generation Testing */}
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Generate Test Leads
              </h2>
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                bolt
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Calls <code className="font-mono text-mono-sm">POST /api/test-tools</code>{" "}
              with real MongoDB transactions.
            </p>
            <SelectField
              id="test-service-select"
              label="Service Type"
              options={SERVICE_OPTIONS}
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[1, 10, 20].map((count) => (
              <Button
                key={count}
                type="button"
                variant="primary"
                disabled={Boolean(busyAction)}
                onClick={() =>
                  runAction(
                    `leads-${count}`,
                    `Generate ${count} Lead${count > 1 ? "s" : ""} (${selectedService})`,
                    () => runLeadGenerationTest({ count, service: selectedService })
                  )
                }
                className="min-h-[44px] px-2 text-label-md"
              >
                {count} Lead{count > 1 ? "s" : ""}
              </Button>
            ))}
          </div>
        </Card>

        {/* 2. Payment Webhook Testing */}
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Payment &amp; Webhooks
              </h2>
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                webhook
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Uses server-side HMAC-SHA256 verification and{" "}
              <code className="font-mono text-mono-sm">processPaymentWebhook</code>.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SelectField
                id="test-provider-select"
                label="Provider"
                options={PROVIDER_OPTIONS}
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
              />
              <InputField
                id="test-payment-ref"
                label="Payment Reference"
                placeholder="Optional ref ID"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { action: "payment_success", label: "Payment Success" },
              { action: "payment_failed", label: "Payment Failed" },
              { action: "duplicate_webhook", label: "Duplicate Webhook" },
              { action: "invalid_signature", label: "Invalid Signature" },
            ].map((item) => (
              <Button
                key={item.action}
                type="button"
                variant="secondary"
                disabled={Boolean(busyAction)}
                onClick={() =>
                  runAction(item.action, item.label, () =>
                    runPaymentWebhookTest({
                      action: item.action,
                      providerId: selectedProvider,
                      paymentReference,
                    })
                  )
                }
                className="min-h-[44px] px-3 text-label-md"
              >
                {item.label}
              </Button>
            ))}
          </div>
        </Card>

        {/* 3. Retry & Email Notification Recovery */}
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Retry Queue
              </h2>
              <span className="material-symbols-outlined text-[18px] text-warning" aria-hidden="true">
                replay
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Retry pending lead allocations and failed email notifications without
              creating duplicate assignments.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={Boolean(busyAction)}
              onClick={() =>
                runAction("retry-allocations", "Retry Allocations", retryPendingAllocations)
              }
              className="w-full min-h-[44px] justify-between"
            >
              <span>Retry Allocations</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                play_arrow
              </span>
            </Button>

            <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Failed Email Notifications
              </span>
              <Button
                type="button"
                variant="secondary"
                disabled={Boolean(busyAction)}
                onClick={() =>
                  runAction("retry-notifications", "Retry Notifications", retryFailedNotifications)
                }
                className="w-full min-h-[44px] justify-between"
              >
                <span>Retry Notifications</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  mail
                </span>
              </Button>
            </div>
          </div>
        </Card>
      </section>

      {/* Middle Row: Provider Quota Overview & Pending Allocation Queue */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="flex flex-col gap-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Provider Quota Overview
            </h2>
            <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
              8 Providers
            </span>
          </div>
          <DataTable columns={quotaColumns} rows={providers} />
        </div>

        <div className="flex flex-col gap-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Pending Allocation Queue
            </h2>
            <span className="font-label text-label-md text-light-on-surface-variant">
              Queue
            </span>
          </div>
          <DataTable
            columns={pendingColumns}
            rows={[]}
            emptyMessage="Click Retry Allocations above to re-process any queued leads."
          />
        </div>
      </section>

      {/* Execution Logs */}
      <section className="flex flex-col gap-3 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-title text-title-lg text-light-on-surface">
            Operation Results &amp; Error Log
          </h2>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {executionLogs.length} {executionLogs.length === 1 ? "event" : "events"}
          </span>
        </div>
        <DataTable
          columns={logColumns}
          rows={executionLogs}
          emptyMessage="Run any testing action above to see live API results. Clear Results only clears local output."
        />
      </section>
    </div>
  );
}
