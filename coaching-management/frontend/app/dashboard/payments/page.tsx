"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Plus,
  RefreshCw,
  Search,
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
const PAGE_SIZE = 20;

type PaymentStatus = "PENDING" | "APPROVED" | "REJECTED";
type PaymentMethod = "CASH" | "BKASH" | "NAGAD" | "ROCKET" | "CARD" | "BANK";

interface Payment {
  id: string;
  paymentReference: string;
  roll: string;
  amountReceived: number | string;
  remainingBalance: number | string;
  paymentMethod: PaymentMethod;
  transactionReference: string | null;
  paymentDate: string;
  status: PaymentStatus;
  remarks: string | null;
  enrollment?: {
    agreedFee: number | string;
    student?: { fullName: string };
    course?: { name: string };
  };
}

interface Enrollment {
  id: string;
  roll: string;
  agreedFee: number | string;
  student?: { fullName: string };
  course?: { name: string };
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

interface PaymentForm {
  enrollmentId: string;
  amountReceived: string;
  paymentMethod: PaymentMethod;
  transactionReference: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  remarks: string;
}

const emptyForm = (): PaymentForm => ({
  enrollmentId: "",
  amountReceived: "",
  paymentMethod: "CASH",
  transactionReference: "",
  billingPeriodStart: "",
  billingPeriodEnd: "",
  remarks: "",
});

const inputClass =
  "border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d] [color-scheme:dark]";
const selectClass =
  "h-10 w-full rounded-md border border-[#323843] bg-[#10151d] px-3 text-[13px] text-[#d8dce4] focus:outline-none focus:ring-1 focus:ring-[#5b52e8]";
const labelClass = "text-[12px] text-[#c3c7cf]";

const statusClass: Record<PaymentStatus, string> = {
  PENDING: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  APPROVED: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  REJECTED: "border-rose-500/20 bg-rose-500/10 text-rose-400",
};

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

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [enrollmentSearch, setEnrollmentSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [rollSearch, setRollSearch] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [open, setOpen] = useState(false);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [form, setForm] = useState<PaymentForm>(emptyForm());

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (statusFilter) params.set("status", statusFilter);
      if (rollSearch.trim()) params.set("roll", rollSearch.trim());

      const result = await apiRequest<{ payments?: Payment[] }>(
        `/payments?${params.toString()}`
      );
      setPayments(result?.data?.payments || []);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load payments."));
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, [page, rollSearch, statusFilter]);

