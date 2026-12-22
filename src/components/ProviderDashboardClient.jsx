"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  Card,
  InputField,
  LoadingSpinner,
  SelectField,
  StatusBadge,
} from "@/components";
import {
  fetchDashboardData,
  requestProviderSubscription,
} from "@/services/dashboardService";

const DataTable = dynamic(() => import("@/components/DataTable"), {
  loading: () => (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-3">
      <div className="h-5 w-40 rounded bg-light-surface-container-high animate-pulse" />
      <div className="h-10 w-full rounded bg-light-surface-container-high animate-pulse" />
      <div className="h-10 w-full rounded bg-light-surface-container-high animate-pulse" />
    </div>
  ),
});

const POLL_INTERVAL_MS = 3000;
const PAGE_SIZE = 6;
const DEFAULT_MONTHLY_QUOTA = 10;

// Exact structural provider definitions and service mappings (no fabricated live metrics)
const PROVIDER_DIRECTORY = [
  { id: "provider-1", name: "Provider 1", services: ["Service 1", "Service 3"] },
  { id: "provider-2", name: "Provider 2", services: ["Service 1", "Service 3"] },
  { id: "provider-3", name: "Provider 3", services: ["Service 1", "Service 3"] },
  { id: "provider-4", name: "Provider 4", services: ["Service 1", "Service 3"] },
  { id: "provider-5", name: "Provider 5", services: ["Service 2", "Service 3"] },
  { id: "provider-6", name: "Provider 6", services: ["Service 2", "Service 3"] },
  { id: "provider-7", name: "Provider 7", services: ["Service 2", "Service 3"] },
  { id: "provider-8", name: "Provider 8", services: ["Service 2", "Service 3"] },
];

const SERVICE_FILTER_OPTIONS = [
  { value: "all", label: "All Services" },
  { value: "Service 1", label: "Service 1" },
  { value: "Service 2", label: "Service 2" },
  { value: "Service 3", label: "Service 3" },
];

const PROVIDER_FILTER_OPTIONS = [
  { value: "all", label: "All Providers" },
  ...PROVIDER_DIRECTORY.map((p) => ({ value: p.name, label: p.name })),
];

