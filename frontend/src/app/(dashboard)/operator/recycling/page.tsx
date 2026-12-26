'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Recycle } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { CollectionRequest, RecyclingCenter } from '@/lib/types';
import { formatWeight } from '@/lib/format';
import { RequestStatusBadge } from '@/components/ui/Badges';

interface ItemDraft {
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  recyclingCenterId: string;
  processingNotes: string;
}

export default function OperatorRecyclingPage() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, centerRes] = await Promise.all([
        apiFetch<{ success: boolean; data: CollectionRequest[] }>('/api/operator/recycling'),
        apiFetch<{ success: boolean; data: RecyclingCenter[] }>('/api/public/recycling-centers'),
      ]);
      setRequests(reqRes.data);
      setCenters(centerRes.data);

      const nextDrafts: Record<string, ItemDraft> = {};
      for (const req of reqRes.data) {
        for (const item of req.items) {
          const actual = Number(item.actualWeightKg || 0);
          nextDrafts[item._id] = {
            recyclableWeightKg: item.recyclableWeightKg ?? actual,
            nonRecyclableWeightKg: item.nonRecyclableWeightKg ?? 0,
            recyclingCenterId: item.recyclingCenterId || centerRes.data[0]?._id || '',
            processingNotes: item.processingNotes || '',
          };
        }
      }
      setDrafts(nextDrafts);
    } catch {
      showToast('Failed to load recycling queue.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const saveRecycling = async (req: CollectionRequest) => {
    setSavingId(req._id);
    try {
      await apiFetch(`/api/operator/requests/${req._id}/recycle`, {
        method: 'PATCH',
        body: JSON.stringify({
          items: req.items.map((item) => ({
            itemId: item._id,
            ...(drafts[item._id] || {
              recyclableWeightKg: 0,
              nonRecyclableWeightKg: 0,
              recyclingCenterId: '',
              processingNotes: '',
            }),
          })),
        }),
      });
      showToast(`Recycling records saved for ${req.requestNumber}!`, 'success');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Validation failed.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const completeRequest = async (req: CollectionRequest) => {
    setSavingId(`complete-${req._id}`);
    try {
      await apiFetch(`/api/operator/requests/${req._id}/complete`, { method: 'PATCH' });
      showToast(`${req.requestNumber} marked COMPLETED!`, 'success');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not complete request.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <DashboardShell allowedRole="operator">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#15221b]">Waste Sorting & Recycling</h1>
          <p className="text-sm text-[#58695f]">
            Split paid collections into Recyclable + Non-Recyclable weights (must equal actual
            weight)
          </p>
        </div>

        {loading ? (
          <div className="card p-10 text-center text-sm text-[#58695f]">Loading queue...</div>
        ) : requests.length === 0 ? (
          <div className="card p-12 text-center space-y-2">
            <Recycle className="mx-auto h-8 w-8 text-[#7c8c82]" />
            <p className="text-sm text-[#58695f]">No paid collections waiting for recycling yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {requests.map((req) => {
              const allProcessed = req.items.every((i) => i.processingStatus === 'PROCESSED');
              return (
                <div key={req._id} className="card p-6 space-y-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#eff2ec] pb-4">
                    <div>
                      <h2 className="text-lg font-semibold text-[#15221b]">{req.requestNumber}</h2>
                      <p className="text-xs text-[#58695f]">
                        {req.customerName} • Actual collected: {formatWeight(req.totalActualWeightKg)}
                      </p>
                    </div>
                    <RequestStatusBadge status={req.status} />
                  </div>

                  <div className="space-y-4">
                    {req.items.map((item) => {
                      const d = drafts[item._id] || {
                        recyclableWeightKg: 0,
                        nonRecyclableWeightKg: 0,
                        recyclingCenterId: '',
                        processingNotes: '',
                      };
                      const actual = Number(item.actualWeightKg || 0);
                      const sum = Number(d.recyclableWeightKg) + Number(d.nonRecyclableWeightKg);
                      const mismatch = Math.abs(sum - actual) > 0.01;
                      return (
                        <div
                          key={item._id}
                          className="rounded-xl border border-[#dfe5db] p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-semibold text-sm text-[#15221b]">
                                {item.categoryName}
                              </p>
                              <p className="text-xs text-[#58695f]">
                                Actual collected: <strong>{formatWeight(actual)}</strong>
                              </p>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                item.processingStatus === 'PROCESSED'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {item.processingStatus}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                            <div>
                              <label className="label">Recyclable (kg)</label>
                              <input
                                type="number"
                                min="0"
                                step="0.1"
                                disabled={req.status === 'COMPLETED'}
                                value={d.recyclableWeightKg}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [item._id]: {
                                      ...d,
                                      recyclableWeightKg: Number(e.target.value),
                                    },
                                  }))
                                }
                                className="input"
                              />
                            </div>
                            <div>
                              <label className="label">Non-Recyclable (kg)</label>
                              <input
                                type="number"
                                min="0"
                                step="0.1"
                                disabled={req.status === 'COMPLETED'}
                                value={d.nonRecyclableWeightKg}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [item._id]: {
                                      ...d,
                                      nonRecyclableWeightKg: Number(e.target.value),
                                    },
                                  }))
                                }
                                className="input"
                              />
                            </div>
                            <div>
                              <label className="label">Recycling Center</label>
                              <select
                                disabled={req.status === 'COMPLETED'}
                                value={d.recyclingCenterId}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [item._id]: { ...d, recyclingCenterId: e.target.value },
                                  }))
                                }
                                className="input h-[42px] truncate"
                              >
                                <option value="">Select center</option>
                                {centers.map((c) => (
                                  <option key={c._id} value={c._id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="label">Notes</label>
                              <input
                                type="text"
                                disabled={req.status === 'COMPLETED'}
                                value={d.processingNotes}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [item._id]: { ...d, processingNotes: e.target.value },
                                  }))
                                }
                                placeholder="Sorting notes"
                                className="input"
                              />
                            </div>
                          </div>
                          {mismatch && (
                            <p className="text-xs text-rose-700">
                              Sum ({sum} kg) must equal actual collected weight ({actual} kg).
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {req.status !== 'COMPLETED' && (
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        disabled={savingId === req._id}
                        onClick={() => saveRecycling(req)}
                        className="btn-secondary text-sm"
                      >
                        {savingId === req._id && <Loader2 className="h-4 w-4 animate-spin" />}
                        Save Recycling Records
                      </button>
                      <button
                        type="button"
                        disabled={!allProcessed || savingId === `complete-${req._id}`}
                        onClick={() => completeRequest(req)}
                        className="btn-primary text-sm"
                      >
                        {savingId === `complete-${req._id}` ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        Mark Request Completed
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
