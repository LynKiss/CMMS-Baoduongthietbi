"use client";

type DeleteConfirmModalProps = {
  open: boolean;
  title: string;
  description: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
};

export function DeleteConfirmModal({
  open,
  title,
  description,
  loading,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(3,10,20,0.65)] p-5">
      <div className="w-full max-w-lg rounded-[2rem] border border-[#193454] bg-[#0d1a2d] p-7 text-[#e8f1ff] shadow-[0_40px_120px_rgba(2,8,23,0.55)]">
        <p className="font-mono text-sm uppercase tracking-[0.2em] text-[#fca5a5]">Delete Record</p>
        <h3 className="mt-3 text-3xl font-black">{title}</h3>
        <p className="mt-4 text-base leading-7 text-[#aac2e7]">{description}</p>
        <div className="mt-8 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-[#27456b] px-5 py-3 text-sm font-semibold text-[#bcd2f2]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={loading}
            className="rounded-full bg-[#dc2626] px-5 py-3 text-sm font-bold text-white disabled:opacity-70"
          >
            {loading ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
