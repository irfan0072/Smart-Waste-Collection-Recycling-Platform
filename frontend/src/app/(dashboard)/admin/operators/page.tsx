'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { OperatorWithStats } from '@/lib/types';
import { formatWeight } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';

export default function AdminOperatorsPage() {
  const { showToast } = useToast();
  const [operators, setOperators] = useState<OperatorWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    city: 'Dhaka',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: OperatorWithStats[] }>(
        '/api/admin/operators'
      );
      setOperators(res.data);
    } catch {
      showToast('Failed to load operators.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/operators', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      showToast('Operator account created.', 'success');
      setModalOpen(false);
      setForm({ name: '', email: '', phone: '', password: '', city: 'Dhaka' });
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Creation failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (op: OperatorWithStats) => {
    const id = op.id || op._id;
    try {
      await apiFetch(`/api/admin/operators/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !op.isActive }),
      });
      showToast(`Operator ${op.isActive ? 'deactivated' : 'activated'}.`, 'success');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDelete = async (op: OperatorWithStats) => {
    const id = op.id || op._id;
    if (!confirm(`Delete or deactivate operator "${op.name}"?`)) return;
    try {
      const res = await apiFetch<{ success: boolean; message: string }>(
        `/api/admin/operators/${id}`,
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
            <h1 className="font-display text-2xl font-bold text-[#15221b]">Manage Operators</h1>
            <p className="text-sm text-[#58695f]">Only Admins can create Operator accounts</p>
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-sm shrink-0">
            <Plus className="h-4 w-4" />
            Add Operator
          </button>
        </div>

        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f6f7f4] text-xs font-semibold uppercase text-[#58695f]">
                <tr>
                  <th className="px-5 py-3">Operator</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Assigned</th>
                  <th className="px-5 py-3">Completed</th>
                  <th className="px-5 py-3">Collected</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ec]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-[#58695f]">
                      Loading...
                    </td>
                  </tr>
                ) : operators.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-[#58695f]">
                      No operators found.
                    </td>
                  </tr>
                ) : (
                  operators.map((op) => (
                    <tr key={op.id || op._id}>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#15221b]">{op.name}</p>
                        <p className="text-xs text-[#58695f]">{op.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-[#485a50]">{op.phone || '—'}</td>
                      <td className="px-5 py-3.5">{op.stats.assignedCount}</td>
                      <td className="px-5 py-3.5">{op.stats.completedCount}</td>
                      <td className="px-5 py-3.5">{formatWeight(op.stats.totalCollectedKg)}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            op.isActive
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {op.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleActive(op)}
                          className="btn-secondary !py-1.5 !px-3 text-xs"
                        >
                          {op.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(op)}
                          className="btn-secondary !py-1.5 !px-2.5 text-xs !text-rose-700"
                          aria-label={`Delete ${op.name}`}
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

        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add an Operator">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">City / Zone</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input"
                />
              </div>
            </div>
            <div>
              <label className="label">Temporary Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="At least 6 characters"
                className="input"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary text-sm">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary text-sm">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Operator
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardShell>
  );
}
