import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  MapPin,
  Store,
  Ticket,
  X,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { InvoiceType, Order, PaymentMethod, ShippingMethod } from '../types/store';
import {
  BASE_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  formatTWD,
  getGroupUnitPrice,
} from '../utils/format';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
}

const CONVENIENCE_STORES: Record<'7-11 超商取貨' | '全家超商取貨', string[]> = {
  '7-11 超商取貨': [
    '7-11 敦南門市（台北市大安區敦化南路一段）',
    '7-11 科技大樓門市（台北市大安區復興南路二段）',
    '7-11 逢甲門市（台中市西屯區逢甲路）',
    '7-11 巨蛋門市（高雄市左營區博愛二路）',
  ],
  '全家超商取貨': [
    '全家 光華門市（台北市中正區八德路一段）',
    '全家 板橋新站門市（新北市板橋區縣民大道）',
    '全家 公益門市（台中市西區公益路）',
  ],
};

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ open, onClose }) => {
  const { state, currentUser, placeOrder, simulatePaymentResult, setView } = useStore();

  const defaultAddr =
    currentUser?.addresses.find((a) => a.isDefault) ?? currentUser?.addresses[0];

  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('黑貓宅配');
  const [selectedAddrId, setSelectedAddrId] = useState<string>(defaultAddr?.id ?? 'custom');
  const [customAddress, setCustomAddress] = useState<string>(
    defaultAddr ? `${defaultAddr.city}${defaultAddr.district}${defaultAddr.street}` : ''
  );
  const [selectedStore, setSelectedStore] = useState<string>(
    CONVENIENCE_STORES['7-11 超商取貨'][0]
  );
  const [customerPhone, setCustomerPhone] = useState<string>(currentUser?.phone ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('信用卡');
  const [invoiceType, setInvoiceType] = useState<InvoiceType>('二聯式電子發票');
  const [taxId, setTaxId] = useState<string>('');
  const [promoInput, setPromoInput] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (open && currentUser) {
      const def = currentUser.addresses.find((a) => a.isDefault) ?? currentUser.addresses[0];
      setSelectedAddrId(def?.id ?? 'custom');
      setCustomAddress(def ? `${def.city}${def.district}${def.street}` : '');
      setCustomerPhone(currentUser.phone);
      setError('');
      setCreatedOrder(null);
    }
  }, [open, currentUser]);

  if (!open || !currentUser) return null;

  const subtotal = state.cart.reduce((sum, item) => {
    const prod = state.products.find((p) => p.id === item.productId);
    if (!prod) return sum;
    const camp = item.campaignId
      ? state.campaigns.find((c) => c.id === item.campaignId)
      : undefined;
    const unit =
      item.purchaseMode === 'group' && camp ? getGroupUnitPrice(prod.price, camp) : prod.price;
    return sum + unit * item.quantity;
  }, 0);

  const matchedPromo = state.promoCodes.find(
    (p) =>
      p.code.toUpperCase() === promoInput.trim().toUpperCase() &&
      p.active &&
      subtotal >= p.minSpend
  );
  const discountAmount = matchedPromo
    ? matchedPromo.discountType === 'fixed'
      ? matchedPromo.value
      : Math.round((subtotal * matchedPromo.value) / 100)
    : 0;
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : BASE_SHIPPING_FEE;
  const total = Math.max(0, subtotal - discountAmount + shippingFee);

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let shippingTarget = '';
    if (shippingMethod === '黑貓宅配') {
      if (selectedAddrId !== 'custom') {
        const addr = currentUser.addresses.find((a) => a.id === selectedAddrId);
        shippingTarget = addr ? `${addr.city}${addr.district}${addr.street}` : customAddress;
      } else {
        shippingTarget = customAddress.trim();
      }
      if (!shippingTarget) {
        setError('請選擇或填寫宅配收件地址');
        return;
      }
    } else {
      shippingTarget = selectedStore;
    }

    if (invoiceType === '三聯式統一編號發票' && !/^\d{8}$/.test(taxId.trim())) {
      setError('三聯式發票請輸入 8 碼統一編號');
      return;
    }

    const res = placeOrder({
      paymentMethod,
      shippingMethod,
      shippingTarget,
      invoiceType,
      taxId: invoiceType === '三聯式統一編號發票' ? taxId.trim() : undefined,
      promoCode: matchedPromo?.code,
      customerPhone: customerPhone.trim() || currentUser.phone,
    });

    if (!res.ok || !res.order) {
      setError(res.message || '下單失敗');
      return;
    }

    setCreatedOrder(res.order);
  };

  const liveOrder = createdOrder
    ? state.orders.find((o) => o.id === createdOrder.id) ?? createdOrder
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="結帳與模擬付款"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {liveOrder ? '模擬金流付款閘道' : '安全結帳（台灣電商模擬流程）'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              會員：{currentUser.name} ({currentUser.email})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉結帳視窗"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {liveOrder ? (
          <div className="mt-5 space-y-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-slate-500">訂單編號</span>
                  <div className="font-mono text-base font-bold text-slate-900 dark:text-white">
                    {liveOrder.orderNo}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500">應付總額</span>
                  <div className="text-lg font-bold text-cyan-600 dark:text-cyan-400">
                    {formatTWD(liveOrder.total)}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600 sm:grid-cols-2 dark:border-slate-800 dark:text-slate-300">
                <div>付款方式：{liveOrder.paymentMethod}</div>
                <div>目前付款狀態：{liveOrder.paymentStatus}</div>
                <div>配送方式：{liveOrder.shippingMethod}</div>
                <div>訂單狀態：{liveOrder.status}</div>
                <div className="sm:col-span-2">寄送目標：{liveOrder.shippingTarget}</div>
              </div>
            </div>

            {liveOrder.paymentMethod !== '貨到付款' && liveOrder.paymentStatus !== '已付款' ? (
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-50/70 p-4 dark:bg-cyan-950/30">
                <h3 className="text-sm font-bold text-cyan-800 dark:text-cyan-200">
                  請選擇模擬付款結果
                </h3>
                <p className="mt-1 text-xs text-cyan-700/80 dark:text-cyan-300/80">
                  點擊下方按鈕模擬第三方金流回傳結果，並即時同步更新後台訂單狀態。
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => simulatePaymentResult(liveOrder.id, 'success')}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    模擬付款成功
                  </button>
                  <button
                    type="button"
                    onClick={() => simulatePaymentResult(liveOrder.id, 'fail')}
                    className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    <XCircle className="h-4 w-4" />
                    模擬付款失敗
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
                訂單已成立並進入「待出貨」，後台倉儲已可檢視並處理出貨！
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setView('member');
                }}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                前往會員中心查看訂單
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setView('admin');
                }}
                className="rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500"
              >
                前往後台進行出貨管理
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="mt-5 space-y-5">
            {/* Shipping */}
            <section className="space-y-3">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                <MapPin className="h-4 w-4 text-cyan-500" />
                1. 配送方式與收件資訊
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(['黑貓宅配', '7-11 超商取貨', '全家超商取貨'] as ShippingMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setShippingMethod(m);
                      if (m !== '黑貓宅配') {
                        setSelectedStore(CONVENIENCE_STORES[m][0]);
                      }
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      shippingMethod === m
                        ? 'border-cyan-500 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {shippingMethod === '黑貓宅配' ? (
                <div className="space-y-2">
                  {currentUser.addresses.length > 0 && (
                    <select
                      value={selectedAddrId}
                      onChange={(e) => {
                        setSelectedAddrId(e.target.value);
                        const found = currentUser.addresses.find((a) => a.id === e.target.value);
                        if (found) {
                          setCustomAddress(`${found.city}${found.district}${found.street}`);
                        }
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {currentUser.addresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label} — {a.city}
                          {a.district}
                          {a.street}
                        </option>
                      ))}
                      <option value="custom">+ 手動輸入其他宅配地址</option>
                    </select>
                  )}
                  {(selectedAddrId === 'custom' || currentUser.addresses.length === 0) && (
                    <input
                      type="text"
                      value={customAddress}
                      onChange={(e) => setCustomAddress(e.target.value)}
                      placeholder="請輸入完整縣市、區、路段門牌"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="flex items-center gap-1 text-xs text-slate-500">
                    <Store className="h-3.5 w-3.5" />
                    選擇模擬取貨門市
                  </label>
                  <select
                    value={selectedStore}
                    onChange={(e) => setSelectedStore(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {CONVENIENCE_STORES[shippingMethod].map((store) => (
                      <option key={store} value={store}>
                        {store}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs text-slate-500">收件人聯絡手機</label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </section>

            {/* Payment */}
            <section className="space-y-3">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                <CreditCard className="h-4 w-4 text-cyan-500" />
                2. 付款方式
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['信用卡', 'ATM 虛擬帳號', 'LINE Pay', '貨到付款'] as PaymentMethod[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPaymentMethod(p)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      paymentMethod === p
                        ? 'border-cyan-500 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </section>

            {/* Promo & Invoice */}
            <div className="grid gap-4 sm:grid-cols-2">
              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <Ticket className="h-4 w-4 text-cyan-500" />
                  折扣碼
                </h3>
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="輸入折扣碼（例如 COREGRID100）"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <div className="flex flex-wrap gap-1.5">
                  {state.promoCodes
                    .filter((p) => p.active)
                    .map((p) => (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => setPromoInput(p.code)}
                        className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600 hover:bg-cyan-500/20 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {p.code}
                      </button>
                    ))}
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <FileText className="h-4 w-4 text-cyan-500" />
                  電子發票類型
                </h3>
                <select
                  value={invoiceType}
                  onChange={(e) => setInvoiceType(e.target.value as InvoiceType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="二聯式電子發票">二聯式電子發票（個人）</option>
                  <option value="三聯式統一編號發票">三聯式統一編號發票（公司報帳）</option>
                </select>
                {invoiceType === '三聯式統一編號發票' && (
                  <input
                    type="text"
                    maxLength={8}
                    value={taxId}
                    onChange={(e) => setTaxId(e.target.value)}
                    placeholder="請輸入 8 碼統一編號"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                )}
              </section>
            </div>

            {/* Summary */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>商品小計</span>
                <span>{formatTWD(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="mt-1 flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>折扣碼折抵 ({matchedPromo?.code})</span>
                  <span>-{formatTWD(discountAmount)}</span>
                </div>
              )}
              <div className="mt-1 flex justify-between text-slate-600 dark:text-slate-400">
                <span>運費</span>
                <span>{shippingFee === 0 ? '免運費' : formatTWD(shippingFee)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                <span>應付總額</span>
                <span className="text-cyan-600 dark:text-cyan-400">{formatTWD(total)}</span>
              </div>
            </div>

            {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                返回修改
              </button>
              <button
                type="submit"
                className="rounded-xl bg-cyan-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-cyan-500"
              >
                確認送出訂單
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
