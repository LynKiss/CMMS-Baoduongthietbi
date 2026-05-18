"use client";

import { FormEvent, useState } from "react";
import { AssetRecord } from "@/lib/console-types";

type AssetFormValues = {
  assetCode: string;
  name: string;
  serialNumber: string;
  equipmentType: string;
  location: string;
  manufacturer: string;
  model: string;
  installedAt: string;
  status: AssetRecord["status"];
  runHours: string;
  criticalityScore: string;
  replacementCost: string;
  notes: string;
};

type AssetFormModalProps = {
  open: boolean;
  asset?: AssetRecord | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
};

const emptyForm: AssetFormValues = {
  assetCode: "",
  name: "",
  serialNumber: "",
  equipmentType: "",
  location: "",
  manufacturer: "",
  model: "",
  installedAt: "",
  status: "ACTIVE",
  runHours: "0",
  criticalityScore: "1",
  replacementCost: "",
  notes: "",
};

const buildFormState = (asset?: AssetRecord | null): AssetFormValues => {
  if (!asset) {
    return emptyForm;
  }

  return {
    assetCode: asset.assetCode ?? "",
    name: asset.name ?? "",
    serialNumber: asset.serialNumber ?? "",
    equipmentType: asset.equipmentType ?? "",
    location: asset.location ?? "",
    manufacturer: asset.manufacturer ?? "",
    model: asset.model ?? "",
    installedAt: asset.installedAt ?? "",
    status: asset.status ?? "ACTIVE",
    runHours: String(asset.runHours ?? 0),
    criticalityScore: String(asset.criticalityScore ?? 1),
    replacementCost: asset.replacementCost ?? "",
    notes: asset.notes ?? "",
  };
};

export function AssetFormModal({ open, asset, loading, onClose, onSubmit }: AssetFormModalProps) {
  const [form, setForm] = useState<AssetFormValues>(() => buildFormState(asset));

  if (!open) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    await onSubmit({
      assetCode: form.assetCode.trim(),
      name: form.name.trim(),
      serialNumber: form.serialNumber.trim() || null,
      equipmentType: form.equipmentType.trim(),
      location: form.location.trim(),
      manufacturer: form.manufacturer.trim() || null,
      model: form.model.trim() || null,
      installedAt: form.installedAt,
      status: form.status,
      runHours: Number(form.runHours),
      criticalityScore: Number(form.criticalityScore),
      replacementCost: form.replacementCost.trim() || null,
      notes: form.notes.trim() || null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(3,10,20,0.65)] p-5">
      <div className="w-full max-w-3xl rounded-[2rem] border border-[#193454] bg-[#0d1a2d] p-7 text-[#e8f1ff] shadow-[0_40px_120px_rgba(2,8,23,0.55)]">
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="font-mono text-sm uppercase tracking-[0.2em] text-[#7db6ff]">
              {asset ? "Edit Asset" : "Create Asset"}
            </p>
            <h3 className="mt-3 text-3xl font-black">
              {asset ? "Update asset information" : "Register a new asset"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#27456b] px-4 py-2 text-sm font-semibold text-[#bcd2f2]"
          >
            Close
          </button>
        </div>

        <form className="mt-8 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <Field label="Asset Code" value={form.assetCode} onChange={(value) => setForm((current) => ({ ...current, assetCode: value }))} required />
          <Field label="Asset Name" value={form.name} onChange={(value) => setForm((current) => ({ ...current, name: value }))} required />
          <Field label="Serial Number" value={form.serialNumber} onChange={(value) => setForm((current) => ({ ...current, serialNumber: value }))} />
          <Field label="Equipment Type" value={form.equipmentType} onChange={(value) => setForm((current) => ({ ...current, equipmentType: value }))} required />
          <Field label="Location" value={form.location} onChange={(value) => setForm((current) => ({ ...current, location: value }))} required />
          <Field label="Manufacturer" value={form.manufacturer} onChange={(value) => setForm((current) => ({ ...current, manufacturer: value }))} />
          <Field label="Model" value={form.model} onChange={(value) => setForm((current) => ({ ...current, model: value }))} />
          <Field label="Installed Date" type="date" value={form.installedAt} onChange={(value) => setForm((current) => ({ ...current, installedAt: value }))} required />
          <Field label="Run Hours" type="number" value={form.runHours} onChange={(value) => setForm((current) => ({ ...current, runHours: value }))} required />
          <Field label="Criticality Score" type="number" value={form.criticalityScore} onChange={(value) => setForm((current) => ({ ...current, criticalityScore: value }))} required />
          <Field label="Replacement Cost" value={form.replacementCost} onChange={(value) => setForm((current) => ({ ...current, replacementCost: value }))} />
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[#d9e8ff]">Status</span>
            <select
              value={form.status}
              onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as AssetRecord["status"] }))}
              className="w-full rounded-[1rem] border border-[#27456b] bg-[#10213b] px-4 py-3 text-[#e8f1ff] outline-none"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="IN_MAINTENANCE">IN_MAINTENANCE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </label>
          <label className="block md:col-span-2">
            <span className="mb-2 block text-sm font-semibold text-[#d9e8ff]">Notes</span>
            <textarea
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              className="min-h-28 w-full rounded-[1rem] border border-[#27456b] bg-[#10213b] px-4 py-3 text-[#e8f1ff] outline-none"
            />
          </label>
          <div className="md:col-span-2 flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#27456b] px-5 py-3 text-sm font-semibold text-[#bcd2f2]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-[#3b82f6] px-5 py-3 text-sm font-bold text-white disabled:opacity-70"
            >
              {loading ? "Saving..." : asset ? "Save Changes" : "Create Asset"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
};

function Field({ label, value, onChange, required = false, type = "text" }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-[#d9e8ff]">{label}</span>
      <input
        required={required}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-[1rem] border border-[#27456b] bg-[#10213b] px-4 py-3 text-[#e8f1ff] outline-none"
      />
    </label>
  );
}
