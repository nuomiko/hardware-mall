import React, { useState } from 'react';
import { ShieldCheck, Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface AuthModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, reason, onClose, onSuccess }) => {
  const { state, login, loginAsDemo, registerUser } = useStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'login') {
      const res = login(email, password);
      if (!res.ok) {
        setError(res.message || '登入失敗');
        return;
      }
    } else {
      if (!name.trim() || !email.trim() || !password.trim()) {
        setError('請完整填寫姓名、Email 與密碼');
        return;
      }
      const res = registerUser(name, email, phone || '0900-000-000', password);
      if (!res.ok) {
        setError(res.message || '註冊失敗');
        return;
      }
    }
    onSuccess?.();
    onClose();
  };

  const handleDemo = (userId: string) => {
    loginAsDemo(userId);
    onSuccess?.();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="會員登入與註冊"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {mode === 'login' ? '會員登入' : '註冊新會員'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {reason || '登入後即可進行結帳、查看團購紀錄與申請保固 RMA。'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉視窗"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* One-click Demo Login */}
        <div className="mt-4 rounded-xl border border-cyan-500/30 bg-cyan-50/70 p-3 dark:bg-cyan-950/30">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            一鍵示範帳號快速登入（Prototype Demo）
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {state.users.slice(0, 2).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleDemo(u.id)}
                className="flex flex-col items-start rounded-lg border border-cyan-500/30 bg-white px-3 py-2 text-left text-xs transition hover:border-cyan-500 dark:bg-slate-900 dark:hover:border-cyan-400"
              >
                <span className="font-semibold text-slate-900 dark:text-white">{u.name}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {u.roleLabel}
                </span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  姓名
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：林大華"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  手機號碼
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912-345-678"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ming@coregrid.tw"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              密碼
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-500">{error}</p>}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-600 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500"
          >
            <ShieldCheck className="h-4 w-4" />
            {mode === 'login' ? '登入會員' : '建立模擬會員並登入'}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
          {mode === 'login' ? (
            <>
              還沒有帳號？{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className="font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
              >
                立即模擬註冊
              </button>
            </>
          ) : (
            <>
              已經有帳號？{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className="font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
              >
                返回登入
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
