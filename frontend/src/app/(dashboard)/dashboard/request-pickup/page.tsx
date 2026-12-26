'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2, Upload, ArrowLeft, ArrowRight } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch, uploadImage } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { Area, Category } from '@/lib/types';
import { formatCurrency, TIME_SLOTS } from '@/lib/format';

interface SelectedItem {
  categoryId: string;
  name: string;
  pricePerKg: number;
  estimatedWeightKg: number;
  itemDescription: string;
  wasteImage: string;
}

export default function RequestPickupPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selected, setSelected] = useState<Record<string, SelectedItem>>({});
  const [pickup, setPickup] = useState({
    areaId: '',
    pickupAddress: '',
    preferredPickupDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    preferredTimeSlot: TIME_SLOTS[1],
    instructions: '',
  });

  useEffect(() => {
    Promise.all([
      apiFetch<{ success: boolean; data: Category[] }>('/api/public/categories'),
      apiFetch<{ success: boolean; data: Area[] }>('/api/public/areas'),
    ])
      .then(([catRes, areaRes]) => {
        setCategories(catRes.data);
        setAreas(areaRes.data);
        if (areaRes.data.length > 0) {
          setPickup((p) => ({ ...p, areaId: areaRes.data[0]._id }));
        }
      })
      .catch(() => showToast('Failed to load categories or areas.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const toggleCategory = (cat: Category) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[cat._id]) {
        delete next[cat._id];
      } else {
        next[cat._id] = {
          categoryId: cat._id,
          name: cat.name,
          pricePerKg: cat.pricePerKg,
          estimatedWeightKg: 5,
          itemDescription: '',
          wasteImage: '',
        };
      }
      return next;
    });
  };

  const selectedList = Object.values(selected);
  const estimatedTotal = selectedList.reduce(
    (sum, item) => sum + Number(item.estimatedWeightKg || 0) * item.pricePerKg,
    0
  );
  const estimatedKg = selectedList.reduce(
    (sum, item) => sum + Number(item.estimatedWeightKg || 0),
    0
  );
  const selectedArea = areas.find((a) => a._id === pickup.areaId);

  const handleUpload = async (categoryId: string, file?: File) => {
    if (!file) return;
    try {
      const url = await uploadImage(file, 'ecoloop-waste');
      setSelected((prev) => ({
        ...prev,
        [categoryId]: { ...prev[categoryId], wasteImage: url },
      }));
      showToast('Waste image uploaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await apiFetch<{ success: boolean; data: { _id: string; requestNumber: string } }>(
        '/api/customer/requests',
        {
          method: 'POST',
          body: JSON.stringify({
            items: selectedList.map((i) => ({
              categoryId: i.categoryId,
              estimatedWeightKg: Number(i.estimatedWeightKg),
              itemDescription: i.itemDescription,
              wasteImage: i.wasteImage,
            })),
            areaId: pickup.areaId,
            pickupAddress: pickup.pickupAddress,
            preferredPickupDate: pickup.preferredPickupDate,
            preferredTimeSlot: pickup.preferredTimeSlot,
            instructions: pickup.instructions,
          }),
        }
      );
      showToast(`Request ${res.data.requestNumber} submitted!`, 'success');
      router.push(`/dashboard/requests/${res.data._id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell allowedRole="customer">
      <div className="w-full space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#15221b]">
            Request Waste Pickup
          </h1>
          <p className="text-sm text-[#58695f]">
            Select waste categories, enter estimated weights, and choose your preferred pickup slot.
          </p>
        </div>

        {/* Stepper */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['1. Categories', '2. Quantities', '3. Pickup Info', '4. Review & Submit'].map(
            (label, i) => {
              const s = i + 1;
              const active = step === s;
              const done = step > s;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                    active
                      ? 'bg-[#1c4e36] text-white'
                      : done
                        ? 'bg-[#e6f0ea] text-[#1c4e36]'
                        : 'bg-white border border-[#dfe5db] text-[#58695f]'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                  {label}
                </div>
              );
            }
          )}
        </div>

        {loading ? (
          <div className="card p-10 text-center text-sm text-[#58695f]">Loading categories...</div>
        ) : (
          <div className="card p-6 space-y-6">
            {step === 1 && (
              <>
                <h2 className="text-lg font-semibold text-[#15221b]">
                  Select one or more waste categories
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((cat) => {
                    const isSelected = Boolean(selected[cat._id]);
                    return (
                      <button
                        key={cat._id}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`rounded-2xl border p-3 text-left transition-all ${
                          isSelected
                            ? 'border-[#1c4e36] bg-[#e6f0ea]/60 ring-2 ring-[#1c4e36]/20'
                            : 'border-[#dfe5db] bg-white hover:border-[#b7cbbd]'
                        }`}
                      >
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="h-28 w-full rounded-xl object-cover mb-3"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[#15221b]">{cat.name}</span>
                          <span className="text-xs font-semibold text-[#1c4e36]">
                            {formatCurrency(cat.pricePerKg)}/kg
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={selectedList.length === 0}
                    onClick={() => setStep(2)}
                    className="btn-primary"
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="text-lg font-semibold text-[#15221b]">
                  Enter estimated waste weight (kg)
                </h2>
                <div className="space-y-4">
                  {selectedList.map((item) => (
                    <div
                      key={item.categoryId}
                      className="rounded-xl border border-[#dfe5db] p-4 grid grid-cols-1 gap-4 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-4">
                        <p className="font-semibold text-[#15221b]">{item.name}</p>
                        <p className="text-xs text-[#58695f]">
                          Unit rate: {formatCurrency(item.pricePerKg)} / kg
                        </p>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="label">Est. Weight (kg)</label>
                        <input
                          type="number"
                          min="0.5"
                          step="0.5"
                          value={item.estimatedWeightKg}
                          onChange={(e) =>
                            setSelected((prev) => ({
                              ...prev,
                              [item.categoryId]: {
                                ...prev[item.categoryId],
                                estimatedWeightKg: Number(e.target.value),
                              },
                            }))
                          }
                          className="input"
                        />
                      </div>
                      <div className="sm:col-span-5 space-y-2">
                        <label className="label">Description (optional)</label>
                        <input
                          type="text"
                          value={item.itemDescription}
                          onChange={(e) =>
                            setSelected((prev) => ({
                              ...prev,
                              [item.categoryId]: {
                                ...prev[item.categoryId],
                                itemDescription: e.target.value,
                              },
                            }))
                          }
                          placeholder="e.g., 2 bags rinsed bottles"
                          className="input"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#1c4e36] hover:underline">
                          <Upload className="h-3.5 w-3.5" />
                          {item.wasteImage ? 'Image attached (replace)' : 'Upload waste photo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleUpload(item.categoryId, e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <button type="button" onClick={() => setStep(1)} className="btn-secondary">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={selectedList.some((i) => !i.estimatedWeightKg || i.estimatedWeightKg <= 0)}
                    onClick={() => setStep(3)}
                    className="btn-primary"
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="text-lg font-semibold text-[#15221b]">Pickup Information</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="label">Service Area</label>
                    <select
                      value={pickup.areaId}
                      onChange={(e) => setPickup({ ...pickup, areaId: e.target.value })}
                      className="input"
                    >
                      {areas.map((a) => (
                        <option key={a._id} value={a._id}>
                          {a.name} — {a.city}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Pickup Address</label>
                    <input
                      type="text"
                      required
                      value={pickup.pickupAddress}
                      onChange={(e) => setPickup({ ...pickup, pickupAddress: e.target.value })}
                      placeholder="House 24, Road 7, Flat 3B"
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Preferred Pickup Date</label>
                    <input
                      type="date"
                      value={pickup.preferredPickupDate}
                      onChange={(e) => setPickup({ ...pickup, preferredPickupDate: e.target.value })}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Preferred Time Slot</label>
                    <select
                      value={pickup.preferredTimeSlot}
                      onChange={(e) => setPickup({ ...pickup, preferredTimeSlot: e.target.value })}
                      className="input"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Additional Instructions (optional)</label>
                    <textarea
                      rows={3}
                      value={pickup.instructions}
                      onChange={(e) => setPickup({ ...pickup, instructions: e.target.value })}
                      placeholder="Gate code, parking notes, or bag location"
                      className="input"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <button type="button" onClick={() => setStep(2)} className="btn-secondary">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!pickup.areaId || pickup.pickupAddress.trim().length < 5}
                    onClick={() => setStep(4)}
                    className="btn-primary"
                  >
                    Review Request
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h2 className="text-lg font-semibold text-[#15221b]">Review & Submit Request</h2>
                <div className="rounded-xl bg-[#f6f7f4] p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#58695f]">Service Area</span>
                    <span className="font-medium text-[#15221b]">
                      {selectedArea?.name}, {selectedArea?.city}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#58695f]">Address</span>
                    <span className="font-medium text-[#15221b]">{pickup.pickupAddress}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#58695f]">Preferred Date & Slot</span>
                    <span className="font-medium text-[#15221b]">
                      {pickup.preferredPickupDate} ({pickup.preferredTimeSlot})
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-[#eff2ec] border border-[#dfe5db] rounded-xl overflow-hidden">
                  {selectedList.map((i) => (
                    <div key={i.categoryId} className="flex items-center justify-between px-4 py-3 text-sm">
                      <div>
                        <p className="font-medium text-[#15221b]">{i.name}</p>
                        <p className="text-xs text-[#58695f]">
                          {i.estimatedWeightKg} kg × {formatCurrency(i.pricePerKg)}/kg
                        </p>
                      </div>
                      <span className="font-semibold text-[#15221b]">
                        {formatCurrency(i.estimatedWeightKg * i.pricePerKg)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-[#e6f0ea]/60 px-4 py-3.5 text-sm font-semibold text-[#1c4e36]">
                    <span>Estimated Total ({estimatedKg} kg)</span>
                    <span className="text-lg">{formatCurrency(estimatedTotal)}</span>
                  </div>
                </div>

                <p className="text-xs text-[#58695f]">
                  Note: Final fee will be calculated on the backend after the Operator records actual
                  collected weights.
                </p>

                <div className="flex items-center justify-between pt-2">
                  <button type="button" onClick={() => setStep(3)} className="btn-secondary">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmit}
                    className="btn-primary !px-6"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Submit Pickup Request
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
