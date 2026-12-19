import React from 'react';
import { ArrowRight, Package, ShoppingCart, Trash2, Truck, Users, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  BASE_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  formatTWD,
  getGroupUnitPrice,
} from '../utils/format';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ open, onClose, onCheckout }) => {
  const { state, updateCartQty, removeCartItem, clearCart } = useStore();

  if (!open) return null;

  const detailed = state.cart
    .map((item) => {
      const product = state.products.find((p) => p.id === item.productId);
      if (!product) return null;
      const campaign = item.campaignId
        ? state.campaigns.find((c) => c.id === item.campaignId)
        : undefined;
      const unitPrice =
        item.purchaseMode === 'group' && campaign
          ? getGroupUnitPrice(product.price, campaign)
          : product.price;
      return {
        ...item,
        product,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = detailed.reduce((sum, i) => sum + i.lineTotal, 0);
  const hasRetail = detailed.some((i) => i.purchaseMode === 'retail');
  const hasGroup = detailed.some((i) => i.purchaseMode === 'group');
  const freeProgress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingFee = subtotal === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : BASE_SHIPPING_FEE;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm">
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        role="dialog"
        aria-modal="true"
        aria-label="購物車"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-cyan-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              購物車 ({detailed.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {detailed.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-slate-400 hover:text-rose-500"
              >
                清空
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉購物車"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Free shipping progress */}
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <Truck className="h-3.5 w-3.5 text-cyan-500" />
              {remainingForFree === 0
                ? '已達滿額免運門檻！'
                : `再湊 ${formatTWD(remainingForFree)} 即享免運（滿 ${formatTWD(FREE_SHIPPING_THRESHOLD)}）`}
            </span>
            <span className="font-mono text-[11px] text-cyan-600 dark:text-cyan-400">
              {freeProgress}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all"
              style={{ width: `${freeProgress}%` }}
            />
          </div>
        </div>

        {/* Mixed batch hint */}
        {hasRetail && hasGroup && (
          <div className="mx-5 mt-3 rounded-xl border border-amber-500/30 bg-amber-50 px-3 py-2 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            購物車同時包含「零售現貨」與「團購預排」商品，結帳後系統將自動標記出貨批次（現貨優先寄出）。
          </div>
        )}

        {/* Cart items */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {detailed.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
              <Package className="mb-2 h-10 w-10 opacity-40" />
              <p className="text-sm font-medium">購物車目前是空的</p>
              <p className="mt-1 text-xs">快去挑選硬體零件或加入限時階梯團購吧！</p>
            </div>
          ) : (
            detailed.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.purchaseMode === 'group' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-600 dark:text-cyan-300">
                          <Users className="h-2.5 w-2.5" />
                          團購預排
                        </span>
                      ) : (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                          零售現貨
                        </span>
                      )}
                      {item.groupRoomCode && (
                        <span className="font-mono text-[10px] text-slate-400">
                          團號 {item.groupRoomCode}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                      {item.product.name}
                    </h3>
                    <div className="mt-1 text-xs font-bold text-cyan-600 dark:text-cyan-400">
                      {formatTWD(item.unitPrice)} / 件
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCartItem(item.id)}
                    aria-label="移除商品"
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, item.quantity - 1)}
                      className="px-2 py-0.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      -
                    </button>
                    <span className="w-7 text-center text-xs font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, item.quantity + 1)}
                      className="px-2 py-0.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      +
                    </button>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {formatTWD(item.lineTotal)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-950/80">
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>商品小計</span>
              <span>{formatTWD(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>預估運費</span>
              <span>{shippingFee === 0 ? '免運費' : formatTWD(shippingFee)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-white">
              <span>預估總金額</span>
              <span className="text-cyan-600 dark:text-cyan-400">
                {formatTWD(subtotal + shippingFee)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={detailed.length === 0}
            onClick={onCheckout}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            前往結帳
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
