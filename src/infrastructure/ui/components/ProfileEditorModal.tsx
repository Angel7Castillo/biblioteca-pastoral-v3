import React, { useEffect, useState } from 'react';
import { Save, UserCog, X } from 'lucide-react';
import { MinisterProfile } from '@domain/entities/MinisterProfile';

interface ProfileEditorModalProps {
  readonly profile: MinisterProfile;
  readonly onClose: () => void;
  readonly onSave: (input: {
    id: string;
    name: string;
    role: string | null;
    churchName: string | null;
    phone: string | null;
    email: string | null;
  }) => Promise<void>;
}

export const ProfileEditorModal: React.FC<ProfileEditorModalProps> = ({
  profile,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState(profile.role ?? '');
  const [churchName, setChurchName] = useState(profile.churchName ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [email, setEmail] = useState(profile.email ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({
        id: profile.id,
        name,
        role: role.trim() || null,
        churchName: churchName.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los datos del perfil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editar datos del perfil ministerial"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-stone-700 dark:bg-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
          <h2 className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
            <UserCog className="h-5 w-5 text-teal-600" />
            Datos del Perfil Ministerial
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2.5 text-xs text-stone-500 dark:text-stone-400">
          Estos datos aparecerán automáticamente como <strong>Autor</strong> cuando imprimas o exportes tus sermones en PDF (A4).
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="profile-name" className="mb-1 block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Nombre y apellido *
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Pastor Juan Pérez"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-role" className="mb-1 block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Rol
              </label>
              <input
                id="profile-role"
                type="text"
                maxLength={100}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Ej. Pastor Principal"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div>
              <label htmlFor="profile-ministry" className="mb-1 block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Ministerio / Iglesia
              </label>
              <input
                id="profile-ministry"
                type="text"
                maxLength={150}
                value={churchName}
                onChange={(e) => setChurchName(e.target.value)}
                placeholder="Ej. Iglesia Gracia Viva"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-phone" className="mb-1 block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Teléfono
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ej. +54 9 11 5555-1234"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="mb-1 block text-xs font-semibold text-stone-700 dark:text-stone-300">
                Correo electrónico
              </label>
              <input
                id="profile-email"
                type="email"
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Ej. pastor@iglesia.org"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-300 px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Guardando...' : 'Guardar datos'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
