import React, { useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { StorefrontView } from './components/StorefrontView';
import { MemberCenterView } from './components/MemberCenterView';
import { AdminView } from './components/AdminView';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { CheckoutModal } from './components/CheckoutModal';

const MallShell: React.FC = () => {
  const { currentUser, view, toast } = useStore();
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [pendingCheckoutAfterLogin, setPendingCheckoutAfterLogin] = useState(false);

  const handleOpenCheckout = () => {
    setCartOpen(false);
    if (!currentUser) {
      setAuthReason('結帳前必須先登入會員帳號（可使用一鍵示範帳號快速登入）。');
      setPendingCheckoutAfterLogin(true);
      setAuthOpen(true);
      return;
    }
    setCheckoutOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-[#080d18] dark:text-slate-100">
      <Navbar
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => {
          setAuthReason(undefined);
          setPendingCheckoutAfterLogin(false);
          setAuthOpen(true);
        }}
      />

      {view === 'storefront' && (
        <StorefrontView
          onRequireLogin={(reason) => {
            setAuthReason(reason);
            setPendingCheckoutAfterLogin(false);
            setAuthOpen(true);
          }}
        />
      )}
      {view === 'member' && <MemberCenterView />}
      {view === 'admin' && <AdminView />}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckout={handleOpenCheckout}
      />

      <AuthModal
        open={authOpen}
        reason={authReason}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => {
          if (pendingCheckoutAfterLogin) {
            setPendingCheckoutAfterLogin(false);
            setCheckoutOpen(true);
          }
        }}
      />

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-3 text-xs font-semibold shadow-xl backdrop-blur-md ${
            toast.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-600 text-white'
              : toast.type === 'error'
                ? 'border-rose-500/40 bg-rose-600 text-white'
                : 'border-slate-700 bg-slate-900 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <StoreProvider>
      <MallShell />
    </StoreProvider>
  );
}

export default App;
