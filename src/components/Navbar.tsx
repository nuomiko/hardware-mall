import React from 'react';
import {
  Cpu,
  LayoutDashboard,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface NavbarProps {
  onOpenCart: () => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenCart, onOpenAuth }) => {
  const { state, currentUser, view, setView, isDark, toggleTheme, logout, resetDemoData } =
    useStore();

  const cartCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-[#0b1120]/90">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => setView('storefront')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-lg"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-sm shadow-cyan-500/20">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              CoreGrid <span className="text-cyan-600 dark:text-cyan-400">硬體嚴選</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              電腦硬體零售 × 限時階梯團購原型
            </div>
          </div>
        </button>

        {/* View Switcher */}
        <nav
          aria-label="主要視角切換"
          className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900/90"
        >
          <button
            type="button"
            onClick={() => setView('storefront')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              view === 'storefront'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-cyan-500/20 dark:text-cyan-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            前台商城
          </button>
          <button
            type="button"
            onClick={() => {
              if (!currentUser) {
                onOpenAuth();
              } else {
                setView('member');
              }
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              view === 'member'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-cyan-500/20 dark:text-cyan-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <UserIcon className="h-3.5 w-3.5" />
            會員中心
          </button>
          <button
            type="button"
            onClick={() => setView('admin')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              view === 'admin'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-cyan-500/20 dark:text-cyan-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            後台管理
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? '切換為淺色模式' : '切換為深色模式'}
            aria-label={isDark ? '切換為淺色模式' : '切換為深色模式'}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={resetDemoData}
            title="重設所有示範資料與庫存"
            className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 sm:flex dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重設資料
          </button>

          {currentUser ? (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setView('member')}
                className="flex items-center gap-1.5 font-medium text-slate-800 hover:text-cyan-600 dark:text-slate-200 dark:hover:text-cyan-400"
              >
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                {currentUser.name}
              </button>
              <button
                type="button"
                onClick={logout}
                title="登出"
                aria-label="登出"
                className="ml-1 text-slate-400 hover:text-rose-500"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300"
            >
              <LogIn className="h-3.5 w-3.5" />
              會員登入
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="開啟購物車"
            className="relative flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-cyan-500"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">購物車</span>
            {cartCount > 0 && (
              <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-cyan-700">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