  const loadEnrollments = useCallback(async (search: string, signal: AbortSignal) => {
    try {
      setLoadingEnrollments(true);
      const params = new URLSearchParams({
        status: "ACTIVE",
        limit: "200",
        search,
      });
      const result = await apiRequest<{ enrollments?: Enrollment[] }>(
        `/enrollments?${params.toString()}`,
        { signal }
      );
      if (!signal.aborted) setEnrollments(result?.data?.enrollments || []);
    } catch (error) {
      if (signal.aborted) return;
      toast.error(errorMessage(error, "Failed to load active enrollments."));
      setEnrollments([]);
    } finally {
      if (!signal.aborted) setLoadingEnrollments(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    if (!open) return;
    const search = enrollmentSearch.trim();
    if (!search) {
      setEnrollments([]);
      setLoadingEnrollments(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(
      () => loadEnrollments(search, controller.signal),
      300
    );
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [enrollmentSearch, loadEnrollments, open]);

  const openCreateDialog = () => {
    setForm(emptyForm());
    setEnrollmentSearch("");
    setCreatedToken(null);
    setOpen(true);
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setRollSearch(searchValue.trim());
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const amount = Number(form.amountReceived);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter an amount greater than zero.");
      return;
    }
    if (form.paymentMethod !== "CASH" && !form.transactionReference.trim()) {
      toast.error("Transaction reference is required for this payment method.");
      return;
    }
    if (
      form.billingPeriodStart &&
      form.billingPeriodEnd &&
      form.billingPeriodEnd < form.billingPeriodStart
    ) {
      toast.error("Billing period end date must be on or after the start date.");
      return;
    }

    try {
      setSaving(true);
      const result = await apiRequest<{ payment?: Payment }>("/payments", {
        method: "POST",
        body: JSON.stringify({
          enrollmentId: form.enrollmentId,
          amountReceived: amount,
          paymentMethod: form.paymentMethod,
          transactionReference: form.transactionReference.trim() || undefined,
          billingPeriodStart: form.billingPeriodStart || undefined,
          billingPeriodEnd: form.billingPeriodEnd || undefined,
          remarks: form.remarks.trim() || undefined,
        }),
      });
      const token = result?.data?.payment?.paymentReference;
      if (!token) {
        throw new Error("Payment was recorded, but its approval token was not returned.");
      }
      setCreatedToken(token);
      toast.success("Payment recorded successfully.");
      window.dispatchEvent(new Event("approval-count-updated"));
      setOpen(false);
      if (page === 1) {
        await loadPayments();
      } else {
        setPage(1);
      }
    } catch (error) {
      toast.error(errorMessage(error, "Failed to record payment."));
    } finally {
      setSaving(false);
    }
  };

  const hasNextPage = payments.length === PAGE_SIZE;

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[18px] font-bold text-[#dfe2e8]">Payments</h1>
          <p className="mt-1 text-[13px] text-[#858b96]">
            Record payments and review pending transactions.
          </p>
        </div>
        <Button
          onClick={openCreateDialog}
          className="bg-[#5b52e8] text-white hover:bg-[#4c43d2]"
        >
          <Plus className="mr-2 h-4 w-4" />
          Record payment
        </Button>
      </div>

      <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-4 shadow-lg shadow-black/10 md:p-5">
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777e8d]" />
              <Input
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Search by roll"
                aria-label="Search payments by roll"
                className={`${inputClass} pl-9`}
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
            >
              Search
            </Button>
          </form>

          <div className="flex items-center gap-2">
            <Label htmlFor="payment-status-filter" className="sr-only">
              Filter by status
            </Label>
            <select
              id="payment-status-filter"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              className={`${selectClass} w-full sm:w-40`}
            >
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Refresh payments"
              onClick={loadPayments}
              className="shrink-0 border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-48 items-center justify-center text-[13px] text-[#858b96]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#5b52e8]" />
            Loading payments...
          </div>
        ) : payments.length === 0 ? (
          <div className="rounded-lg border border-[#252c36] bg-[#10151d] p-8 text-center">
            <p className="text-[13px] font-medium text-[#dfe2e8]">
              No payments found
            </p>
            <p className="mt-1 text-[12px] text-[#858b96]">
              Try changing your filters or record a new payment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[13px] text-[#d8dce4]">
              <thead className="border-b border-[#252c36] bg-[#10151d] text-[11px] uppercase text-[#858b96]">
                <tr>
                  <th className="p-3">Reference / Date</th>
                  <th className="p-3">Student / Roll</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252c36]">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-[#1b222c]">
                    <td className="p-3">
                      <div className="font-medium text-[#dfe2e8]">
                        {payment.paymentReference}
                      </div>
                      <div className="mt-1 text-[11px] text-[#858b96]">
                        {payment.paymentDate
                          ? new Date(payment.paymentDate).toLocaleDateString()
                          : "—"}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="text-[#dfe2e8]">
                        {payment.enrollment?.student?.fullName || "—"}
                      </div>
                      <div className="mt-1 text-[11px] text-[#858b96]">
                        {payment.roll}
                        {payment.enrollment?.course?.name
                          ? ` · ${payment.enrollment.course.name}`
                          : ""}
                      </div>
                    </td>
                    <td className="p-3">
                      <div>{payment.paymentMethod}</div>
                      {payment.transactionReference && (
                        <div className="mt-1 max-w-36 truncate text-[11px] text-[#858b96]">
                          {payment.transactionReference}
                        </div>
                      )}
                    </td>
                    <td className="p-3 font-medium text-emerald-400">
                      {formatAmount(payment.amountReceived)}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${statusClass[payment.status]}`}
                      >
                        {payment.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-[#252c36] pt-4">
          <p className="text-[12px] text-[#858b96]">Page {page}</p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page === 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasNextPage || loading}
              onClick={() => setPage((current) => current + 1)}
              className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-[#2a3039] bg-[#151a21] text-[#dfe2e8] sm:max-w-[540px]">
          <DialogHeader>
            <DialogTitle>Record payment</DialogTitle>
            <DialogDescription className="text-[#858b96]">
              Record a payment against an active student enrollment.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="enrollment-search" className={labelClass}>
                Find active enrollment by roll{" "}
                <span className="text-rose-400">*</span>
              </Label>
              <Input
                id="enrollment-search"
                type="search"
                autoComplete="off"
                value={enrollmentSearch}
                onChange={(event) => {
                  setEnrollmentSearch(event.target.value);
                  setEnrollments([]);
                  setForm((current) => ({ ...current, enrollmentId: "" }));
                }}
                placeholder="Type student roll number"
                className={inputClass}
              />
              {loadingEnrollments ? (
                <p className="flex items-center gap-2 text-[11px] text-[#858b96]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Searching active enrollments...
                </p>
              ) : enrollmentSearch.trim() && enrollments.length === 0 ? (
                <p className="text-[11px] text-[#858b96]">
                  No active enrollment found for that roll.
                </p>
              ) : enrollments.length > 0 ? (
                <div className="max-h-44 overflow-y-auto rounded-md border border-[#323843] bg-[#10151d]">
                  {enrollments.map((enrollment) => (
                    <button
                      key={enrollment.id}
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          enrollmentId: enrollment.id,
                        }))
                      }
                      className={`flex w-full items-center justify-between gap-3 border-b border-[#252c36] px-3 py-2.5 text-left last:border-b-0 hover:bg-[#1b222c] ${
                        form.enrollmentId === enrollment.id ? "bg-[#1b222c]" : ""
                      }`}
                    >
                      <span>
                        <span className="block text-[12px] font-medium text-[#dfe2e8]">
                          {enrollment.roll} ·{" "}
                          {enrollment.student?.fullName || "Student"}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#858b96]">
                          {enrollment.course?.name || "Course"}
                        </span>
                      </span>
                      {form.enrollmentId === enrollment.id && (
                        <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-[#858b96]">
                  Enter a roll number to search active enrollments.
                </p>
              )}
              {form.enrollmentId && (
                <p className="text-[11px] text-[#858b96]">
                  Agreed fee:{" "}
                  {formatAmount(
                    enrollments.find(
                      (enrollment) => enrollment.id === form.enrollmentId
                    )?.agreedFee || 0
                  )}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="amount" className={labelClass}>
                  Amount received <span className="text-rose-400">*</span>
                </Label>
                <Input
                  id="amount"
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amountReceived}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      amountReceived: event.target.value,
                    }))
                  }
                  placeholder="0.00"
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="method" className={labelClass}>
                  Payment method <span className="text-rose-400">*</span>
                </Label>
                <select
                  id="method"
                  value={form.paymentMethod}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      paymentMethod: event.target.value as PaymentMethod,
                    }))
                  }
                  className={selectClass}
                >
                  {(["CASH", "BKASH", "NAGAD", "ROCKET", "CARD", "BANK"] as const).map(
                    (method) => (
                      <option key={method} value={method} className="bg-[#10151d]">
                        {method}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            {form.paymentMethod !== "CASH" && (
              <div className="space-y-1.5">
                <Label htmlFor="transactionReference" className={labelClass}>
                  Transaction reference{" "}
                  <span className="text-rose-400">*</span>
                </Label>
                <Input
                  id="transactionReference"
                  required
                  maxLength={100}
                  value={form.transactionReference}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      transactionReference: event.target.value,
                    }))
                  }
                  placeholder="Transaction ID"
                  className={inputClass}
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="periodStart" className={labelClass}>
                  Billing period start
                </Label>
                <Input
                  id="periodStart"
                  type="date"
                  value={form.billingPeriodStart}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      billingPeriodStart: event.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="periodEnd" className={labelClass}>
                  Billing period end
                </Label>
                <Input
                  id="periodEnd"
                  type="date"
                  value={form.billingPeriodEnd}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      billingPeriodEnd: event.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="remarks" className={labelClass}>
                Remarks
              </Label>
              <textarea
                id="remarks"
                maxLength={500}
                rows={3}
                value={form.remarks}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    remarks: event.target.value,
                  }))
                }
                className={`${selectClass} h-auto py-2`}
                placeholder="Optional notes"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving || !form.enrollmentId}
                className="bg-[#5b52e8] text-white hover:bg-[#4c43d2]"
              >
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={createdToken !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setCreatedToken(null);
        }}
      >
        <DialogContent className="border-[#2a3039] bg-[#151a21] text-[#dfe2e8] sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Payment recorded</DialogTitle>
            <DialogDescription className="text-[#858b96]">
              Share this 6-digit token with the approver to find this payment.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-between rounded-lg border border-[#323843] bg-[#10151d] px-4 py-3">
            <span className="font-mono text-2xl font-bold tracking-[0.3em] text-[#dfe2e8]">
              {createdToken}
            </span>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                if (!createdToken) return;
                try {
                  await navigator.clipboard.writeText(createdToken);
                  toast.success("Approval token copied.");
                } catch {
                  toast.error("Could not copy token. Please copy it manually.");
                }
              }}
              className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630]"
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
          </div>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => setCreatedToken(null)}
              className="bg-[#5b52e8] text-white hover:bg-[#4c43d2]"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
