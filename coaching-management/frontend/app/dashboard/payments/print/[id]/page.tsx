"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface PaymentPrintData {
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
    student?: {
      fullName: string;
      schoolCollege?: string;
    };
    course?: { name: string };
    academicBatch?: { name: string };
  };
  approval?: {
    reviewedAt: string;
    reviewedByName: string;
  } | null;
}

interface PaymentResponse {
  success?: boolean;
  data?: { payment?: PaymentPrintData };
  error?: { message?: string };
}

function formatAmount(value: number | string) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `৳${amount.toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`
    : "—";
}

function formatDate(value: string | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function PaymentPrintPage({
  params,
}: {
  params: { id: string };
}) {
  const [payment, setPayment] = useState<PaymentPrintData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadPayment = async () => {
      try {
        setLoading(true);
        setError("");
        const token = localStorage.getItem("token") || "";
        const response = await fetch(
          `${API_URL}/payments/${encodeURIComponent(params.id)}`,
          {
            signal: controller.signal,
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );
        const text = await response.text();
        let result: PaymentResponse | null = null;
        try {
          result = text ? (JSON.parse(text) as PaymentResponse) : null;
        } catch {
          result = null;
        }

        if (!response.ok || result?.success === false) {
          throw new Error(
            result?.error?.message || `Could not load payment (${response.status}).`
          );
        }

        const loadedPayment = result?.data?.payment;
        if (!loadedPayment) {
          throw new Error("Payment details were not returned by the server.");
        }
        if (loadedPayment.status !== "APPROVED") {
          throw new Error("Only approved payments can be printed.");
        }

        if (!controller.signal.aborted) setPayment(loadedPayment);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load payment details."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadPayment();
    return () => controller.abort();
  }, [params.id]);

  return (
    <div className="min-h-screen bg-[#10151d] px-4 py-8 text-[#dfe2e8]">
      <style jsx global>{`
        @page {
          size: A4 portrait;
          margin: 0;
        }

        @media print {
          body * {
            visibility: hidden !important;
          }

          #payment-print,
          #payment-print * {
            visibility: visible !important;
          }

          #payment-print {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 !important;
            padding: 16mm !important;
            border: 0 !important;
            box-shadow: none !important;
          }

          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="no-print mx-auto mb-5 flex max-w-[210mm] items-center justify-between gap-3">
        <Link
          href="/dashboard/approvals"
          className="inline-flex items-center gap-2 text-[13px] text-[#b8bcc7] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to approvals
        </Link>
        <Button
          type="button"
          onClick={() => window.print()}
          disabled={!payment || loading}
          className="bg-[#5b52e8] text-white hover:bg-[#4c43d2]"
        >
          <Printer className="mr-2 h-4 w-4" />
          Print page
        </Button>
      </div>

      {loading ? (
        <div className="flex min-h-48 items-center justify-center text-[13px] text-[#858b96]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#5b52e8]" />
          Loading approved payment...
        </div>
      ) : error ? (
        <div className="mx-auto max-w-[210mm] rounded-lg border border-rose-500/20 bg-rose-500/10 p-5 text-[13px] text-rose-300">
          {error}
        </div>
      ) : payment ? (
        <main
          id="payment-print"
          className="mx-auto min-h-[297mm] max-w-[210mm] border border-[#d1d5db] bg-white p-8 text-[#111827] shadow-xl sm:p-12"
        >
          <header className="border-b-2 border-[#5b52e8] pb-5 text-center">
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#5b52e8]">
              Britto Academic
            </p>
            <h1 className="mt-2 text-[24px] font-bold">
              Student Payment Approval
            </h1>
            <p className="mt-1 text-[12px] text-[#6b7280]">
              Approved payment record
            </p>
          </header>

          <section className="mt-7">
            <h2 className="mb-3 text-[14px] font-semibold uppercase tracking-wide text-[#374151]">
              Student information
            </h2>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-4 rounded-lg border border-[#d1d5db] p-5 text-[13px]">
              <div className="col-span-2">
                <dt className="text-[11px] text-[#6b7280]">Student name</dt>
                <dd className="mt-1 text-[16px] font-semibold">
                  {payment.enrollment?.student?.fullName || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#6b7280]">Roll</dt>
                <dd className="mt-1 font-medium">{payment.roll}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#6b7280]">Academic batch</dt>
                <dd className="mt-1 font-medium">
                  {payment.enrollment?.academicBatch?.name || "—"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] text-[#6b7280]">Course</dt>
                <dd className="mt-1 font-medium">
                  {payment.enrollment?.course?.name || "—"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="mt-7">
            <h2 className="mb-3 text-[14px] font-semibold uppercase tracking-wide text-[#374151]">
              Payment information
            </h2>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-4 rounded-lg border border-[#d1d5db] p-5 text-[13px]">
              <div>
                <dt className="text-[11px] text-[#6b7280]">Payment token</dt>
                <dd className="mt-1 font-mono font-semibold">
                  {payment.paymentReference}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#6b7280]">Status</dt>
                <dd className="mt-1 font-semibold text-emerald-700">
                  {payment.status}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#6b7280]">Amount paid</dt>
                <dd className="mt-1 text-[15px] font-semibold">
                  {formatAmount(payment.amountReceived)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#6b7280]">Remaining balance</dt>
                <dd className="mt-1 font-medium">
                  {formatAmount(payment.remainingBalance)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#6b7280]">Payment method</dt>
                <dd className="mt-1 font-medium">{payment.paymentMethod}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#6b7280]">Transaction reference</dt>
                <dd className="mt-1 font-medium">
                  {payment.transactionReference || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#6b7280]">Payment date</dt>
                <dd className="mt-1 font-medium">
                  {formatDate(payment.paymentDate)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#6b7280]">Approved date</dt>
                <dd className="mt-1 font-medium">
                  {formatDate(payment.approval?.reviewedAt)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] text-[#6b7280]">Approved by</dt>
                <dd className="mt-1 font-medium">
                  {payment.approval?.reviewedByName || "—"}
                </dd>
              </div>
            </dl>
          </section>

          {payment.remarks && (
            <section className="mt-7">
              <h2 className="mb-2 text-[14px] font-semibold uppercase tracking-wide text-[#374151]">
                Remarks
              </h2>
              <p className="rounded-lg border border-[#d1d5db] p-4 text-[13px]">
                {payment.remarks}
              </p>
            </section>
          )}

          <footer className="mt-16 grid grid-cols-2 gap-10 text-center text-[11px] text-[#4b5563]">
            <div className="border-t border-[#6b7280] pt-2">
              Student / Guardian signature
            </div>
            <div className="border-t border-[#6b7280] pt-2">
              Authorized signature
            </div>
          </footer>
        </main>
      ) : null}
    </div>
  );
}
