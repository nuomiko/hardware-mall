import React, { useState } from 'react';
import { Check, Shield, ShoppingCart, Users, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { GroupBuyCampaign, Product } from '../types/store';
import { formatTWD, getActiveTier, getGroupUnitPrice } from '../utils/format';

interface ProductDetailModalProps {
  product: Product | null;
  campaign?: GroupBuyCampaign;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  campaign,
  onClose,
}) => {
  const { addToCart } = useStore();
  const [qty, setQty] = useState(1);

  if (!product) return null;

  const tierInfo = campaign ? getActiveTier(campaign) : null;
  const groupPrice = campaign ? getGroupUnitPrice(product.price, campaign) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {product.category}
              </span>
              <span className="font-mono text-[11px] text-slate-400">SKU: {product.sku}</span>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                <Shield className="h-3 w-3" />
                原廠保固 {product.warrantyMonths} 個月
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉商品詳情"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {product.summary}
        </p>

        {/* Pricing box */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              一般零售價（現貨即時出貨）
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {formatTWD(product.price)}
              </span>
              {product.originalPrice && (
                <span className="text-xs text-slate-400 line-through">
                  {formatTWD(product.originalPrice)}
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              目前庫存：<span className="font-semibold text-emerald-600 dark:text-emerald-400">{product.stock}</span> 件
            </div>
          </div>

          {campaign && groupPrice !== null && (
            <div className="rounded-xl border border-cyan-500/40 bg-cyan-50/70 p-4 dark:bg-cyan-950/30">
              <div className="flex items-center justify-between text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  限時階梯團購價
                </span>
                <span>{tierInfo?.currentTier ? tierInfo.currentTier.label : '揪團累積中'}</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-cyan-700 dark:text-cyan-300">
                  {formatTWD(groupPrice)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  已累積 {campaign.currentUnits} / {campaign.targetUnits} 件
                </span>
              </div>
              <div className="mt-1 text-[11px] text-cyan-700/80 dark:text-cyan-300/80">
                {tierInfo?.nextTier
                  ? `再 ${tierInfo.nextTier.minUnits - campaign.currentUnits} 件解鎖「${tierInfo.nextTier.label}」`
                  : '已解鎖最高團購折扣！'}
              </div>
            </div>
          )}
        </div>

        {/* Specs Table */}
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            硬體規格表
          </h3>
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {Object.entries(product.specs).map(([k, v]) => (
                  <tr key={k} className="bg-white dark:bg-slate-900/60">
                    <th className="w-1/3 bg-slate-50 px-3 py-2 font-medium text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                      {k}
                    </th>
                    <td className="px-3 py-2 font-mono text-slate-800 dark:text-slate-200">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Purchase controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">數量</span>
            <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-2.5 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                -
              </button>
              <span className="w-8 text-center text-sm font-semibold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                className="px-2.5 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => {
                addToCart(product.id, qty, 'retail');
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              零售價加入購物車
            </button>
            {campaign && (
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product.id, qty, 'group', campaign.id);
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                以團購價加入
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
