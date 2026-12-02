"use client";

import { RefreshCw } from "lucide-react";

export function ReloadNote() {
  return (
    <div role="status" className="border-b border-line bg-mist">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm text-ink sm:px-6">
        <span>Bu kit hâlâ hazırlanıyor. Birkaç saniye sonra yenileyin.</span>
        <button
          type="button"
          onClick={() => location.reload()}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-navy px-3 font-semibold text-white"
        >
          <RefreshCw aria-hidden size={15} /> Yenile
        </button>
      </div>
    </div>
  );
}
