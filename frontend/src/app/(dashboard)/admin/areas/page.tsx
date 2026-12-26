'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { Area } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';

export default function AdminAreasPage() {
  const { showToast } = useToast();
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', city: 'Dhaka', description: '', isActive: true });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Area[] }>('/api/admin/areas');
      setAreas(res.data);
    } catch {
      showToast('Failed to load areas.', 'error');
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
      if (editing) {
        await apiFetch(`/api/admin/areas/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        showToast('Service area updated.', 'success');
      } else {
        await apiFetch('/api/admin/areas', { method: 'POST', body: JSON.stringify(form) });
        showToast('Service area created.', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (area: Area) => {
    if (!confirm(`Delete or deactivate "${area.name}"?`)) return;
    try {
      const res = await apiFetch<{ success: boolean; message: string }>(
        `/api/admin/areas/${area._id}`,
        { method: 'DELETE' }
      );
      showToast(res.message, 'success');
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
            <h1 className="font-display text-2xl font-bold text-[#15221b]">Manage Service Areas</h1>
            <p className="text-sm text-[#58695f]">
              Customers can only request pickups from active service areas
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({ name: '', city: 'Dhaka', description: '', isActive: true });
              setModalOpen(true);
            }}
            className="btn-primary text-sm shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Service Area
          </button>
        </div>

        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f6f7f4] text-xs font-semibold uppercase text-[#58695f]">
                <tr>
                  <th className="px-5 py-3">Area Name</th>
                  <th className="px-5 py-3">City / District</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ec]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-[#58695f]">Loading...</td>
                  </tr>
                ) : (
                  areas.map((a) => (
                    <tr key={a._id}>
                      <td className="px-5 py-3.5 font-medium text-[#15221b]">{a.name}</td>
                      <td className="px-5 py-3.5 text-[#485a50]">{a.city}</td>
                      <td className="px-5 py-3.5 text-[#58695f]">{a.description || '—'}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            a.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {a.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(a);
                            setForm({
                              name: a.name,
                              city: a.city,
                              description: a.description,
                              isActive: a.isActive,
                            });
                            setModalOpen(true);
                          }}
                          className="btn-secondary !py-1.5 !px-3 text-xs"
                          aria-label={`Edit ${a.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(a)}
                          className="btn-secondary !py-1.5 !px-3 text-xs !text-rose-700"
                          aria-label={`Delete ${a.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Edit Service Area' : 'Add Service Area'}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Area Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">City / District</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input"
                />
              </div>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-[#15221b]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Active service area
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary text-sm">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary text-sm">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Area
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardShell>
  );
}
