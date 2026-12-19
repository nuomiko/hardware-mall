import React, { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Package,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { RmaRequest } from '../types/store';
import { formatDateTime, formatTWD } from '../utils/format';

export const MemberCenterView: React.FC = () => {
  const {
    state,
    currentUser,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    simulatePaymentResult,
    cancelOrder,
    submitRma,
    setView,
  } = useStore();

  const [tab, setTab] = useState<'orders' | 'groups' | 'addresses' | 'rma'>('orders');

  // Address form
  const [addrLabel, setAddrLabel] = useState('');
  const [addrRecipient, setAddrRecipient] = useState(currentUser?.name ?? '');
  const [addrPhone, setAddrPhone] = useState(currentUser?.phone ?? '');
  const [addrCity, setAddrCity] = useState('台北市');
  const [addrDistrict, setAddrDistrict] = useState('');
  const [addrStreet, setAddrStreet] = useState('');

  // RMA form
  const myOrders = state.orders.filter((o) => o.userId === currentUser?.id);
  const eligibleRmaOrders = myOrders.filter(
    (o) => o.status === '已出貨' || o.status === '已完成'
  );
  const [rmaOrderId, setRmaOrderId] = useState(eligibleRmaOrders[0]?.id ?? '');
  const [rmaProductId, setRmaProductId] = useState(
    eligibleRmaOrders[0]?.items[0]?.productId ?? ''
  );
  const [rmaSerial, setRmaSerial] = useState('');
  const [rmaIssueType, setRmaIssueType] = useState<RmaRequest['issueType']>('保固維修');
  const [rmaDesc, setRmaDesc] = useState('');

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-sm text-slate-500">請先登入會員後再進入會員中心。</p>
        <button
          type="button"
          onClick={() => setView('storefront')}
          className="mt-4 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white"
        >
          返回前台商城
        </button>
      </div>
    );
  }

  const myRmas = state.rmaRequests.filter((r) => r.userId === currentUser.id);
  const myGroupOrders = myOrders.filter((o) => o.hasGroupBatch);
  const myHostedRooms = state.groupRooms.filter((r) => r.hostUserId === currentUser.id);

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrDistrict.trim() || !addrStreet.trim()) return;
    addAddress({
      label: addrLabel.trim(),
      recipient: addrRecipient.trim() || currentUser.name,
      phone: addrPhone.trim() || currentUser.phone,
      city: addrCity,
      district: addrDistrict.trim(),
      street: addrStreet.trim(),
      isDefault: currentUser.addresses.length === 0,
    });
    setAddrLabel('');
    setAddrDistrict('');
    setAddrStreet('');
  };

  const handleRmaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rmaOrderId || !rmaProductId || !rmaDesc.trim()) return;
    const res = submitRma({
      orderId: rmaOrderId,
      productId: rmaProductId,
      serialHint: rmaSerial,
      issueType: rmaIssueType,
      description: rmaDesc,
    });
    if (res.ok) {
      setRmaSerial('');
      setRmaDesc('');
    }
  };

  const selectedRmaOrder = eligibleRmaOrders.find((o) => o.id === rmaOrderId);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-600 dark:text-cyan-300">
            {currentUser.roleLabel}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {currentUser.name} 的會員中心
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {currentUser.email} · {currentUser.phone}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'orders', label: `歷史訂單 (${myOrders.length})`, icon: Package },
            { id: 'groups', label: '團購紀錄', icon: Users },
            { id: 'addresses', label: `收件地址簿 (${currentUser.addresses.length})`, icon: MapPin },
            { id: 'rma', label: `售後保固 / RMA (${myRmas.length})`, icon: ShieldAlert },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {myOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-800">
              尚無歷史訂單
            </div>
          ) : (
            myOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                      {order.orderNo}
                    </span>
                    <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                      {order.status}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {order.paymentMethod}（{order.paymentStatus}）
                    </span>
                    {order.hasRetailBatch && (
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        零售批次
                      </span>
                    )}
                    {order.hasGroupBatch && (
                      <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                        團購批次
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400">{formatDateTime(order.createdAt)}</div>
                </div>

                <div className="mt-3 space-y-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-200">
                        {item.productName} × {item.quantity}
                        {item.groupRoomCode ? `（團號 ${item.groupRoomCode}）` : ''}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatTWD(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <div className="space-y-0.5 text-slate-500 dark:text-slate-400">
                    <div>
                      配送：{order.shippingMethod} → {order.shippingTarget}
                    </div>
                    {order.trackingNumber && (
                      <div className="font-mono text-emerald-600 dark:text-emerald-400">
                        物流單號：{order.trackingNumber}
                      </div>
                    )}
                    <div>
                      發票：{order.invoiceType}
                      {order.taxId ? `（統編 ${order.taxId}）` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-2 text-sm font-bold text-cyan-600 dark:text-cyan-400">
                      總計 {formatTWD(order.total)}
                    </span>
                    {order.status === '待付款' && order.paymentMethod !== '貨到付款' && (
                      <>
                        <button
                          type="button"
                          onClick={() => simulatePaymentResult(order.id, 'success')}
                          className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          模擬付款成功
                        </button>
                        <button
                          type="button"
                          onClick={() => simulatePaymentResult(order.id, 'fail')}
                          className="flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          模擬失敗
                        </button>
                      </>
                    )}
                    {(order.status === '待付款' || order.status === '待出貨') && (
                      <button
                        type="button"
                        onClick={() => cancelOrder(order.id)}
                        className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                      >
                        取消訂單
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Groups Tab */}
      {tab === 'groups' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              我發起的團主開團 ({myHostedRooms.length})
            </h2>
            <div className="mt-3 space-y-3">
              {myHostedRooms.length === 0 ? (
                <p className="text-xs text-slate-500">尚未建立過團主開團。</p>
              ) : (
                myHostedRooms.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="flex justify-between font-semibold">
                      <span>{r.title}</span>
                      <span className="font-mono text-cyan-600 dark:text-cyan-400">{r.code}</span>
                    </div>
                    <div className="mt-1 text-slate-500">
                      進度：{r.currentUnits} / {r.targetUnits} 件 · 參與 {r.members.length} 人
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              我的跟團訂單 ({myGroupOrders.length})
            </h2>
            <div className="mt-3 space-y-3">
              {myGroupOrders.length === 0 ? (
                <p className="text-xs text-slate-500">尚無跟團訂單紀錄。</p>
              ) : (
                myGroupOrders.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="flex justify-between font-semibold">
                      <span className="font-mono">{o.orderNo}</span>
                      <span className="text-cyan-600 dark:text-cyan-400">{o.status}</span>
                    </div>
                    <div className="mt-1 text-slate-500">
                      {o.items.map((i) => `${i.productName} ×${i.quantity}`).join('、')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            {currentUser.addresses.map((addr) => (
              <div
                key={addr.id}
                className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{addr.label}</span>
                    {addr.isDefault && (
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        預設
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-slate-600 dark:text-slate-300">
                    {addr.recipient} · {addr.phone}
                  </div>
                  <div className="mt-0.5 text-slate-500">
                    {addr.city}
                    {addr.district}
                    {addr.street}
                  </div>
                </div>
                <div className="flex gap-2">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => setDefaultAddress(addr.id)}
                      className="text-xs font-medium text-cyan-600 hover:underline dark:text-cyan-400"
                    >
                      設預設
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteAddress(addr.id)}
                    aria-label="刪除地址"
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <Plus className="h-4 w-4 text-cyan-500" />
              新增收件地址
            </h3>
            <input
              type="text"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="標籤（如：住家、工作室）"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={addrRecipient}
                onChange={(e) => setAddrRecipient(e.target.value)}
                placeholder="收件人"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="tel"
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="手機"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="縣市"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="text"
                value={addrDistrict}
                onChange={(e) => setAddrDistrict(e.target.value)}
                placeholder="鄉鎮市區"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <input
              type="text"
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              placeholder="路街巷弄門牌樓層"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-cyan-600 py-2.5 text-xs font-semibold text-white hover:bg-cyan-500"
            >
              儲存地址
            </button>
          </form>
        </div>
      )}

      {/* RMA Tab */}
      {tab === 'rma' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              我的售後保固 / RMA 申請紀錄
            </h2>
            {myRmas.length === 0 ? (
              <p className="text-xs text-slate-500">尚無售後保固申請。</p>
            ) : (
              myRmas.map((rma) => (
                <div
                  key={rma.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {rma.rmaNo}
                    </span>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-600 dark:text-amber-400">
                      {rma.status}
                    </span>
                  </div>
                  <div className="mt-1.5 font-semibold text-slate-700 dark:text-slate-200">
                    {rma.productName}（{rma.issueType}）
                  </div>
                  <div className="mt-1 text-slate-500">訂單：{rma.orderNo} · SN：{rma.serialHint}</div>
                  <p className="mt-2 text-slate-600 dark:text-slate-300">{rma.description}</p>
                  {rma.adminNote && (
                    <div className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px] text-cyan-700 dark:bg-slate-800 dark:text-cyan-300">
                      客服/工程師回覆：{rma.adminNote}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleRmaSubmit}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              申請新品瑕疵 / 保固維修 (RMA)
            </h3>
            {eligibleRmaOrders.length === 0 ? (
              <p className="text-xs text-slate-500">
                目前沒有「已出貨」或「已完成」的訂單可申請保固。
              </p>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium">選擇訂單</label>
                  <select
                    value={rmaOrderId}
                    onChange={(e) => {
                      setRmaOrderId(e.target.value);
                      const ord = eligibleRmaOrders.find((o) => o.id === e.target.value);
                      if (ord?.items[0]) setRmaProductId(ord.items[0].productId);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {eligibleRmaOrders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNo}（{o.status}）
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">選擇硬體商品</label>
                  <select
                    value={rmaProductId}
                    onChange={(e) => setRmaProductId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {(selectedRmaOrder?.items ?? []).map((i) => (
                      <option key={i.productId} value={i.productId}>
                        {i.productName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">申請類型</label>
                    <select
                      value={rmaIssueType}
                      onChange={(e) => setRmaIssueType(e.target.value as RmaRequest['issueType'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="保固維修">保固維修</option>
                      <option value="新品瑕疵 DOA">新品瑕疵 DOA</option>
                      <option value="規格/型號退換">規格/型號退換</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">硬體序號 SN</label>
                    <input
                      type="text"
                      value={rmaSerial}
                      onChange={(e) => setRmaSerial(e.target.value)}
                      placeholder="例如 98X3D-TW-019"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">故障現象描述 *</label>
                  <textarea
                    rows={3}
                    value={rmaDesc}
                    onChange={(e) => setRmaDesc(e.target.value)}
                    placeholder="請簡述故障情況（例如無法過電、開機無畫面）"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-cyan-600 py-2.5 text-xs font-semibold text-white hover:bg-cyan-500"
                >
                  送出 RMA 申請（同步至後台）
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </main>
  );
};
