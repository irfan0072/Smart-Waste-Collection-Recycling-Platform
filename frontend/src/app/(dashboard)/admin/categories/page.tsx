'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Loader2 } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch, uploadImage } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { Category } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';

const EMPTY_FORM = {
  name: '',
  description: '',
  image: '/images/cat-plastic.jpg',
  examplesText: '',
  pricePerKg: 1.5,
  isActive: true,
};

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Category[] }>('/api/admin/categories');
      setCategories(res.data);
    } catch {
      showToast('Failed to load categories.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description,
      image: cat.image,
      examplesText: (cat.examples || []).join(', '),
      pricePerKg: cat.pricePerKg,
      isActive: cat.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        image: form.image,
        examples: form.examplesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        pricePerKg: Number(form.pricePerKg),
        isActive: form.isActive,
      };
      if (editing) {
        await apiFetch(`/api/admin/categories/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast('Category updated.', 'success');
      } else {
        await apiFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Category created.', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!confirm(`Delete or deactivate "${cat.name}"?`)) return;
    try {
      const res = await apiFetch<{ success: boolean; message: string }>(
        `/api/admin/categories/${cat._id}`,
        { method: 'DELETE' }
      );
      showToast(res.message, 'success');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleImage = async (file?: File) => {
    if (!file) return;
    try {
      const url = await uploadImage(file, 'ecoloop-categories');
      setForm((f) => ({ ...f, image: url }));
      showToast('Category image uploaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    }
  };

  return (
    <DashboardShell allowedRole="admin">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#15221b]">Manage Waste Categories</h1>
            <p className="text-sm text-[#58695f]">
              Active categories power both the public site and Customer pickup requests
            </p>
          </div>
          <button type="button" onClick={openCreate} className="btn-primary text-sm shrink-0">
            <Plus className="h-4 w-4" />
            Add Waste Category
          </button>
        </div>

        {loading ? (
          <div className="card p-10 text-center text-sm text-[#58695f]">Loading categories...</div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div key={cat._id} className="card overflow-hidden flex flex-col">
                <img src={cat.image} alt={cat.name} className="h-40 w-full object-cover" />
                <div className="p-5 flex flex-1 flex-col space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-[#15221b]">{cat.name}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        cat.isActive
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-[#58695f] flex-1">{cat.description}</p>
                  <p className="text-sm font-semibold text-[#1c4e36]">
                    {formatCurrency(cat.pricePerKg)} / kg
                  </p>
                  <div className="flex items-center gap-2 pt-3 border-t border-[#eff2ec]">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="btn-secondary flex-1 !py-1.5 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="btn-secondary !py-1.5 !px-3 text-xs !text-rose-700"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Edit Waste Category' : 'Add Waste Category'}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="label">Category Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Textiles"
                className="input"
              />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Accepted Examples (comma separated)</label>
              <input
                type="text"
                value={form.examplesText}
                onChange={(e) => setForm({ ...form, examplesText: e.target.value })}
                placeholder="Cotton shirts, fabric scraps, old linens"
                className="input"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Price per kg ($)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={form.pricePerKg}
                  onChange={(e) => setForm({ ...form, pricePerKg: Number(e.target.value) })}
                  className="input"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-sm text-[#15221b]">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active category
                </label>
              </div>
            </div>
            <div className="space-y-2">
              <label className="label">Category Image URL or Upload</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="input flex-1"
                />
                <label className="btn-secondary text-xs cursor-pointer shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImage(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary text-sm">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary text-sm">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardShell>
  );
}
