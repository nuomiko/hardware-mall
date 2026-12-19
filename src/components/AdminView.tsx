import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Box,
  CheckSquare,
  ClipboardList,
  Edit3,
  Plus,
  Printer,
  ShieldCheck,
  Tag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../context/StoreContext';
import {
  AdminRole,
  HardwareCategory,
  Order,
  OrderStatus,
  Product,
  RmaStatus,
} from '../types/store';
import { formatDateTime, formatTWD } from '../utils/format';

type AdminTab = 'dashboard' | 'products' | 'orders' | 'groupbuy';

const ROLES: AdminRole[] = ['系統管理員', '倉儲出貨人員', '客服人員'];

export const AdminView: React.FC = () => {
  const {
    state,
    setAdminRole,
    upsertProduct,
    toggleProductActive,
    adjustStock,
    updateOrderStatus,
    batchShipOrders,
    updateRmaStatus,
    upsertCampaign,
    updateBulkInquiryStatus,
    convertInquiryToOrder,
    upsertPromoCode,
    togglePromoCode,
  } = useStore();

  const role = state.adminRole;
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [orderSubTab, setOrderSubTab] = useState<'orders' | 'rma'>('orders');
  const [orderFilter, setOrderFilter] = useState<'全部' | OrderStatus>('全部');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [trackingDraft, setTrackingDraft] = useState<Record<string, string>>({});
  const [printOrder, setPrintOrder] = useState<Order | null>(null);
  const [rmaNotesDraft, setRmaNotesDraft] = useState<Record<string, string>>({});

  // Product modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);

  // New promo form
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoLabel, setNewPromoLabel] = useState('');
  const [newPromoValue, setNewPromoValue] = useState(200);

  const canManageProducts = role === '系統管理員';
  const canAdjustStock = role === '系統管理員' || role === '倉儲出貨人員';
  const canShipOrders = role === '系統管理員' || role === '倉儲出貨人員';
  const canHandleRma = role === '系統管理員' || role === '客服人員';
  const canManageGroupCampaign = role === '系統管理員';
  const canReviewInquiries = role === '系統管理員' || role === '客服人員';

  const visibleTabs: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: '營運儀表板', icon: BarChart3 },
    ...(role !== '客服人員' ? [{ id: 'products' as AdminTab, label: '商品與庫存', icon: Box }] : []),
    { id: 'orders', label: '訂單與出貨 / RMA', icon: ClipboardList },
    ...(role !== '倉儲出貨人員'
      ? [{ id: 'groupbuy' as AdminTab, label: '團購與優惠管理', icon: Users }]
      : []),
  ];

  // Ensure active tab is valid for current role
  const activeTab = visibleTabs.some((t) => t.id === tab) ? tab : 'dashboard';

  // Dashboard metrics
  const validOrders = state.orders.filter((o) => o.status !== '已取消');
  const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
  const pendingShipCount = state.orders.filter((o) => o.status === '待出貨').length;
  const lowStockProducts = state.products.filter((p) => p.stock <= p.safetyStock);
  const avgGroupRate =
    state.campaigns.length > 0
      ? Math.round(
          (state.campaigns.reduce(
            (sum, c) => sum + Math.min(1, c.currentUnits / c.targetUnits),
            0
          ) /
            state.campaigns.length) *
            100
        )
      : 0;

  const categoryRevenueMap: Record<string, number> = {};
  for (const order of validOrders) {
    for (const item of order.items) {
      const prod = state.products.find((p) => p.id === item.productId);
      const cat = prod?.category ?? '其他';
      categoryRevenueMap[cat] = (categoryRevenueMap[cat] ?? 0) + item.lineTotal;
    }
  }
  const categoryChartData = Object.entries(categoryRevenueMap).map(([name, revenue]) => ({
    name: name.replace(/ .*/, ''),
    revenue,
  }));

  const campaignChartData = state.campaigns.map((c) => ({
    name: c.title.split('｜')[0].slice(0, 8),
    已跟團: c.currentUnits,
    目標數: c.targetUnits,
  }));

  const filteredOrders = state.orders.filter((o) =>
    orderFilter === '全部' ? true : o.status === orderFilter
  );

  const toggleOrderSelect = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openNewProductModal = () => {
    setIsNewProduct(true);
    setEditingProduct({
      id: `prod-${Date.now()}`,
      sku: `CG-NEW-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      brand: 'ASUS',
      category: 'CPU 處理器',
      price: 5990,
      stock: 10,
      safetyStock: 3,
      active: true,
      warrantyMonths: 36,
      accentColor: '#06b6d4',
      summary: '全新上架硬體商品',
      specs: { 介面: '標準規格', 保固: '3 年原廠保固' },
      soldCount: 0,
    });
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim()) return;
    upsertProduct(editingProduct);
    setEditingProduct(null);
  };

  const handleAddPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode.trim() || !newPromoLabel.trim()) return;
    upsertPromoCode({
      code: newPromoCode.trim().toUpperCase(),
      label: newPromoLabel.trim(),
      discountType: 'fixed',
      value: Math.max(50, newPromoValue),
      minSpend: 1000,
      active: true,
    });
    setNewPromoCode('');
    setNewPromoLabel('');
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Admin Header & Role Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-blue-600/10 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-cyan-500/15 dark:text-cyan-300">
              Admin Console
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              目前模擬視角：<strong>{role}</strong>
            </span>
          </div>
          <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            CoreGrid 後台營運管理中心
          </h1>
        </div>

        {/* Role Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            權限切換模擬：
          </span>
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setAdminRole(r)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                role === r
                  ? 'border-blue-600 bg-blue-600 text-white dark:border-cyan-500 dark:bg-cyan-600'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {visibleTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === t.id
                  ? 'bg-slate-900 text-white shadow-sm dark:bg-cyan-600'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. Dashboard */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-medium text-slate-500">有效總營收</div>
              <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {formatTWD(totalRevenue)}
              </div>
              <div className="mt-1 text-[11px] text-emerald-600">
                共 {validOrders.length} 筆有效訂單
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-medium text-slate-500">待出貨訂單</div>
              <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-cyan-400">
                {pendingShipCount} 筆
              </div>
              <div className="mt-1 text-[11px] text-slate-500">可前往「訂單與出貨」批次處理</div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-medium text-slate-500">低庫存警示商品</div>
              <div className="mt-2 text-2xl font-bold text-amber-600">
                {lowStockProducts.length} 項
              </div>
              <div className="mt-1 text-[11px] text-slate-500">低於安全庫存水位</div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-medium text-slate-500">進行中團購平均達標率</div>
              <div className="mt-2 text-2xl font-bold text-emerald-600">{avgGroupRate}%</div>
              <div className="mt-1 text-[11px] text-slate-500">
                共 {state.campaigns.filter((c) => c.active).length} 檔階梯團購進行中
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
                各硬體分類營收分佈（TWD）
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatTWD(Number(val))} />
                    <Bar dataKey="revenue" name="營收" fill="#0284c7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
                限時階梯團購累積件數 vs 目標
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={campaignChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="已跟團" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="目標數" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Low stock alerts */}
          {lowStockProducts.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/30">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                低庫存警示清單
              </h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {lowStockProducts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-amber-200 bg-white p-3 text-xs dark:border-amber-900 dark:bg-slate-900"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{p.name}</div>
                      <div className="text-amber-600">
                        剩餘 {p.stock} 件（安全水位 {p.safetyStock}）
                      </div>
                    </div>
                    {canAdjustStock && (
                      <button
                        type="button"
                        onClick={() => adjustStock(p.id, 10)}
                        className="rounded-lg bg-amber-500 px-2.5 py-1 font-semibold text-white hover:bg-amber-400"
                      >
                        補貨 +10
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Products & Inventory */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              商品與庫存管理 ({state.products.length})
            </h2>
            {canManageProducts && (
              <button
                type="button"
                onClick={openNewProductModal}
                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 dark:bg-cyan-600"
              >
                <Plus className="h-4 w-4" />
                新增硬體商品
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">SKU / 品名</th>
                  <th className="px-4 py-3">分類</th>
                  <th className="px-4 py-3">零售價</th>
                  <th className="px-4 py-3">庫存 / 安全水位</th>
                  <th className="px-4 py-3">上架狀態</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-mono text-[11px] text-slate-400">{p.sku}</div>
                      <div className="font-semibold text-slate-900 dark:text-white">{p.name}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.category}</td>
                    <td className="px-4 py-3 font-semibold">{formatTWD(p.price)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {canAdjustStock && (
                          <button
                            type="button"
                            onClick={() => adjustStock(p.id, -1)}
                            className="rounded border border-slate-200 px-1.5 py-0.5 hover:bg-slate-100 dark:border-slate-700"
                          >
                            -
                          </button>
                        )}
                        <span
                          className={`font-mono font-bold ${
                            p.stock <= p.safetyStock ? 'text-amber-600' : 'text-emerald-600'
                          }`}
                        >
                          {p.stock}
                        </span>
                        {canAdjustStock && (
                          <button
                            type="button"
                            onClick={() => adjustStock(p.id, 1)}
                            className="rounded border border-slate-200 px-1.5 py-0.5 hover:bg-slate-100 dark:border-slate-700"
                          >
                            +
                          </button>
                        )}
                        <span className="text-[11px] text-slate-400">/ {p.safetyStock}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={!canManageProducts}
                        onClick={() => toggleProductActive(p.id)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          p.active
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-slate-200 text-slate-500 dark:bg-slate-800'
                        }`}
                      >
                        {p.active ? '上架中' : '已下架'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canManageProducts ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewProduct(false);
                            setEditingProduct({ ...p });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                        >
                          <Edit3 className="h-3 w-3" />
                          編輯
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">唯讀價格</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Orders, Shipping & Lightweight RMA */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setOrderSubTab('orders')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  orderSubTab === 'orders'
                    ? 'bg-slate-900 text-white dark:bg-cyan-600'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                訂單與出貨管理 ({state.orders.length})
              </button>
              <button
                type="button"
                onClick={() => setOrderSubTab('rma')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  orderSubTab === 'rma'
                    ? 'bg-slate-900 text-white dark:bg-cyan-600'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                RMA 保固申請處理 ({state.rmaRequests.length})
              </button>
            </div>

            {orderSubTab === 'orders' && canShipOrders && selectedOrderIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  batchShipOrders(selectedOrderIds);
                  setSelectedOrderIds([]);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <CheckSquare className="h-4 w-4" />
                批次出貨 ({selectedOrderIds.length} 筆)
              </button>
            )}
          </div>

          {orderSubTab === 'orders' ? (
            <>
              <div className="flex flex-wrap gap-2">
                {(['全部', '待付款', '待出貨', '已出貨', '已完成', '已取消'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderFilter(st)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        orderFilter === st
                          ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:border-cyan-500 dark:text-cyan-300'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              <div className="space-y-3">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {canShipOrders && order.status === '待出貨' && (
                          <input
                            type="checkbox"
                            checked={selectedOrderIds.includes(order.id)}
                            onChange={() => toggleOrderSelect(order.id)}
                            aria-label={`選取訂單 ${order.orderNo}`}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        )}
                        <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                          {order.orderNo}
                        </span>
                        <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-cyan-300">
                          {order.status}
                        </span>
                        <span className="text-xs text-slate-500">
                          {order.customerName} · {order.paymentMethod}（{order.paymentStatus}）
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {formatTWD(order.total)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPrintOrder(order)}
                          className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          出貨單
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                      {order.items.map((i) => `${i.productName} ×${i.quantity}`).join('、')}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                      <div className="text-slate-500">
                        {order.shippingMethod}：{order.shippingTarget}
                        {order.trackingNumber && (
                          <span className="ml-2 font-mono text-emerald-600">
                            ｜單號 {order.trackingNumber}
                          </span>
                        )}
                      </div>

                      {canShipOrders && (
                        <div className="flex flex-wrap items-center gap-2">
                          {order.status === '待付款' && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order.id, '待出貨')}
                              className="rounded-lg bg-slate-800 px-2.5 py-1 text-white hover:bg-slate-700"
                            >
                              手動確認收款
                            </button>
                          )}
                          {order.status === '待出貨' && (
                            <>
                              <input
                                type="text"
                                value={trackingDraft[order.id] ?? ''}
                                onChange={(e) =>
                                  setTrackingDraft((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                placeholder="物流單號 (選填)"
                                className="w-36 rounded-lg border border-slate-300 px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateOrderStatus(
                                    order.id,
                                    '已出貨',
                                    trackingDraft[order.id] ||
                                      `CG-EXP-${Math.floor(100000 + Math.random() * 900000)}`
                                  )
                                }
                                className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-500"
                              >
                                <Truck className="h-3.5 w-3.5" />
                                標記已出貨
                              </button>
                            </>
                          )}
                          {order.status === '已出貨' && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order.id, '已完成')}
                              className="rounded-lg bg-blue-600 px-3 py-1 font-semibold text-white hover:bg-blue-500"
                            >
                              標記已完成
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {state.rmaRequests.map((rma) => (
                <div
                  key={rma.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {rma.rmaNo}
                      </span>
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                        {rma.status}
                      </span>
                      <span className="text-slate-500">
                        申請人：{rma.customerName} · 訂單 {rma.orderNo}
                      </span>
                    </div>
                    <span className="text-slate-400">{formatDateTime(rma.createdAt)}</span>
                  </div>

                  <div className="mt-2 font-semibold text-slate-800 dark:text-slate-200">
                    {rma.productName}（{rma.issueType}｜SN: {rma.serialHint}）
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{rma.description}</p>

                  {canHandleRma && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <input
                        type="text"
                        value={rmaNotesDraft[rma.id] ?? rma.adminNote ?? ''}
                        onChange={(e) =>
                          setRmaNotesDraft((prev) => ({ ...prev, [rma.id]: e.target.value }))
                        }
                        placeholder="輸入客服/工程師處理備註..."
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                      {(['處理中', '已核准/換貨中', '已結案', '已駁回'] as RmaStatus[]).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              updateRmaStatus(rma.id, st, rmaNotesDraft[rma.id] ?? rma.adminNote)
                            }
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-blue-600 hover:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            {st}
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Group-Buy, Inquiries & Promos */}
      {activeTab === 'groupbuy' && (
        <div className="space-y-6">
          {/* Tiered Campaigns */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              限時階梯團購活動管理
            </h2>
            <div className="mt-3 space-y-3">
              {state.campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{camp.title}</div>
                    <div className="mt-0.5 text-slate-500">
                      進度：{camp.currentUnits} / {camp.targetUnits} 件 · 門檻：
                      {camp.tiers.map((t) => t.label).join(' / ')}
                    </div>
                  </div>
                  {canManageGroupCampaign && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          upsertCampaign({
                            ...camp,
                            endsAt: new Date(
                              new Date(camp.endsAt).getTime() + 24 * 3600 * 1000
                            ).toISOString(),
                          })
                        }
                        className="rounded-lg border border-slate-200 px-2.5 py-1 hover:bg-slate-100 dark:border-slate-700"
                      >
                        延長 24h
                      </button>
                      <button
                        type="button"
                        onClick={() => upsertCampaign({ ...camp, active: !camp.active })}
                        className={`rounded-lg px-2.5 py-1 font-semibold ${
                          camp.active
                            ? 'bg-emerald-500/15 text-emerald-700'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {camp.active ? '進行中' : '已暫停'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Bulk Inquiries */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              企業 / 社群批購詢價單審核 ({state.bulkInquiries.length})
            </h2>
            <div className="mt-3 space-y-3">
              {state.bulkInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {inq.companyOrGroupName}
                      </span>
                      <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-semibold text-indigo-700 dark:text-indigo-300">
                        {inq.status}
                      </span>
                    </div>
                    <div className="mt-1 text-slate-600 dark:text-slate-300">
                      {inq.productName} × {inq.quantity} 件 · 期望預算 {formatTWD(inq.targetBudget)}
                    </div>
                    <div className="mt-0.5 text-slate-400">
                      聯絡：{inq.contactName} ({inq.contactPhone}) · {inq.notes}
                    </div>
                  </div>

                  {canReviewInquiries && inq.status !== '已轉訂單' && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => updateBulkInquiryStatus(inq.id, '已報價')}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 hover:bg-slate-100 dark:border-slate-700"
                      >
                        標記已報價
                      </button>
                      <button
                        type="button"
                        onClick={() => convertInquiryToOrder(inq.id)}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-500"
                      >
                        核准轉為訂單
                      </button>
                      <button
                        type="button"
                        onClick={() => updateBulkInquiryStatus(inq.id, '已婉拒')}
                        className="rounded-lg border border-rose-300 px-2.5 py-1.5 text-rose-500 hover:bg-rose-50"
                      >
                        婉拒
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Promo Codes */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <Tag className="h-4 w-4 text-blue-600" />
              全館折扣碼管理
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {state.promoCodes.map((p) => (
                <div
                  key={p.code}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                >
                  <div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white">
                      {p.code}
                    </div>
                    <div className="text-slate-500">{p.label}</div>
                  </div>
                  {canManageGroupCampaign && (
                    <button
                      type="button"
                      onClick={() => togglePromoCode(p.code)}
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${
                        p.active ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {p.active ? '啟用中' : '停用'}
                    </button>
                  )}
                </div>
              ))}
            </div>

            {canManageGroupCampaign && (
              <form onSubmit={handleAddPromo} className="mt-4 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newPromoCode}
                  onChange={(e) => setNewPromoCode(e.target.value)}
                  placeholder="折扣碼 (如 VIP200)"
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs uppercase dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="text"
                  value={newPromoLabel}
                  onChange={(e) => setNewPromoLabel(e.target.value)}
                  placeholder="活動說明"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="number"
                  value={newPromoValue}
                  onChange={(e) => setNewPromoValue(Number(e.target.value))}
                  className="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white dark:bg-cyan-600"
                >
                  新增折扣碼
                </button>
              </form>
            )}
          </section>
        </div>
      )}

      {/* Product Edit/Create Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-lg space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isNewProduct ? '新增硬體商品' : '編輯商品資料'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="mb-1 block font-medium">商品名稱 *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">分類</label>
                <select
                  value={editingProduct.category}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      category: e.target.value as HardwareCategory,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  {(
                    [
                      'CPU 處理器',
                      'GPU 顯示卡',
                      'RAM 記憶體',
                      'SSD 固態硬碟',
                      '主機板',
                      '電源供應器',
                      '機殼與散熱',
                    ] as HardwareCategory[]
                  ).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">品牌</label>
                <input
                  type="text"
                  value={editingProduct.brand}
                  onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">零售價（NT$）</label>
                <input
                  type="number"
                  min={1}
                  value={editingProduct.price}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">庫存數量</label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.stock}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block font-medium">商品簡介</label>
                <textarea
                  rows={2}
                  value={editingProduct.summary}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, summary: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold"
              >
                取消
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                儲存商品
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mock Print Shipping Slip Modal */}
      {printOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-3">
              <div>
                <div className="text-base font-bold">CoreGrid 硬體嚴選｜出貨明細單</div>
                <div className="font-mono text-slate-500">訂單編號：{printOrder.orderNo}</div>
              </div>
              <button
                type="button"
                onClick={() => setPrintOrder(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 space-y-1">
              <div>收件人：{printOrder.customerName} ({printOrder.customerPhone})</div>
              <div>配送方式：{printOrder.shippingMethod}</div>
              <div>寄送目標：{printOrder.shippingTarget}</div>
              <div>物流單號：{printOrder.trackingNumber || '尚未產生'}</div>
            </div>
            <div className="mt-4 border-t border-slate-200 pt-3">
              {printOrder.items.map((i, idx) => (
                <div key={idx} className="flex justify-between py-1">
                  <span>
                    [{i.sku}] {i.productName} × {i.quantity}
                  </span>
                  <span className="font-mono">{formatTWD(i.lineTotal)}</span>
                </div>
              ))}
              <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-sm font-bold">
                <span>應收/總金額</span>
                <span>{formatTWD(printOrder.total)}</span>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
              >
                呼叫瀏覽器列印
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
