import * as React from "react";
import { AlertTriangle, X } from "lucide-react";

export interface WarningMessageProps {
  title: string;
  description: string;
  onClose?: () => void;
}

export function WarningMessage({
  title,
  description,
  onClose,
}: WarningMessageProps) {
  return (
    <div className="hidden items-center gap-2 rounded-lg border border-[#605728] bg-[#181b1e] px-3 py-2 text-[#d8d9d1] sm:flex">
      <AlertTriangle size={15} className="text-[#e7c851]" />
      <div>
        <p className="text-[11px] font-medium">{title}</p>
        <p className="text-[10px] text-[#92959b]">{description}</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Close warning">
        <X size={12} className="ml-4 text-[#73767b]" />
      </button>
    </div>
  );
}

