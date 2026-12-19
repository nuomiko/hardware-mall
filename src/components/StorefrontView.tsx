import React, { useEffect, useState } from 'react';
import {
  Building2,
  Clock,
  Copy,
  Flame,
  Plus,
  Search,
  Share2,
  ShoppingCart,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { GroupBuyCampaign, HardwareCategory, Product } from '../types/store';
import {
  formatCountdown,
  formatTWD,
  getActiveTier,
  getGroupUnitPrice,
} from '../utils/format';
import { ProductDetailModal } from './ProductDetailModal';

interface StorefrontViewProps {
  onRequireLogin: (reason: string) => void;
}

const CATEGORIES: ('全部' | HardwareCategory)[] = [
  '全部',
  'CPU 處理器',
  'GPU 顯示卡',
  'RAM 記憶體',
  'SSD 固態硬碟',
  '主機板',
  '電源供應器',
  '機殼與散熱',
];

export const StorefrontView: React.FC<StorefrontViewProps> = ({ onRequireLogin }) => {
  const { state, currentUser, addToCart, createGroupRoom, submitBulkInquiry, showToast } =
    useStore();

  const [nowMs, setNowMs] = useState(Date.now());
  const [groupTab, setGroupTab] = useState<'tiered' | 'rooms' | 'bulk'>('tiered');
  const [category, setCategory] = useState<'全部' | HardwareCategory>('全部');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc'>('popular');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Create group room state
  const [newRoomCampaignId, setNewRoomCampaignId] = useState(
    state.campaigns[0]?.id ?? ''
  );
  const [newRoomTitle, setNewRoomTitle] = useState('');

  // Bulk inquiry form state
  const [inqCompany, setInqCompany] = useState('');
  const [inqContact, setInqContact] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqProdId, setInqProdId] = useState(state.products[0]?.id ?? '');
  const [inqQty, setInqQty] = useState(10);
  const [inqBudget, setInqBudget] = useState(50000);
  const [inqNotes, setInqNotes] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const activeProducts = state.products.filter((p) => p.active);

  const filteredProducts = activeProducts
    .filter((p) => (category === '全部' ? true : p.category === category))
    .filter((p) => {
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return b.soldCount - a.soldCount;
    });

  const getCampaignForProduct = (productId: string): GroupBuyCampaign | undefined =>
    state.campaigns.find((c) => c.productId === productId && c.active);

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireLogin('發起「團主開團」前請先登入會員帳號。');
      return;
    }
    const res = createGroupRoom(newRoomCampaignId, newRoomTitle);
    if (res.ok) {
      setNewRoomTitle('');
    }
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = state.products.find((p) => p.id === inqProdId);
    if (!prod || !inqCompany.trim() || !inqContact.trim()) {
      showToast('請填寫公司/社群名稱與聯絡人', 'error');
      return;
    }
    submitBulkInquiry({
      companyOrGroupName: inqCompany.trim(),
      contactName: inqContact.trim(),
      contactEmail: inqEmail.trim() || 'contact@example.com',
      contactPhone: inqPhone.trim() || '0900-000-000',
      productId: prod.id,
      productName: prod.name,
      quantity: Math.max(5, inqQty),
      targetBudget: Math.max(1000, inqBudget),
      notes: inqNotes.trim() || '無備註',
    });
    setInqCompany('');
    setInqContact('');
    setInqEmail('');
    setInqPhone('');
    setInqNotes('');
  };

  return (
    <main className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-[#0d172a] to-[#0a1f33] p-6 text-white shadow-xl sm:p-10 dark:border-slate-800">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
            <Zap className="h-3.5 w-3.5" />
            CoreGrid 硬體嚴選｜一般零售 × 限時階梯團購
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-4xl">
            旗艦電腦硬體現貨直購，
            <span className="text-cyan-400">揪團解鎖最高 85 折</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            支援一般消費者單件現貨下單、限時階梯團購即時折價、團主開團分享分單，以及企業批購詢價。全館滿
            NT$3,000 免運，前後台資料透過 localStorage 即時連動。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#groupbuy-hub"
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-cyan-500/25 hover:bg-cyan-400"
            >
              <Flame className="h-4 w-4" />
              逛逛限時階梯團購
            </a>
            <a
              href="#retail-catalog"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              瀏覽全部零售硬體
            </a>
          </div>
        </div>
      </section>

      {/* Group-Buy Hub */}
      <section id="groupbuy-hub" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
              <Users className="h-5 w-5 text-cyan-500" />
              團購專區
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              主軸「限時階梯團購」採下單當下即時階梯價結算，亦可參與團主開團或送出企業批購詢價
            </p>
          </div>

          <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setGroupTab('tiered')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                groupTab === 'tiered'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-cyan-500/20 dark:text-cyan-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              限時階梯團購 ({state.campaigns.filter((c) => c.active).length})
            </button>
            <button
              type="button"
              onClick={() => setGroupTab('rooms')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                groupTab === 'rooms'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-cyan-500/20 dark:text-cyan-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              團主開團 / 分單 ({state.groupRooms.length})
            </button>
            <button
              type="button"
              onClick={() => setGroupTab('bulk')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                groupTab === 'bulk'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-cyan-500/20 dark:text-cyan-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              企業 / 社群批購詢價
            </button>
          </div>
        </div>

        {/* Tab 1: Tiered Group-Buy */}
        {groupTab === 'tiered' && (
          <div className="grid gap-5 md:grid-cols-3">
            {state.campaigns
              .filter((c) => c.active)
              .map((camp) => {
                const prod = state.products.find((p) => p.id === camp.productId);
                if (!prod) return null;
                const { currentTier, nextTier } = getActiveTier(camp);
                const groupPrice = getGroupUnitPrice(prod.price, camp);
                const progress = Math.min(
                  100,
                  Math.round((camp.currentUnits / camp.targetUnits) * 100)
                );
                return (
                  <article
                    key={camp.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-cyan-500/50 dark:border-slate-800 dark:bg-slate-900/90"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 font-semibold text-rose-600 dark:text-rose-400">
                          <Clock className="h-3 w-3" />
                          {formatCountdown(camp.endsAt, nowMs)}
                        </span>
                        <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 font-semibold text-cyan-700 dark:text-cyan-300">
                          {currentTier ? currentTier.label : '集氣中'}
                        </span>
                      </div>

                      <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                        {camp.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {camp.subtitle}
                      </p>

                      {/* Tier ladder */}
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {camp.tiers.map((t) => {
                          const unlocked = camp.currentUnits >= t.minUnits;
                          return (
                            <span
                              key={t.minUnits}
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                unlocked
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400'
                              }`}
                            >
                              {t.label}
                            </span>
                          );
                        })}
                      </div>

                      {/* Progress */}
                      <div className="mt-4">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-300">
                            已累積 <strong className="text-cyan-600 dark:text-cyan-400">{camp.currentUnits}</strong> / {camp.targetUnits} 件
                          </span>
                          <span className="font-mono text-slate-500">{progress}%</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {nextTier
                            ? `再 ${nextTier.minUnits - camp.currentUnits} 件即可解鎖「${nextTier.label}」`
                            : '已達成最高折扣門檻！'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                      <div>
                        <div className="text-[11px] text-slate-400 line-through">
                          零售 {formatTWD(prod.price)}
                        </div>
                        <div className="text-xl font-bold text-cyan-600 dark:text-cyan-400">
                          {formatTWD(groupPrice)}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={prod.stock <= 0}
                        onClick={() => addToCart(prod.id, 1, 'group', camp.id)}
                        className="rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
                      >
                        跟團 +1
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>
        )}

        {/* Tab 2: Group-Leader Rooms */}
        {groupTab === 'rooms' && (
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              {state.groupRooms.map((room) => {
                const camp = state.campaigns.find((c) => c.id === room.campaignId);
                const prod = camp ? state.products.find((p) => p.id === camp.productId) : undefined;
                if (!camp || !prod) return null;
                const unitPrice = getGroupUnitPrice(prod.price, camp);
                const shareLink = `https://coregrid.demo/group/${room.code}`;
                return (
                  <div
                    key={room.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300">
                            {room.code}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            團主：{room.hostName}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                          {room.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          指定商品：{prod.name}（目前團價 {formatTWD(unitPrice)}）
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(shareLink);
                            showToast(`已複製分享連結：${shareLink}`, 'info');
                          }}
                          className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          複製連結
                        </button>
                        <button
                          type="button"
                          onClick={() => addToCart(prod.id, 1, 'group', camp.id, room.code)}
                          className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500"
                        >
                          加入此團
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {room.members.map((m, idx) => (
                        <span
                          key={`${m.name}-${idx}`}
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {m.name} × {m.qty}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleCreateRoom}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                <Plus className="h-4 w-4 text-cyan-500" />
                我要當團主開新團
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                建立專屬團號與分享連結，揪團員各自下單分帳。
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    選擇搭配活動
                  </label>
                  <select
                    value={newRoomCampaignId}
                    onChange={(e) => setNewRoomCampaignId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {state.campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    開團名稱
                  </label>
                  <input
                    type="text"
                    value={newRoomTitle}
                    onChange={(e) => setNewRoomTitle(e.target.value)}
                    placeholder="例如：新竹工程師週末補貨團"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-600 py-2.5 text-xs font-semibold text-white hover:bg-cyan-500"
                >
                  <Copy className="h-3.5 w-3.5" />
                  建立團號並產生連結
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Tab 3: Bulk Inquiry */}
        {groupTab === 'bulk' && (
          <form
            onSubmit={handleBulkSubmit}
            className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-2 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="md:col-span-2">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Building2 className="h-5 w-5 text-cyan-500" />
                企業 / 社群多件批購詢價單
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                送出後將即時進入後台「團購與優惠管理」供管理員或客服報價並一鍵轉為正式訂單。
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">公司 / 社群名稱 *</label>
              <input
                type="text"
                value={inqCompany}
                onChange={(e) => setInqCompany(e.target.value)}
                placeholder="例如：極速電競館 / 資工實驗室"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">聯絡人姓名 *</label>
              <input
                type="text"
                value={inqContact}
                onChange={(e) => setInqContact(e.target.value)}
                placeholder="陳採購"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">聯絡 Email</label>
              <input
                type="email"
                value={inqEmail}
                onChange={(e) => setInqEmail(e.target.value)}
                placeholder="buyer@company.tw"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">聯絡電話</label>
              <input
                type="tel"
                value={inqPhone}
                onChange={(e) => setInqPhone(e.target.value)}
                placeholder="0912-000-111"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">採購硬體型號</label>
              <select
                value={inqProdId}
                onChange={(e) => setInqProdId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {activeProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}（零售 {formatTWD(p.price)}）
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">預計數量（件）</label>
                <input
                  type="number"
                  min={5}
                  value={inqQty}
                  onChange={(e) => setInqQty(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">期望總預算（NT$）</label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={inqBudget}
                  onChange={(e) => setInqBudget(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium">備註需求（交期 / 發票 / 運送）</label>
              <textarea
                rows={2}
                value={inqNotes}
                onChange={(e) => setInqNotes(e.target.value)}
                placeholder="例如：需開立三聯式發票、下週五前送達"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-cyan-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-cyan-500"
              >
                送出批購詢價單
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Retail Hardware Catalog */}
      <section id="retail-catalog" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-5 w-5 text-cyan-500" />
              零售硬體商城
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              現貨供應、點擊商品卡片可檢視完整規格表
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜尋品名 / 品牌 / SKU"
                className="w-56 rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="商品排序"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="popular">熱門暢銷排序</option>
              <option value="price-asc">價格：由低到高</option>
              <option value="price-desc">價格：由高到低</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                category === cat
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-800">
            沒有符合條件的硬體商品，請嘗試調整分類或關鍵字。
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const camp = getCampaignForProduct(product.id);
              const groupPrice = camp ? getGroupUnitPrice(product.price, camp) : null;
              const isLowStock = product.stock <= product.safetyStock && product.stock > 0;
              return (
                <article
                  key={product.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-500/50 dark:border-slate-800 dark:bg-slate-900/90"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {product.brand} · {product.category}
                      </span>
                      {product.stock <= 0 ? (
                        <span className="rounded bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-500">
                          已售罄
                        </span>
                      ) : isLowStock ? (
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                          僅剩 {product.stock} 件
                        </span>
                      ) : (
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          現貨 {product.stock} 件
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="mt-3 block text-left text-base font-bold text-slate-900 hover:text-cyan-600 dark:text-white dark:hover:text-cyan-400"
                    >
                      {product.name}
                    </button>

                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {product.summary}
                    </p>

                    {/* Top 2 specs preview */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {Object.entries(product.specs)
                        .slice(0, 2)
                        .map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded border border-slate-200 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-800 dark:text-slate-400"
                          >
                            {k}: {v}
                          </span>
                        ))}
                    </div>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-bold text-slate-900 dark:text-white">
                            {formatTWD(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-xs text-slate-400 line-through">
                              {formatTWD(product.originalPrice)}
                            </span>
                          )}
                        </div>
                        {groupPrice !== null && (
                          <div className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
                            團購價 {formatTWD(groupPrice)} 起
                          </div>
                        )}
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          規格
                        </button>
                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() => addToCart(product.id, 1, 'retail')}
                          className="flex items-center gap-1 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          加入
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ProductDetailModal
        product={selectedProduct}
        campaign={selectedProduct ? getCampaignForProduct(selectedProduct.id) : undefined}
        onClose={() => setSelectedProduct(null)}
      />
    </main>
  );
};
