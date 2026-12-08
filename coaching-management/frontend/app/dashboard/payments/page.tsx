"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

const API = "http://localhost:5000/api";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [ref, setRef] = useState("PAY-01");
  const [roll, setRoll] = useState("S-101");
  const [amount, setAmount] = useState("1000");

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token") || "";
      const res = await fetch(`${API}/payments`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setPayments(data.data?.payments || data.data || []);
    } catch {
      toast.error("Failed to load");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="max-w-[1160px] mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-lg font-bold text-[#dfe2e8]">Payments</h1>
        <Button onClick={() => setOpen(true)} className="bg-[#5b52e8] text-white"><Plus size={16}/> Record</Button>
      </div>
      <div className="border border-[#2a3039] bg-[#151a21] p-5 rounded-xl">
        <table className="w-full text-left text-[13px] text-[#d8dce4]">
          <thead>
            <tr className="border-b border-[#252c36] text-[#858b96]">
              <th className="p-3">Reference</th>
              <th className="p-3">Roll</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {payments.map(p => (
              <tr key={p.id} className="border-b border-[#252c36]">
                <td className="p-3 font-medium">{p.paymentReference}</td>
                <td className="p-3">{p.roll}</td>
                <td className="p-3 text-[#50d598]">৳{p.amountReceived}</td>
                <td className="p-3">{p.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