export default function ProviderDashboardClient() {
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState("--:--:--");

  const [searchQuery, setSearchQuery] = useState("");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [providerFilter, setProviderFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [subscribingId, setSubscribingId] = useState(null);
  const [subscriptionNotice, setSubscriptionNotice] = useState(null);

  const isFetchingRef = useRef(false);
  const abortControllerRef = useRef(null);

  const loadDashboard = useCallback(async ({ showInitialLoader = false } = {}) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (showInitialLoader) {
      setIsLoading(true);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await fetchDashboardData(controller.signal);
      if (controller.signal.aborted) return;

      if (result.ok && result.data) {
        setDashboardData(result.data);
        setApiError(null);
      } else {
        setDashboardData(null);
        setApiError(result.message);
      }
      setLastSyncedAt(new Date().toTimeString().slice(0, 8));
    } catch (error) {
      if (error?.name !== "AbortError") {
        setApiError(
          "Network error while contacting GET /api/dashboard. Retrying automatically."
        );
      }
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard({ showInitialLoader: true });

    const intervalId = setInterval(() => {
      loadDashboard({ showInitialLoader: false });
    }, POLL_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [loadDashboard]);

  async function handleSubscribe(providerId) {
    if (subscribingId) return;
    setSubscribingId(providerId);
    setSubscriptionNotice(null);

    try {
      const result = await requestProviderSubscription(providerId);
      setSubscriptionNotice({
        type: result.ok ? "info" : "error",
        message: result.message,
      });
    } catch {
      setSubscriptionNotice({
        type: "error",
        message:
          "Network error while contacting POST /api/subscribe. Provider status was not changed.",
      });
    } finally {
      setSubscribingId(null);
    }
  }

  // Merge API provider records onto the 8 canonical providers (no fabricated live counts)
  const providers = useMemo(() => {
    const apiProviders = Array.isArray(dashboardData?.providers)
      ? dashboardData.providers
      : [];

    return PROVIDER_DIRECTORY.map((base) => {
      const matched = apiProviders.find(
        (p) => p.id === base.id || p.name === base.name
      );
      return {
        ...base,
        monthlyQuota:
          typeof matched?.monthlyQuota === "number"
            ? matched.monthlyQuota
            : DEFAULT_MONTHLY_QUOTA,
        receivedCount:
          typeof matched?.receivedCount === "number" ? matched.receivedCount : null,
        active: typeof matched?.active === "boolean" ? matched.active : null,
        subscriptionStatus: matched?.subscriptionStatus || null,
        pendingPaymentReference: matched?.pendingPaymentReference || null,
      };
    });
  }, [dashboardData]);

  const metrics = dashboardData?.metrics || null;

  const rawLeads = useMemo(
    () => (Array.isArray(dashboardData?.leads) ? dashboardData.leads : []),
    [dashboardData]
  );

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rawLeads.filter((lead) => {
      const matchesService =
        serviceFilter === "all" || lead.service === serviceFilter;
      const matchesProvider =
        providerFilter === "all" || lead.assignedProvider === providerFilter;
      const matchesQuery =
        !q ||
        String(lead.leadId || "").toLowerCase().includes(q) ||
        String(lead.customerName || "").toLowerCase().includes(q) ||
        String(lead.mobile || "").toLowerCase().includes(q) ||
        String(lead.city || "").toLowerCase().includes(q) ||
        String(lead.description || "").toLowerCase().includes(q);

      return matchesService && matchesProvider && matchesQuery;
    });
  }, [rawLeads, searchQuery, serviceFilter, providerFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedLeads = filteredLeads.slice(startIndex, startIndex + PAGE_SIZE);

  function handleResetFilters() {
    setSearchQuery("");
    setServiceFilter("all");
    setProviderFilter("all");
    setCurrentPage(1);
  }

  const columns = [
    {
      key: "leadId",
      label: "Lead ID",
      cellClassName: "font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap",
    },
    {
      key: "customerName",
      label: "Customer",
      cellClassName: "font-title text-title-md text-light-on-surface whitespace-nowrap",
    },
    {
      key: "mobile",
      label: "Mobile",
      cellClassName:
        "font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap",
    },
    {
      key: "city",
      label: "City",
      cellClassName: "whitespace-nowrap",
    },
    {
      key: "service",
      label: "Service",
      cellClassName: "whitespace-nowrap",
    },
    {
      key: "description",
      label: "Description",
      cellClassName: "font-body text-body-sm text-light-on-surface-variant min-w-[200px] max-w-xs",
    },
    {
      key: "assignedProvider",
      label: "Assigned Provider",
      cellClassName: "whitespace-nowrap",
    },
    {
      key: "receivedDate",
      label: "Received Date",
      cellClassName:
        "font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* Page Header + Auto-sync Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Provider Dashboard
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Unique customer enquiry counts, individual provider assignments, monthly
            quotas, and subscription status across all 8 providers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant min-h-[38px]">
            <span
              className={`w-2 h-2 rounded-full ${apiError ? "bg-warning" : "bg-success"}`}
              aria-hidden="true"
            />
            <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
              Auto-sync &middot; 3s
            </span>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => loadDashboard({ showInitialLoader: false })}
            className="min-h-[38px] px-3 py-1.5 text-label-md"
            icon="refresh"
          >
            <span className="tabular-nums">{lastSyncedAt}</span>
          </Button>
        </div>
      </div>

      {/* Honest Backend Integration Status Banner */}
      {apiError ? (
        <div
          role="status"
          className="bg-warning-container border border-warning rounded-md p-4 flex items-start gap-3"
        >
          <span
            className="material-symbols-outlined text-[20px] text-on-warning-container mt-0.5 shrink-0"
            aria-hidden="true"
          >
            info
          </span>
          <div className="flex-1 flex flex-col gap-1 min-w-0">
            <h2 className="font-title text-title-md text-on-warning-container">
              Backend integration pending
            </h2>
            <p className="font-body text-body-sm text-on-warning-container break-words">
              {apiError}
            </p>
          </div>
        </div>
      ) : null}

      {subscriptionNotice ? (
        <div
          role="status"
          className={`${
            subscriptionNotice.type === "error"
              ? "bg-light-error-container border-light-error text-light-on-error-container"
              : "bg-info-container border-info text-on-info-container"
          } border rounded-md p-4 flex items-start justify-between gap-3`}
        >
          <p className="font-body text-body-sm break-words">
            {subscriptionNotice.message}
          </p>
          <button
            type="button"
            onClick={() => setSubscriptionNotice(null)}
            aria-label="Dismiss notification"
            className="shrink-0 font-label text-label-sm underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Summary KPI Cards */}
      <section
        aria-label="Lead summary metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
      >
        <Card className="flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Total Enquiries
            </h2>
            <span
              className="material-symbols-outlined text-[18px] text-light-primary"
              aria-hidden="true"
            >
              inbox
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">
              {typeof metrics?.totalEnquiries === "number"
                ? metrics.totalEnquiries
                : "—"}
            </p>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Unique enquiries
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Allocated Enquiries
            </h2>
            <span
              className="material-symbols-outlined text-[18px] text-success"
              aria-hidden="true"
            >
              check_circle
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">
              {typeof metrics?.allocatedEnquiries === "number"
                ? metrics.allocatedEnquiries
                : "—"}
            </p>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {typeof metrics?.totalAssignments === "number"
                ? `${metrics.totalAssignments} assignments`
                : "Provider assignments"}
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Pending Enquiries
            </h2>
            <span
              className="material-symbols-outlined text-[18px] text-warning"
              aria-hidden="true"
            >
              schedule
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">
              {typeof metrics?.pendingEnquiries === "number"
                ? metrics.pendingEnquiries
                : "—"}
            </p>
            <span className="font-body text-body-sm text-warning">
              Awaiting quota
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Available Quota
            </h2>
            <span
              className="material-symbols-outlined text-[18px] text-light-primary"
              aria-hidden="true"
            >
              donut_large
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">
              {typeof metrics?.availableQuota === "number"
                ? metrics.availableQuota
                : "—"}
            </p>
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              of 80 monthly
            </span>
          </div>
        </Card>
      </section>

      {/* All 8 Providers Grid */}
      <section aria-label="Providers overview" className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Providers (8)
          </h2>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Monthly quota: 10 leads per provider
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          {providers.map((provider) => {
            const hasLiveCount = typeof provider.receivedCount === "number";
            const remaining = hasLiveCount
              ? Math.max(0, provider.monthlyQuota - provider.receivedCount)
              : null;
            const pct = hasLiveCount
              ? Math.min(
                  100,
                  Math.round((provider.receivedCount / provider.monthlyQuota) * 100)
                )
              : 0;

            const statusBadgeVariant =
              provider.active === null
                ? "info"
                : provider.active
                  ? remaining === 0
                    ? "warning"
                    : "success"
                  : "error";

            const statusLabel =
              provider.active === null
                ? "Pending API"
                : provider.active
                  ? remaining === 0
                    ? "Quota Full"
                    : "Active"
                  : "Inactive";

            return (
              <Card
                key={provider.id}
                className="h-full p-4 flex flex-col justify-between gap-4"
              >
                <header className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1 min-w-0">
                    <h3 className="font-title text-title-md text-light-on-surface">
                      {provider.name}
                    </h3>
                    <div className="flex flex-wrap gap-1">
                      {provider.services.map((service) => (
                        <span
                          key={service}
                          className="px-2 py-0.5 rounded bg-light-surface-container text-light-on-surface-variant font-label text-label-sm"
                        >
                          {service}
                        </span>
                      ))}
                    </div>
                  </div>
                  <StatusBadge variant={statusBadgeVariant} className="shrink-0">
                    {statusLabel}
                  </StatusBadge>
                </header>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Monthly Quota
                    </span>
                    <span className="font-label text-label-md text-light-on-surface tabular-nums">
                      {hasLiveCount
                        ? `${provider.receivedCount}/${provider.monthlyQuota} (${remaining} left)`
                        : `— / ${provider.monthlyQuota}`}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        remaining === 0 ? "bg-warning" : "bg-light-primary-container"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {provider.pendingPaymentReference ? (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                        {provider.pendingPaymentReference}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          navigator.clipboard?.writeText(provider.pendingPaymentReference)
                        }
                        aria-label={`Copy payment reference ${provider.pendingPaymentReference}`}
                        className="shrink-0 font-label text-label-sm text-light-primary hover:underline"
                      >
                        Copy
                      </button>
                    </div>
                  ) : null}
                </div>

                <footer className="flex items-center justify-between pt-3 border-t border-light-outline-variant gap-2">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    {provider.subscriptionStatus || "Unverified"}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={subscribingId === provider.id}
                    onClick={() => handleSubscribe(provider.id)}
                    className="min-h-[36px] px-2.5 py-1 text-label-sm"
                  >
                    {subscribingId === provider.id ? "Requesting..." : "Subscribe"}
                  </Button>
                </footer>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Received Leads Table Section */}
      <section aria-label="Lead distribution records" className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Received Leads
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <InputField
              id="dashboard-lead-search"
              type="search"
              icon="search"
              placeholder="Search ID, customer, mobile, city..."
              aria-label="Search leads"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-64"
            />

            <SelectField
              id="dashboard-service-filter"
              aria-label="Filter by service"
              options={SERVICE_FILTER_OPTIONS}
              value={serviceFilter}
              onChange={(e) => {
                setServiceFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-40"
            />

            <SelectField
              id="dashboard-provider-filter"
              aria-label="Filter by provider"
              options={PROVIDER_FILTER_OPTIONS}
              value={providerFilter}
              onChange={(e) => {
                setProviderFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-44"
            />
          </div>
        </div>

        {isLoading ? (
          <Card className="py-12 flex items-center justify-center">
            <LoadingSpinner size="md" label="Loading dashboard data..." />
          </Card>
        ) : (
          <DataTable
            columns={columns}
            rows={paginatedLeads}
            emptyMessage={
              apiError
                ? "Lead records will appear here once GET /api/dashboard is implemented."
                : "No matching leads found. Try clearing your search or filters."
            }
            footer={
              <>
                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {filteredLeads.length === 0
                    ? "Showing 0 leads"
                    : `Showing ${startIndex + 1}–${Math.min(
                        startIndex + PAGE_SIZE,
                        filteredLeads.length
                      )} of ${filteredLeads.length} leads`}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {(searchQuery ||
                    serviceFilter !== "all" ||
                    providerFilter !== "all") && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleResetFilters}
                      className="min-h-[36px] px-3 py-1.5 text-label-md"
                    >
                      Reset
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="min-h-[36px] px-3 py-1.5 text-label-md"
                  >
                    Previous
                  </Button>
                  <span className="px-2 font-label text-label-md text-light-on-surface-variant tabular-nums">
                    Page {safePage} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    className="min-h-[36px] px-3 py-1.5 text-label-md"
                  >
                    Next
                  </Button>
                </div>
              </>
            }
          />
        )}
      </section>
    </div>
  );
}
