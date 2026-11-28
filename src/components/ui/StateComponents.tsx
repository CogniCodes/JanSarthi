import React from 'react';
import { AlertCircle, CheckCircle2, Inbox, RefreshCw } from 'lucide-react';

export function LoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white border border-[#E5E7EF] rounded-2xl p-6 animate-pulse space-y-4"
        >
          <div className="h-3.5 w-1/2 bg-slate-200 rounded" />
          <div className="h-5 w-4/5 bg-slate-200 rounded" />
          <div className="space-y-2">
            <div className="h-3.5 w-full bg-slate-100 rounded" />
            <div className="h-3.5 w-3/4 bg-slate-100 rounded" />
          </div>
          <div className="pt-2 flex gap-3">
            <div className="h-9 flex-1 bg-slate-100 rounded-lg" />
            <div className="h-9 flex-1 bg-slate-200 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white border border-[#E5E7EF] rounded-2xl p-10 text-center max-w-xl mx-auto">
      <div className="w-12 h-12 rounded-full bg-[#22256F]/8 text-[#22256F] flex items-center justify-center mx-auto mb-4">
        <Inbox className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-[#252A42] mb-2">{title}</h3>
      <p className="text-sm text-[#68718A] leading-relaxed mb-6">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-5 py-2.5 bg-[#22256F] text-white text-sm font-semibold rounded-xl hover:bg-[#171B54] whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load information',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="bg-red-50/70 border border-red-200 rounded-2xl p-8 text-center max-w-xl mx-auto"
    >
      <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto mb-4">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-red-900 mb-2">{title}</h3>
      <p className="text-sm text-red-800/90 leading-relaxed mb-6">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-700 text-white text-sm font-semibold rounded-xl hover:bg-red-800 whitespace-nowrap"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      )}
    </div>
  );
}

export function SuccessState({
  title,
  description,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
}: {
  title: string;
  description: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}) {
  return (
    <div className="bg-white border border-[#16834B]/25 rounded-2xl p-8 md:p-10 text-center max-w-2xl mx-auto shadow-sm">
      <div className="w-16 h-16 rounded-full bg-[#16834B]/12 text-[#16834B] flex items-center justify-center mx-auto mb-5">
        <CheckCircle2 className="w-9 h-9" />
      </div>
      <h2 className="text-2xl font-extrabold text-[#22256F] mb-3">{title}</h2>
      <p className="text-[15px] text-[#68718A] leading-relaxed mb-8">{description}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {primaryActionLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-6 py-3 bg-[#22256F] text-white text-sm font-semibold rounded-xl hover:bg-[#171B54] whitespace-nowrap"
          >
            {primaryActionLabel}
          </button>
        )}
        {secondaryActionLabel && onSecondaryAction && (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="px-6 py-3 bg-white border border-[#E5E7EF] text-[#252A42] text-sm font-semibold rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            {secondaryActionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B54]/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-white rounded-2xl border border-[#E5E7EF] shadow-xl max-w-md w-full p-6">
        <h3 id="confirm-dialog-title" className="text-lg font-bold text-[#252A42] mb-2">
          {title}
        </h3>
        <p className="text-sm text-[#68718A] leading-relaxed mb-6">{description}</p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2.5 text-sm font-semibold text-[#252A42] bg-white border border-[#E5E7EF] rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2.5 text-sm font-semibold text-white rounded-xl whitespace-nowrap disabled:opacity-60 ${
              destructive
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#22256F] hover:bg-[#171B54]'
            }`}
          >
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
