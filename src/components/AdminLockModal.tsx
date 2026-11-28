import { useState } from 'react';
import { Lock, X } from 'lucide-react';

interface AdminLockModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

const ADMIN_PASSWORD = '2009';

export function AdminLockModal({ open, onClose, onUnlock }: AdminLockModalProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = password.trim();
    if (!trimmed) {
      setError('Please enter your admin password.');
      return;
    }

    if (trimmed === ADMIN_PASSWORD) {
      setPassword('');
      onUnlock();
    } else {
      setError('Incorrect password. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-password-title"
    >
      <div
        className="bg-white border border-zinc-200 rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-800">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 id="admin-password-title" className="font-display text-base font-bold text-zinc-900">
                Admin Access
              </h2>
              <p className="text-xs text-zinc-500">Enter 4-digit admin passkey</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin lock"
            className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="admin-password-input" className="sr-only">
              Admin Passkey
            </label>
            <input
              id="admin-password-input"
              type="password"
              inputMode="numeric"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter passkey"
              className="w-full px-4 py-3 text-center text-lg font-mono tracking-[0.35em] border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-[#18181B] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
            >
              Unlock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
