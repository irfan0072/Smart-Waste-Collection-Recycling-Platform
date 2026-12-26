'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, uploadImage } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { UserRole } from '@/lib/types';

export function ProfileEditor({ role }: { role: UserRole }) {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', phone: '', address: '', city: '', image: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
        image: user.image || '',
      });
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      await refreshUser();
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (file?: File) => {
    if (!file) return;
    try {
      const url = await uploadImage(file, 'ecoloop-avatars');
      setForm((f) => ({ ...f, image: url }));
      showToast('Photo uploaded. Click Save Changes to apply.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    }
  };

  return (
    <DashboardShell allowedRole={role}>
      <div className="w-full space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#15221b]">My Profile</h1>
          <p className="text-sm text-[#58695f]">Update your contact details (email is locked)</p>
        </div>

        <form onSubmit={handleSave} className="card p-6 space-y-5">
          <div className="flex items-center gap-4">
            {form.image ? (
              <img
                src={form.image}
                alt={form.name}
                className="h-16 w-16 rounded-full object-cover border border-[#dfe5db]"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1c4e36] text-xl font-bold text-white">
                {form.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <label className="btn-secondary text-xs cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              Change Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleAvatar(e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              <input type="email" value={user?.email || ''} disabled className="input opacity-70" />
            </div>
            <div>
              <label className="label">Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
