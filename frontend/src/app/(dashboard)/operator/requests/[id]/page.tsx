'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Calendar, Loader2, Scale, Upload } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch, uploadImage } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { CollectionRequest } from '@/lib/types';
import { formatCurrency, formatDate, formatWeight, TIME_SLOTS } from '@/lib/format';
import { RequestStatusBadge, PaymentStatusBadge } from '@/components/ui/Badges';
import { StatusTimeline } from '@/components/ui/StatusTimeline';

export default function OperatorRequestManagePage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleSlot, setScheduleSlot] = useState(TIME_SLOTS[1]);
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [proofImage, setProofImage] = useState('');
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: CollectionRequest }>(
        `/api/operator/requests/${id}`
      );
      setRequest(res.data);
      setScheduleDate(
        (res.data.confirmedPickupDate || res.data.preferredPickupDate || new Date().toISOString()).split('T')[0]
      );
      setScheduleSlot(res.data.confirmedTimeSlot || res.data.preferredTimeSlot || TIME_SLOTS[1]);
      const initWeights: Record<string, number> = {};
      for (const item of res.data.items) {
        initWeights[item._id] = item.actualWeightKg ?? item.estimatedWeightKg;
      }
      setWeights(initWeights);
      setProofImage(res.data.collectionProofImage || '');
      setNotes(res.data.collectionNotes || '');
    } catch {
      showToast('Assigned request not found.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/api/operator/requests/${id}/schedule`, {
        method: 'PATCH',
        body: JSON.stringify({
          confirmedPickupDate: scheduleDate,
          confirmedTimeSlot: scheduleSlot,
        }),
      });
      showToast('Pickup schedule confirmed!', 'success');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Scheduling failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request) return;
    setSaving(true);
    try {
      await apiFetch(`/api/operator/requests/${id}/collect`, {
        method: 'PATCH',
        body: JSON.stringify({
          items: request.items.map((item) => ({
            itemId: item._id,
            actualWeightKg: Number(weights[item._id] || 0),
          })),
          collectionProofImage: proofImage,
          collectionNotes: notes,
        }),
      });
      showToast('Actual weight recorded & final fee calculated!', 'success');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Collection update failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleProofUpload = async (file?: File) => {
    if (!file) return;
    try {
      const url = await uploadImage(file, 'ecoloop-proof');
      setProofImage(url);
      showToast('Proof image uploaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    }
  };

  return (
    <DashboardShell allowedRole="operator">
      <div className="w-full space-y-6">
        <Link
          href="/operator/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#58695f] hover:text-[#1c4e36]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to my collections
        </Link>

        {loading || !request ? (
          <div className="card p-10 text-center text-sm text-[#58695f]">
            {loading ? 'Loading...' : 'Request not found.'}
          </div>
        ) : (
          <>
            <div className="card p-6 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#15221b]">
                    {request.requestNumber}
                  </h1>
                  <p className="text-sm text-[#58695f]">
                    {request.customerName} • {request.pickupAddress} ({request.areaName})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <RequestStatusBadge status={request.status} />
                  <PaymentStatusBadge status={request.paymentStatus} />
                </div>
              </div>
              <StatusTimeline status={request.status} />
            </div>

            {/* Step 2: Confirm Schedule */}
            {['APPROVED', 'SCHEDULED'].includes(request.status) && (
              <form onSubmit={handleSchedule} className="card p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-[#1c4e36]" />
                  <h2 className="text-base font-semibold text-[#15221b]">
                    Confirm Pickup Schedule
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label">Confirmed Pickup Date</label>
                    <input
                      type="date"
                      required
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Pickup Time Slot</label>
                    <select
                      value={scheduleSlot}
                      onChange={(e) => setScheduleSlot(e.target.value)}
                      className="input"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button type="submit" disabled={saving} className="btn-primary text-sm">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {request.status === 'SCHEDULED' ? 'Update Schedule' : 'Confirm Schedule'}
                </button>
              </form>
            )}

            {/* Step 3: Record Actual Weight & Final Fee */}
            {['SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT'].includes(request.status) && (
              <form onSubmit={handleCollect} className="card p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <Scale className="h-5 w-5 text-[#1c4e36]" />
                  <div>
                    <h2 className="text-base font-semibold text-[#15221b]">
                      Record Actual Waste Collection
                    </h2>
                    <p className="text-xs text-[#58695f]">
                      Final fee is computed automatically on the backend from actual weight × locked
                      unit rate.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#eff2ec] border border-[#dfe5db] rounded-xl overflow-hidden">
                  {request.items.map((item) => (
                    <div
                      key={item._id}
                      className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-12 sm:items-center"
                    >
                      <div className="sm:col-span-5">
                        <p className="font-medium text-[#15221b]">{item.categoryName}</p>
                        <p className="text-xs text-[#58695f]">
                          Estimated: {formatWeight(item.estimatedWeightKg)} • Rate:{' '}
                          {formatCurrency(item.unitPricePerKg)}/kg
                        </p>
                      </div>
                      <div className="sm:col-span-4">
                        <label className="label">Actual Weight (kg)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          value={weights[item._id] ?? 0}
                          onChange={(e) =>
                            setWeights((prev) => ({
                              ...prev,
                              [item._id]: Number(e.target.value),
                            }))
                          }
                          className="input"
                        />
                      </div>
                      <div className="sm:col-span-3 text-right">
                        <p className="text-xs text-[#58695f]">Subtotal</p>
                        <p className="font-semibold text-[#15221b]">
                          {formatCurrency(Number(weights[item._id] || 0) * item.unitPricePerKg)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label">Collection Notes (optional)</label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any observations during pickup"
                      className="input"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="label">Collection Proof Photo (optional)</label>
                    <label className="btn-secondary text-xs cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      {proofImage ? 'Replace Proof Photo' : 'Upload Proof Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleProofUpload(e.target.files?.[0])}
                      />
                    </label>
                    {proofImage && (
                      <img
                        src={proofImage}
                        alt="Collection proof"
                        className="h-20 w-32 rounded-lg object-cover border border-[#dfe5db]"
                      />
                    )}
                  </div>
                </div>

                <button type="submit" disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Collection & Calculate Final Fee
                </button>
              </form>
            )}

            <div className="card p-5 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-[#58695f]">Preferred Date</span>
                <span>{formatDate(request.preferredPickupDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#58695f]">Customer Phone</span>
                <span>{request.customerPhone || '—'}</span>
              </div>
              {request.instructions && (
                <div className="flex justify-between">
                  <span className="text-[#58695f]">Instructions</span>
                  <span className="text-right max-w-sm">{request.instructions}</span>
                </div>
              )}
              {request.paymentStatus === 'PAID' && (
                <div className="pt-2">
                  <Link href="/operator/recycling" className="btn-primary text-xs">
                    Go to Recycling Queue
                  </Link>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
