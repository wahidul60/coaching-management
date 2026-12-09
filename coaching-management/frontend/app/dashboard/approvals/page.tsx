"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type ReviewStatus = "APPROVED" | "REJECTED";

interface Payment {
  id: string;
  paymentReference: string;
  roll: string;
  amountReceived: number | string;
  remainingBalance: number | string;
  paymentMethod: string;
  transactionReference: string | null;
  paymentDate: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  remarks: string | null;
  enrollment?: {
    student?: { fullName: string };
    course?: { name: string };
  };
}

interface ApiResponse<T> {
  success?: boolean;
  data?: T;
  error?: {
    message?: string;
    details?: { message?: string; field?: string }[];
  };
  message?: string;
}

interface PendingApprovalsData {
  approvals: Payment[];
  pendingCount: number;
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
  };
}

const inputClass =
  "border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d] [color-scheme:dark]";
const labelClass = "text-[12px] text-[#c3c7cf]";
const APPROVALS_PAGE_SIZE = 20;

function formatAmount(value: number | string) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `৳${amount.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : "—";
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

async function apiRequest<T>(path: string, options: RequestInit = {}) {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const text = await response.text();
  let result: ApiResponse<T> | null = null;
  try {
    result = text ? (JSON.parse(text) as ApiResponse<T>) : null;
  } catch {
    result = null;
  }

  if (!response.ok || result?.success === false) {
    const details = result?.error?.details
      ?.map((detail) => detail.message || detail.field)
      .filter(Boolean)
      .join(" ");
    throw new Error(
      details ||
        result?.error?.message ||
        result?.message ||
        `Request failed (${response.status})`
    );
  }

  return result;
}

export default function ApprovalsPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [payment, setPayment] = useState<Payment | null>(null);
  const [approvals, setApprovals] = useState<Payment[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [approvalPage, setApprovalPage] = useState(1);
  const [approvalTotalPages, setApprovalTotalPages] = useState(1);
  const [loadingApprovals, setLoadingApprovals] = useState(true);
  const [lookupError, setLookupError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>("APPROVED");
  const [rejectionReason, setRejectionReason] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);

  const loadPendingApprovals = useCallback(async (page: number) => {
    try {
      setLoadingApprovals(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(APPROVALS_PAGE_SIZE),
      });
      const result = await apiRequest<PendingApprovalsData>(
        `/approvals?${params.toString()}`
      );
      const data = result?.data;
      if (!data) throw new Error("Approval list response is empty.");

      setApprovals(data.approvals);
      setPendingCount(data.pendingCount);
      setApprovalPage(data.pagination.page);
      setApprovalTotalPages(data.pagination.totalPages);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load pending approvals."));
      setApprovals([]);
    } finally {
      setLoadingApprovals(false);
    }
  }, []);

  useEffect(() => {
    loadPendingApprovals(1);
  }, [loadPendingApprovals]);

  const handleLookup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(token)) {
      setLookupError("Enter the 6-digit token shown when the payment was recorded.");
      setPayment(null);
      return;
    }

    try {
      setLoading(true);
      setLookupError("");
      setPayment(null);
      const result = await apiRequest<{ payment?: Payment }>(
        `/approvals/${encodeURIComponent(token)}`
      );
      const match = result?.data?.payment;
      if (!match) {
        setLookupError("No pending payment was found for this token.");
        return;
      }
      setPayment(match);
    } catch (error) {
      setLookupError(errorMessage(error, "Could not find the payment."));
    } finally {
      setLoading(false);
    }
  };

  const openReview = (status: ReviewStatus) => {
    setReviewStatus(status);
    setRejectionReason("");
    setReviewOpen(true);
  };

  const handleReview = async () => {
    if (!payment || saving) return;
    if (reviewStatus === "REJECTED" && !rejectionReason.trim()) {
      toast.error("A rejection reason is required.");
      return;
    }

    try {
      setSaving(true);
      await apiRequest(
        `/approvals/${encodeURIComponent(payment.paymentReference)}/review`,
        {
          method: "POST",
          body: JSON.stringify({
            status: reviewStatus,
            ...(reviewStatus === "REJECTED"
              ? { rejectionReason: rejectionReason.trim() }
              : {}),
          }),
        }
      );
      toast.success(`Payment ${reviewStatus.toLowerCase()}.`);
      setReviewOpen(false);
      window.dispatchEvent(new Event("approval-count-updated"));
      if (reviewStatus === "APPROVED") {
        router.push(`/dashboard/payments/print/${encodeURIComponent(payment.id)}`);
        return;
      }
      setPayment(null);
      setLookupError("Payment rejected.");
      await loadPendingApprovals(1);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to review payment."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[900px] space-y-6">
      <div>
        <h1 className="text-[18px] font-bold text-[#dfe2e8]">Payment approvals</h1>
        <p className="mt-1 text-[13px] text-[#858b96]">
          Search for a pending payment using the 6-digit token provided when it
          was recorded.
        </p>
      </div>

      <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-5 shadow-lg shadow-black/10 md:p-6">
        <form onSubmit={handleLookup} className="space-y-3">
          <Label htmlFor="approval-token" className={labelClass}>
            Payment token
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="approval-token"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={token}
              onChange={(event) =>
                setToken(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Enter 6 digits"
              className={`${inputClass} font-mono tracking-[0.2em] sm:max-w-xs`}
            />
            <Button
              type="submit"
              disabled={loading || token.length !== 6}
              className="bg-[#5b52e8] text-white hover:bg-[#4c43d2]"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              Find payment
            </Button>
          </div>
          {lookupError && (
            <p className="text-[12px] text-rose-400" role="status">
              {lookupError}
            </p>
          )}
        </form>
      </section>

      <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-5 shadow-lg shadow-black/10 md:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#dfe2e8]">
              Pending payments
            </h2>
            <p className="mt-1 text-[12px] text-[#858b96]">
              {pendingCount} approval{pendingCount === 1 ? "" : "s"} pending
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Refresh pending approvals"
            onClick={() => loadPendingApprovals(approvalPage)}
            disabled={loadingApprovals}
            className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
          >
            {loadingApprovals ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </div>

        {loadingApprovals ? (
          <div className="flex min-h-32 items-center justify-center text-[13px] text-[#858b96]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#5b52e8]" />
            Loading pending payments...
          </div>
        ) : approvals.length === 0 ? (
          <div className="rounded-lg border border-[#252c36] bg-[#10151d] p-6 text-center text-[12px] text-[#858b96]">
            No payments are waiting for approval.
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {approvals.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-lg border border-[#252c36] bg-[#10151d] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[14px] font-semibold text-[#dfe2e8]">
                      Token {item.paymentReference}
                    </p>
                    <p className="mt-1 truncate text-[12px] text-[#c3c7cf]">
                      {item.enrollment?.student?.fullName || "Student"} · Roll{" "}
                      {item.roll}
                      {item.enrollment?.course?.name
                        ? ` · ${item.enrollment.course.name}`
                        : ""}
                    </p>
                    <p className="mt-1 text-[11px] text-[#858b96]">
                      {formatAmount(item.amountReceived)} · {item.paymentMethod} ·{" "}
                      {item.paymentDate
                        ? new Date(item.paymentDate).toLocaleDateString()
                        : "—"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={() => {
                      setPayment(item);
                      setToken(item.paymentReference);
                      setLookupError("");
                    }}
                    className="shrink-0 bg-[#5b52e8] text-white hover:bg-[#4c43d2]"
                  >
                    Review
                  </Button>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#252c36] pt-4">
              <p className="text-[12px] text-[#858b96]">
                Page {approvalPage} of {approvalTotalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={approvalPage <= 1 || loadingApprovals}
                  onClick={() => loadPendingApprovals(approvalPage - 1)}
                  className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    approvalPage >= approvalTotalPages || loadingApprovals
                  }
                  onClick={() => loadPendingApprovals(approvalPage + 1)}
                  className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
                >
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      {payment && (
        <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-5 shadow-lg shadow-black/10 md:p-6">
          <div className="flex flex-col gap-3 border-b border-[#252c36] pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-mono text-lg font-bold tracking-wider text-[#dfe2e8]">
                Token {payment.paymentReference}
              </p>
              <p className="mt-1 text-[13px] text-[#858b96]">
                {payment.enrollment?.student?.fullName || "Student"} · Roll{" "}
                {payment.roll}
                {payment.enrollment?.course?.name
                  ? ` · ${payment.enrollment.course.name}`
                  : ""}
              </p>
            </div>
            <span className="w-fit rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
              PENDING
            </span>
          </div>

          <dl className="grid gap-x-6 gap-y-4 py-5 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] text-[#858b96]">Amount received</dt>
              <dd className="mt-1 text-[14px] font-semibold text-emerald-400">
                {formatAmount(payment.amountReceived)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#858b96]">Remaining balance</dt>
              <dd className="mt-1 text-[13px] text-[#d8dce4]">
                {formatAmount(payment.remainingBalance)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#858b96]">Payment method</dt>
              <dd className="mt-1 text-[13px] text-[#d8dce4]">
                {payment.paymentMethod}
                {payment.transactionReference
                  ? ` · ${payment.transactionReference}`
                  : ""}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#858b96]">Payment date</dt>
              <dd className="mt-1 text-[13px] text-[#d8dce4]">
                {payment.paymentDate
                  ? new Date(payment.paymentDate).toLocaleString()
                  : "—"}
              </dd>
            </div>
            {payment.remarks && (
              <div className="sm:col-span-2">
                <dt className="text-[11px] text-[#858b96]">Remarks</dt>
                <dd className="mt-1 text-[13px] text-[#d8dce4]">
                  {payment.remarks}
                </dd>
              </div>
            )}
          </dl>

          <div className="flex flex-col justify-end gap-2 border-t border-[#252c36] pt-4 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => openReview("REJECTED")}
              className="border-rose-500/20 bg-transparent text-rose-400 hover:bg-rose-500/10"
            >
              <X className="mr-2 h-4 w-4" />
              Reject
            </Button>
            <Button
              type="button"
              onClick={() => openReview("APPROVED")}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Check className="mr-2 h-4 w-4" />
              Approve
            </Button>
          </div>
        </section>
      )}

      <Dialog
        open={reviewOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen && !saving) setReviewOpen(false);
        }}
      >
        <DialogContent className="border-[#2a3039] bg-[#151a21] text-[#dfe2e8] sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>
              {reviewStatus === "APPROVED" ? "Approve payment" : "Reject payment"}
            </DialogTitle>
            <DialogDescription className="text-[#858b96]">
              Token {payment?.paymentReference} ·{" "}
              {formatAmount(payment?.amountReceived || 0)}
            </DialogDescription>
          </DialogHeader>
          {reviewStatus === "REJECTED" && (
            <div className="space-y-1.5">
              <Label htmlFor="approval-rejection-reason" className={labelClass}>
                Rejection reason <span className="text-rose-400">*</span>
              </Label>
              <textarea
                id="approval-rejection-reason"
                maxLength={500}
                rows={3}
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                className="w-full rounded-md border border-[#323843] bg-[#10151d] px-3 py-2 text-[13px] text-[#d8dce4] focus:outline-none focus:ring-1 focus:ring-[#5b52e8]"
                placeholder="Explain why this payment is being rejected"
              />
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setReviewOpen(false)}
              className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={handleReview}
              className={
                reviewStatus === "APPROVED"
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-rose-600 text-white hover:bg-rose-700"
              }
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm {reviewStatus === "APPROVED" ? "approval" : "rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
