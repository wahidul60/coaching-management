"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  GraduationCap,
  Layers,
  Loader2,
  RefreshCw,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type PaymentStatus = "PENDING" | "APPROVED" | "REJECTED";

interface RecentPayment {
  id: string;
  paymentReference: string;
  roll: string;
  amountReceived: number | string;
  paymentMethod: string;
  paymentDate: string;
  status: PaymentStatus;
  enrollment?: {
    student?: { fullName: string };
    course?: { name: string };
  };
}

interface DashboardData {
  summary: {
    studentCount: number;
    activeEnrollmentCount: number;
    activeCourseCount: number;
    batchCount: number;
    pendingApprovalCount: number;
    pendingAmount: number | string;
    approvedAmount: number | string;
    totalDue: number | string;
  };
  recentPayments: RecentPayment[];
}

interface ApiResponse<T> {
  success?: boolean;
  data?: T;
  error?: { message?: string };
}

const paymentStatusClass: Record<PaymentStatus, string> = {
  PENDING: "bg-amber-500/10 text-amber-300",
  APPROVED: "bg-emerald-500/10 text-emerald-400",
  REJECTED: "bg-rose-500/10 text-rose-400",
};

function formatAmount(value: number | string) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `৳${amount.toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`
    : "—";
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadSummary = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(`${API_URL}/dashboard/summary`, {
          signal: controller.signal,
        });
        const result = (await response.json()) as ApiResponse<DashboardData>;
        if (!response.ok || result.success !== true || !result.data) {
          throw new Error(
            result.error?.message || `Request failed (${response.status})`
          );
        }
        if (!controller.signal.aborted) setData(result.data);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load dashboard summary."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadSummary();
    return () => controller.abort();
  }, [refreshKey]);

  const summary = data?.summary;
  const metrics = summary
    ? [
        {
          label: "Students",
          value: summary.studentCount.toLocaleString(),
          icon: Users,
          color: "text-sky-400",
          bg: "bg-sky-500/10",
        },
        {
          label: "Active enrollments",
          value: summary.activeEnrollmentCount.toLocaleString(),
          icon: GraduationCap,
          color: "text-violet-400",
          bg: "bg-violet-500/10",
        },
        {
          label: "Active courses",
          value: summary.activeCourseCount.toLocaleString(),
          icon: BookOpen,
          color: "text-blue-400",
          bg: "bg-blue-500/10",
        },
        {
          label: "Academic batches",
          value: summary.batchCount.toLocaleString(),
          icon: Layers,
          color: "text-fuchsia-400",
          bg: "bg-fuchsia-500/10",
        },
        {
          label: "Pending approvals",
          value: summary.pendingApprovalCount.toLocaleString(),
          icon: Clock3,
          color: "text-amber-300",
          bg: "bg-amber-500/10",
        },
        {
          label: "Pending payment amount",
          value: formatAmount(summary.pendingAmount),
          icon: Wallet,
          color: "text-orange-300",
          bg: "bg-orange-500/10",
        },
        {
          label: "Approved payments",
          value: formatAmount(summary.approvedAmount),
          icon: CheckCircle2,
          color: "text-emerald-400",
          bg: "bg-emerald-500/10",
        },
        {
          label: "Total due (active enrollments)",
          value: formatAmount(summary.totalDue),
          icon: CircleDollarSign,
          color: "text-rose-400",
          bg: "bg-rose-500/10",
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[18px] font-bold text-[#dfe2e8]">
            Dashboard overview
          </h1>
          <p className="mt-1 text-[13px] text-[#858b96]">
            Current students, enrollments, courses, and payment activity.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Refresh dashboard summary"
          onClick={() => setRefreshKey((key) => key + 1)}
          disabled={loading}
          className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
        </Button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-4 rounded-lg border border-rose-500/20 bg-rose-500/10 p-4 text-[13px] text-rose-300">
          <span>{error}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRefreshKey((key) => key + 1)}
            className="border-rose-500/30 bg-transparent text-rose-200 hover:bg-rose-500/10"
          >
            Try again
          </Button>
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {loading && !data
          ? Array.from({ length: 8 }, (_, index) => (
              <div
                key={index}
                className="h-[116px] animate-pulse rounded-xl border border-[#2a3039] bg-[#151a21]"
              />
            ))
          : metrics.map(({ label, value, icon: Icon, color, bg }) => (
              <article
                key={label}
                className="rounded-xl border border-[#2a3039] bg-[#151a21] p-4 shadow-lg shadow-black/10"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[12px] text-[#858b96]">{label}</p>
                    <p className="mt-3 text-[22px] font-bold text-[#dfe2e8]">
                      {value}
                    </p>
                  </div>
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${bg} ${color}`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                </div>
              </article>
            ))}
      </section>

      <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-5 shadow-lg shadow-black/10">
        <div className="mb-4">
          <h2 className="text-[15px] font-semibold text-[#dfe2e8]">
            Recent payments
          </h2>
          <p className="mt-1 text-[11px] text-[#858b96]">
            Latest payment submissions across all statuses.
          </p>
        </div>

        {loading && !data ? (
          <div className="flex min-h-32 items-center justify-center text-[13px] text-[#858b96]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#5b52e8]" />
            Loading payments...
          </div>
        ) : !data?.recentPayments.length ? (
          <div className="rounded-lg border border-[#252c36] bg-[#10151d] p-6 text-center text-[12px] text-[#858b96]">
            No payments have been submitted yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-[13px] text-[#d8dce4]">
              <thead className="border-b border-[#252c36] bg-[#10151d] text-[11px] uppercase text-[#858b96]">
                <tr>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Student / Roll</th>
                  <th className="p-3">Course</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252c36]">
                {data.recentPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-[#1b222c]">
                    <td className="p-3 font-medium text-[#dfe2e8]">
                      {payment.paymentReference}
                    </td>
                    <td className="p-3">
                      <div>{payment.enrollment?.student?.fullName || "—"}</div>
                      <div className="mt-1 text-[11px] text-[#858b96]">
                        {payment.roll}
                      </div>
                    </td>
                    <td className="p-3">
                      {payment.enrollment?.course?.name || "—"}
                    </td>
                    <td className="p-3">{formatAmount(payment.amountReceived)}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${paymentStatusClass[payment.status]}`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td className="p-3 text-[12px] text-[#858b96]">
                      {payment.paymentDate
                        ? new Date(payment.paymentDate).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
