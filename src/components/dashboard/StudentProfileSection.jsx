'use client';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Building, Check, Mail, MapPin, PencilLine, ShieldCheck, User, X } from 'lucide-react';
import { CITIES, SECTORS } from '@/data/sectorsConfig';
import { useLanguage } from '@/context/LanguageProvider';
import DashboardCard from './DashboardCard';

export default function StudentProfileSection({
  profile,
  onSaveProfile,
  externalEditOpen = false,
  onCloseExternalEdit,
}) {
  const { t } = useTranslation('common');
  const { pick } = useLanguage();
  const [localModalOpen, setLocalModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    fullName: profile?.fullName || '',
    email: profile?.email || '',
    city: profile?.city || 'amman',
    sector: profile?.sector || 'community',
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const isEditing = localModalOpen || externalEditOpen;

  // Sync formData when profile changes or external edit modal opens
  useEffect(() => {
    if (profile) {
      setFormData({
        fullName: profile.fullName || '',
        email: profile.email || '',
        city: profile.city || 'amman',
        sector: profile.sector || 'community',
      });
    }
  }, [profile, externalEditOpen]);

  const openModal = () => {
    setFormData(profile || {});
    setLocalModalOpen(true);
    setSaveError('');
  };

  const closeModal = () => {
    setLocalModalOpen(false);
    if (onCloseExternalEdit) onCloseExternalEdit();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');

    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fullName: formData.fullName,
          city: formData.city,
          preferredSector: formData.sector,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save profile');
      }

      // Refresh parent data by calling the parent's onSaveProfile callback
      if (onSaveProfile) {
        await onSaveProfile(formData);
      }

      closeModal();
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const roleText =
    profile?.role === 'coordinator' ? t('authPages.roleCoordinator') : t('authPages.roleStudent');

  const fields = [
    {
      key: 'fullName',
      icon: User,
      label: t('authPages.fullNameLabel'),
      value: profile?.fullName || '',
    },
    {
      key: 'email',
      icon: Mail,
      label: t('authPages.emailLabel'),
      value: profile?.email || '',
      dir: 'ltr',
    },
    {
      key: 'role',
      icon: ShieldCheck,
      label: t('authPages.roleLabel'),
      value: roleText,
    },
    {
      key: 'city',
      icon: MapPin,
      label: t('authPages.cityLabel'),
      value: pick(CITIES.find((c) => c.id === (profile?.city || 'amman'))?.label) || profile?.city || 'amman',
    },
    {
      key: 'sector',
      icon: Building,
      label: t('authPages.sectorLabel'),
      value: pick(SECTORS.find((s) => s.id === (profile?.sector || 'community'))?.label) || profile?.sector || 'community',
    },
  ];

  return (
    <>
      <DashboardCard
        title={t('dashboard.profile.title')}
        description={t('dashboard.profile.desc')}
        action={
          <button
            type="button"
            onClick={openModal}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#dcefea] bg-[#f8fcfb] px-2.5 py-1 text-xs font-semibold text-[#007a68] transition-colors hover:border-[#00a78e] hover:bg-[#eef8f6] dark:border-[#1e403a] dark:bg-[#0d231f] dark:text-[#5fd3bf] dark:hover:border-[#00a78e]"
          >
            <PencilLine className="h-3.5 w-3.5 text-[#00a78e]" />
            <span>{t('dashboard.profile.edit')}</span>
          </button>
        }
        className="h-full"
        bodyClassName="flex flex-col justify-between gap-3"
      >
        <dl className="divide-y divide-[#eef7f5] rounded-xl border border-[#eef7f5] bg-[#f8fcfb] dark:divide-[#16332d] dark:border-[#16332d] dark:bg-[#0d231f]">
          {fields.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.key} className="flex items-center justify-between gap-3 px-3.5 py-3">
                <dt className="flex items-center gap-2 text-xs text-[#4f6f69] dark:text-[#8fb8b0] shrink-0">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                      item.key === 'city'
                        ? 'border-[#f3b8c1] bg-[#fde8eb]/75 text-[#a70019] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/25 dark:text-[#ff6b81]'
                        : 'border-[#d5eee9] bg-[#eef8f6] text-[#00a78e] dark:border-[#1e403a] dark:bg-[#10291f] dark:text-[#5fd3bf]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span>{item.label}</span>
                </dt>
                <dd
                  dir={item.dir}
                  className="truncate text-xs font-semibold text-[#00211c] dark:text-white max-w-[60%] text-end"
                >
                  {item.value}
                </dd>
              </div>
            );
          })}
        </dl>

        {profile?.registrationDate && (
          <p className="text-center text-[11px] text-[#7a958f] dark:text-[#6f978f]">
            {t('dashboard.profile.memberSince', { date: profile.registrationDate })}
          </p>
        )}
      </DashboardCard>

      {/* Edit Registered Info Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-[#dcefea] bg-white p-6 shadow-xl dark:border-[#1e403a] dark:bg-[#0b1e1b]">
            <div className="mb-4 flex items-center justify-between border-b border-[#eef7f5] pb-3 dark:border-[#16332d]">
              <h3 className="text-base font-bold text-[#00211c] dark:text-white">{t('dashboard.profile.modalTitle')}</h3>
              <button
                type="button"
                onClick={closeModal}
                className="cursor-pointer rounded-lg p-1.5 text-[#4f6f69] hover:bg-[#eef7f5] dark:text-[#8fb8b0] dark:hover:bg-[#16332d]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {saveError && (
                <div className="rounded-xl bg-[#fde8eb] dark:bg-[#3d0009]/50 border border-[#f3b8c1] dark:border-[#7a0012] p-2.5 text-xs font-semibold text-[#a70019] dark:text-[#ff6b81]">
                  {saveError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#00211c] dark:text-white">
                  {t('authPages.fullNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName || ''}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full rounded-xl border border-[#dcefea] bg-[#f8fcfb] px-3.5 py-2.5 text-xs font-medium text-[#00211c] focus:border-[#00a78e] focus:outline-none dark:border-[#1e403a] dark:bg-[#0d231f] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#00211c] dark:text-white">
                  {t('authPages.emailLabel')}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full rounded-xl border border-[#dcefea] bg-[#f8fcfb] px-3.5 py-2.5 text-xs font-medium text-[#00211c] focus:border-[#00a78e] focus:outline-none dark:border-[#1e403a] dark:bg-[#0d231f] dark:text-white"
                  readOnly
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#00211c] dark:text-white">
                    {t('authPages.cityLabel')}
                  </label>
                  <select
                    value={formData.city || 'amman'}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full rounded-xl border border-[#dcefea] bg-[#f8fcfb] px-3 py-2.5 text-xs font-medium text-[#00211c] focus:border-[#00a78e] focus:outline-none dark:border-[#1e403a] dark:bg-[#0d231f] dark:text-white"
                  >
                    {CITIES.map((city) => (
                      <option key={city.id} value={city.id}>
                        {pick(city.label)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#00211c] dark:text-white">
                    {t('authPages.sectorLabel')}
                  </label>
                  <select
                    value={formData.sector || 'community'}
                    onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                    className="w-full rounded-xl border border-[#dcefea] bg-[#f8fcfb] px-3 py-2.5 text-xs font-medium text-[#00211c] focus:border-[#00a78e] focus:outline-none dark:border-[#1e403a] dark:bg-[#0d231f] dark:text-white"
                  >
                    {SECTORS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {pick(s.label)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#00a78e] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#008672] disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{t('dashboard.profile.save')}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 cursor-pointer rounded-xl border border-[#dcefea] px-4 py-2.5 text-xs font-semibold text-[#4f6f69] hover:bg-[#f8fcfb] dark:border-[#1e403a] dark:text-[#8fb8b0] dark:hover:bg-[#0d231f] disabled:opacity-70"
                >
                  {t('dashboard.profile.cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}