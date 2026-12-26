'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { RecyclingCenter } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';

export default function AdminRecyclingCentersPage() {
  const { showToast } = useToast();
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecyclingCenter | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    city: 'Dhaka',
    address: '',
    contactPhone: '',
    acceptedText: '',
    capacityKgPerDay: 1000,
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: RecyclingCenter[] }>(
        '/api/admin/recycling-centers'
      );
      setCenters(res.data);
    } catch {
      showToast('Failed to load recycling centers.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        city: form.city,
        address: form.address,
        contactPhone: form.contactPhone,
        acceptedCategories: form.acceptedText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        capacityKgPerDay: Number(form.capacityKgPerDay),
        isActive: form.isActive,
      };
      if (editing) {
        await apiFetch(`/api/admin/recycling-centers/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast('Recycling center updated.', 'success');
      } else {
        await apiFetch('/api/admin/recycling-centers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Recycling center added.', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: RecyclingCenter) => {
    if (!confirm(`Delete "${c.name}"?`)) return;
    try {
      await apiFetch(`/api/admin/recycling-centers/${c._id}`, { method: 'DELETE' });
      showToast('Recycling center deleted.', 'success');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  return (
    <DashboardShell allowedRole="admin">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#15221b]">Recycling Centers</h1>
            <p className="text-sm text-[#58695f]">
              Partner facilities where operators log recyclable and non-recyclable totals
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({
                name: '',
                city: 'Dhaka',
                address: '',
                contactPhone: '',
                acceptedText: '',
                capacityKgPerDay: 1000,
                isActive: true,
              });
              setModalOpen(true);
            }}
            className="btn-primary text-sm shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Recycling Center
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <div className="card p-10 text-center text-sm text-[#58695f] col-span-full">
              Loading...
            </div>
          ) : (
            centers.map((c) => (
              <div key={c._id} className="card p-5 flex flex-col space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-[#15221b]">{c.name}</h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      c.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-[#58695f]">
                  {c.address}, {c.city}
                </p>
                <p className="text-xs text-[#485a50]">
                  Capacity: <strong>{c.capacityKgPerDay} kg/day</strong>
                </p>
                <div className="flex flex-wrap gap-1 pt-1 flex-1">
                  {c.acceptedCategories?.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-md bg-[#eff2ec] px-2 py-0.5 text-[11px] text-[#485a50]"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-[#eff2ec]">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(c);
                      setForm({
                        name: c.name,
                        city: c.city,
                        address: c.address,
                        contactPhone: c.contactPhone,
                        acceptedText: (c.acceptedCategories || []).join(', '),
                        capacityKgPerDay: c.capacityKgPerDay,
                        isActive: c.isActive,
                      });
                      setModalOpen(true);
                    }}
                    className="btn-secondary flex-1 !py-1.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    className="btn-secondary !py-1.5 !px-3 text-xs !text-rose-700"
                    aria-label={`Delete ${c.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Edit Recycling Center' : 'Add Recycling Center'}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="label">Center Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">City</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Capacity (kg/day)</label>
                <input
                  type="number"
                  min="0"
                  value={form.capacityKgPerDay}
                  onChange={(e) => setForm({ ...form, capacityKgPerDay: Number(e.target.value) })}
                  className="input"
                />
              </div>
            </div>
            <div>
              <label className="label">Address</label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Accepted Categories (comma separated)</label>
              <input
                type="text"
                value={form.acceptedText}
                onChange={(e) => setForm({ ...form, acceptedText: e.target.value })}
                placeholder="Plastic, Glass, Metal"
                className="input"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-[#15221b]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Active recycling center
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary text-sm">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary text-sm">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Center
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardShell>
  );
}
