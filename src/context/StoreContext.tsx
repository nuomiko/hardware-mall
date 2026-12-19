import React, { createContext, useContext, useEffect, useState } from 'react';
import { createInitialSeed, SeedState } from '../data/seed';
import {
  Address,
  AdminRole,
  AppView,
  BulkInquiry,
  BulkInquiryStatus,
  CartItem,
  GroupBuyCampaign,
  GroupRoom,
  InvoiceType,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  PromoCode,
  PurchaseMode,
  RmaRequest,
  RmaStatus,
  ShippingMethod,
  User,
} from '../types/store';
import {
  BASE_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  generateOrderNo,
  generateRmaNo,
  generateRoomCode,
  getGroupUnitPrice,
} from '../utils/format';

const STORAGE_KEY = 'coregrid_hardware_mall_v1';

interface PersistedState extends SeedState {
  currentUserId: string | null;
  cart: CartItem[];
  adminRole: AdminRole;
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // Fallback to initial seed on parse error
  }
  const seed = createInitialSeed();
  return {
    ...seed,
    currentUserId: null,
    cart: [],
    adminRole: '系統管理員',
  };
}

interface PlaceOrderInput {
  paymentMethod: PaymentMethod;
  shippingMethod: ShippingMethod;
  shippingTarget: string;
  invoiceType: InvoiceType;
  taxId?: string;
  promoCode?: string;
  customerPhone: string;
}

interface StoreContextValue {
  state: PersistedState;
  currentUser: User | null;
  view: AppView;
  setView: (v: AppView) => void;
  isDark: boolean;
  toggleTheme: () => void;
  toast: { id: number; message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;

  // Auth & Member
  login: (email: string, password: string) => { ok: boolean; message?: string };
  loginAsDemo: (userId: string) => void;
  registerUser: (name: string, email: string, phone: string, password: string) => { ok: boolean; message?: string };
  logout: () => void;
  addAddress: (addr: Omit<Address, 'id'>) => void;
  deleteAddress: (addrId: string) => void;
  setDefaultAddress: (addrId: string) => void;

  // Cart & Checkout
  addToCart: (productId: string, quantity: number, mode: PurchaseMode, campaignId?: string, groupRoomCode?: string) => void;
  updateCartQty: (cartItemId: string, quantity: number) => void;
  removeCartItem: (cartItemId: string) => void;
  clearCart: () => void;
  placeOrder: (input: PlaceOrderInput) => { ok: boolean; order?: Order; message?: string };
  simulatePaymentResult: (orderId: string, result: 'success' | 'fail') => void;
  cancelOrder: (orderId: string) => void;

  // Group-buy & Bulk inquiry
  createGroupRoom: (campaignId: string, title: string) => { ok: boolean; room?: GroupRoom; message?: string };
  submitBulkInquiry: (input: Omit<BulkInquiry, 'id' | 'status' | 'createdAt'>) => void;

  // RMA
  submitRma: (input: {
    orderId: string;
    productId: string;
    serialHint: string;
    issueType: RmaRequest['issueType'];
    description: string;
  }) => { ok: boolean; message?: string };

  // Admin
  setAdminRole: (role: AdminRole) => void;
  upsertProduct: (product: Product) => void;
  toggleProductActive: (productId: string) => void;
  adjustStock: (productId: string, delta: number) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus, trackingNumber?: string) => void;
  batchShipOrders: (orderIds: string[]) => void;
  updateRmaStatus: (rmaId: string, status: RmaStatus, adminNote?: string) => void;
  upsertCampaign: (campaign: GroupBuyCampaign) => void;
  updateBulkInquiryStatus: (inquiryId: string, status: BulkInquiryStatus) => void;
  convertInquiryToOrder: (inquiryId: string) => { ok: boolean; message?: string };
  upsertPromoCode: (promo: PromoCode) => void;
  togglePromoCode: (code: string) => void;

  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [view, setViewState] = useState<AppView>('storefront');
  const [isDark, setIsDark] = useState<boolean>(true); // Storefront defaults to Dark Tech
  const [toast, setToast] = useState<StoreContextValue['toast']>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Auto-switch default theme vibe when switching between Storefront (dark) & Admin (light)
  const setView = (nextView: AppView) => {
    setViewState(nextView);
    if (nextView === 'admin') {
      setIsDark(false);
    } else if (nextView === 'storefront') {
      setIsDark(true);
    }
  };

  const toggleTheme = () => setIsDark((prev) => !prev);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3200);
  };

  const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? null;

  const login = (email: string, password: string) => {
    const found = state.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!found) {
      return { ok: false, message: '帳號或密碼錯誤，可使用下方一鍵示範帳號登入。' };
    }
    setState((prev) => ({ ...prev, currentUserId: found.id }));
    showToast(`歡迎回來，${found.name}！`, 'success');
    return { ok: true };
  };

  const loginAsDemo = (userId: string) => {
    const found = state.users.find((u) => u.id === userId);
    if (!found) return;
    setState((prev) => ({ ...prev, currentUserId: found.id }));
    showToast(`已切換登入為「${found.name} (${found.roleLabel})」`, 'success');
  };

  const registerUser = (name: string, email: string, phone: string, password: string) => {
    if (state.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      return { ok: false, message: '此 Email 已被註冊。' };
    }
    const newUser: User = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      roleLabel: '一般消費者',
      addresses: [],
    };
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      currentUserId: newUser.id,
    }));
    showToast(`註冊成功！歡迎加入 CoreGrid，${newUser.name}`, 'success');
    return { ok: true };
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentUserId: null }));
    if (view === 'member') setView('storefront');
    showToast('已登出會員帳號', 'info');
  };

  const addAddress = (addr: Omit<Address, 'id'>) => {
    if (!currentUser) return;
    const newAddr: Address = { ...addr, id: `addr-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== currentUser.id) return u;
        const base = addr.isDefault
          ? u.addresses.map((a) => ({ ...a, isDefault: false }))
          : u.addresses;
        return { ...u, addresses: [...base, newAddr] };
      }),
    }));
    showToast('已新增收件地址', 'success');
  };

  const deleteAddress = (addrId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? { ...u, addresses: u.addresses.filter((a) => a.id !== addrId) }
          : u
      ),
    }));
    showToast('已移除收件地址', 'info');
  };

  const setDefaultAddress = (addrId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              addresses: u.addresses.map((a) => ({ ...a, isDefault: a.id === addrId })),
            }
          : u
      ),
    }));
    showToast('已設為預設收件地址', 'success');
  };

  const addToCart = (
    productId: string,
    quantity: number,
    mode: PurchaseMode,
    campaignId?: string,
    groupRoomCode?: string
  ) => {
    const product = state.products.find((p) => p.id === productId);
    if (!product || !product.active || product.stock <= 0) {
      showToast('此商品目前無庫存或已下架', 'error');
      return;
    }

    setState((prev) => {
      const existing = prev.cart.find(
        (c) =>
          c.productId === productId &&
          c.purchaseMode === mode &&
          c.campaignId === campaignId &&
          c.groupRoomCode === groupRoomCode
      );
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return {
          ...prev,
          cart: prev.cart.map((c) => (c.id === existing.id ? { ...c, quantity: nextQty } : c)),
        };
      }
      const newItem: CartItem = {
        id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId,
        purchaseMode: mode,
        campaignId,
        groupRoomCode,
        quantity: Math.min(product.stock, quantity),
      };
      return { ...prev, cart: [...prev.cart, newItem] };
    });
    showToast(
      `已加入購物車（${mode === 'group' ? '團購價' : '零售現貨'}）：${product.name}`,
      'success'
    );
  };

  const updateCartQty = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeCartItem(cartItemId);
      return;
    }
    setState((prev) => ({
      ...prev,
      cart: prev.cart.map((c) => {
        if (c.id !== cartItemId) return c;
        const p = prev.products.find((prod) => prod.id === c.productId);
        const maxStock = p ? p.stock : quantity;
        return { ...c, quantity: Math.min(maxStock, quantity) };
      }),
    }));
  };

  const removeCartItem = (cartItemId: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.id !== cartItemId),
    }));
  };

  const clearCart = () => {
    setState((prev) => ({ ...prev, cart: [] }));
  };

  const placeOrder = (input: PlaceOrderInput): { ok: boolean; order?: Order; message?: string } => {
    if (!currentUser) {
      return { ok: false, message: '請先登入會員才能完成結帳。' };
    }
    if (state.cart.length === 0) {
      return { ok: false, message: '購物車目前是空的。' };
    }

    // Validate stock for all items
    for (const item of state.cart) {
      const prod = state.products.find((p) => p.id === item.productId);
      if (!prod || !prod.active) {
        return { ok: false, message: '購物車內包含已下架商品，請移除後再試。' };
      }
      if (prod.stock < item.quantity) {
        return { ok: false, message: `「${prod.name}」庫存不足（剩餘 ${prod.stock} 件）。` };
      }
    }

    const orderItems: OrderItem[] = state.cart.map((item) => {
      const prod = state.products.find((p) => p.id === item.productId)!;
      const camp = item.campaignId
        ? state.campaigns.find((c) => c.id === item.campaignId)
        : undefined;
      const unitPrice =
        item.purchaseMode === 'group' && camp
          ? getGroupUnitPrice(prod.price, camp)
          : prod.price;
      return {
        productId: prod.id,
        sku: prod.sku,
        productName: prod.name,
        purchaseMode: item.purchaseMode,
        campaignId: item.campaignId,
        groupRoomCode: item.groupRoomCode,
        unitPrice,
        quantity: item.quantity,
        lineTotal: unitPrice * item.quantity,
      };
    });

    const subtotal = orderItems.reduce((acc, i) => acc + i.lineTotal, 0);
    let discountAmount = 0;
    let appliedPromo: string | undefined;

    if (input.promoCode) {
      const promo = state.promoCodes.find(
        (p) => p.code.toUpperCase() === input.promoCode?.trim().toUpperCase() && p.active
      );
      if (promo && subtotal >= promo.minSpend) {
        appliedPromo = promo.code;
        discountAmount =
          promo.discountType === 'fixed'
            ? promo.value
            : Math.round((subtotal * promo.value) / 100);
      }
    }

    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : BASE_SHIPPING_FEE;
    const total = Math.max(0, subtotal - discountAmount + shippingFee);
    const nowIso = new Date().toISOString();

    const isCOD = input.paymentMethod === '貨到付款';
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNo: generateOrderNo(),
      userId: currentUser.id,
      customerName: currentUser.name,
      customerEmail: currentUser.email,
      customerPhone: input.customerPhone || currentUser.phone,
      items: orderItems,
      subtotal,
      discountAmount,
      shippingFee,
      total,
      promoCode: appliedPromo,
      paymentMethod: input.paymentMethod,
      paymentStatus: isCOD ? '待付款' : '待付款',
      shippingMethod: input.shippingMethod,
      shippingTarget: input.shippingTarget,
      invoiceType: input.invoiceType,
      taxId: input.taxId,
      status: isCOD ? '待出貨' : '待付款',
      hasRetailBatch: orderItems.some((i) => i.purchaseMode === 'retail'),
      hasGroupBatch: orderItems.some((i) => i.purchaseMode === 'group'),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => {
      // Deduct stock
      const nextProducts = prev.products.map((p) => {
        const orderedQty = orderItems
          .filter((i) => i.productId === p.id)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (orderedQty === 0) return p;
        return {
          ...p,
          stock: Math.max(0, p.stock - orderedQty),
          soldCount: p.soldCount + orderedQty,
        };
      });

      // Increment group campaign units
      const nextCampaigns = prev.campaigns.map((camp) => {
        const campQty = orderItems
          .filter((i) => i.purchaseMode === 'group' && i.campaignId === camp.id)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (campQty === 0) return camp;
        return { ...camp, currentUnits: camp.currentUnits + campQty };
      });

      // Update group rooms if joined via code
      const nextRooms = prev.groupRooms.map((room) => {
        const roomQty = orderItems
          .filter((i) => i.groupRoomCode === room.code)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (roomQty === 0) return room;
        return {
          ...room,
          currentUnits: room.currentUnits + roomQty,
          members: [
            ...room.members,
            { name: currentUser.name, qty: roomQty, joinedAt: nowIso },
          ],
        };
      });

      return {
        ...prev,
        products: nextProducts,
        campaigns: nextCampaigns,
        groupRooms: nextRooms,
        orders: [newOrder, ...prev.orders],
        cart: [],
      };
    });

    return { ok: true, order: newOrder };
  };

  const simulatePaymentResult = (orderId: string, result: 'success' | 'fail') => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        if (result === 'success') {
          return {
            ...o,
            paymentStatus: '已付款',
            status: '待出貨',
            updatedAt: nowIso,
          };
        }
        return {
          ...o,
          paymentStatus: '付款失敗',
          status: '待付款',
          updatedAt: nowIso,
        };
      }),
    }));
    showToast(
      result === 'success' ? '模擬付款成功！訂單已進入待出貨。' : '模擬付款失敗，可重新付款或取消訂單。',
      result === 'success' ? 'success' : 'error'
    );
  };

  const cancelOrder = (orderId: string) => {
    const target = state.orders.find((o) => o.id === orderId);
    if (!target || target.status === '已取消' || target.status === '已完成') return;

    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, status: '已取消', updatedAt: nowIso } : o
      ),
      products: prev.products.map((p) => {
        const restoreQty = target.items
          .filter((i) => i.productId === p.id)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (restoreQty === 0) return p;
        return {
          ...p,
          stock: p.stock + restoreQty,
          soldCount: Math.max(0, p.soldCount - restoreQty),
        };
      }),
    }));
    showToast(`訂單 ${target.orderNo} 已取消並回補庫存`, 'info');
  };

  const createGroupRoom = (
    campaignId: string,
    title: string
  ): { ok: boolean; room?: GroupRoom; message?: string } => {
    if (!currentUser) {
      return { ok: false, message: '請先登入會員才能發起團主開團。' };
    }
    const camp = state.campaigns.find((c) => c.id === campaignId);
    if (!camp) {
      return { ok: false, message: '找不到對應的團購活動。' };
    }
    const room: GroupRoom = {
      id: `room-${Date.now()}`,
      code: generateRoomCode(),
      campaignId,
      hostUserId: currentUser.id,
      hostName: `${currentUser.name}（團主）`,
      title: title.trim() || `${camp.title} 揪團`,
      targetUnits: camp.targetUnits,
      currentUnits: camp.currentUnits,
      members: [{ name: currentUser.name, qty: 0, joinedAt: new Date().toISOString() }],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, groupRooms: [room, ...prev.groupRooms] }));
    showToast(`開團成功！團號 ${room.code} 已建立`, 'success');
    return { ok: true, room };
  };

  const submitBulkInquiry = (input: Omit<BulkInquiry, 'id' | 'status' | 'createdAt'>) => {
    const newInq: BulkInquiry = {
      ...input,
      id: `inq-${Date.now()}`,
      status: '待審核',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, bulkInquiries: [newInq, ...prev.bulkInquiries] }));
    showToast('批購詢價單已送出！可切換至後台「團購與優惠管理」審核。', 'success');
  };

  const submitRma = (input: {
    orderId: string;
    productId: string;
    serialHint: string;
    issueType: RmaRequest['issueType'];
    description: string;
  }): { ok: boolean; message?: string } => {
    if (!currentUser) return { ok: false, message: '請先登入會員。' };
    const order = state.orders.find((o) => o.id === input.orderId);
    const prod = state.products.find((p) => p.id === input.productId);
    if (!order || !prod) return { ok: false, message: '找不到對應訂單或商品。' };

    const nowIso = new Date().toISOString();
    const rma: RmaRequest = {
      id: `rma-${Date.now()}`,
      rmaNo: generateRmaNo(),
      orderId: order.id,
      orderNo: order.orderNo,
      userId: currentUser.id,
      customerName: currentUser.name,
      productId: prod.id,
      productName: prod.name,
      serialHint: input.serialHint.trim() || '未填寫序號',
      issueType: input.issueType,
      description: input.description.trim(),
      status: '待審核',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setState((prev) => ({ ...prev, rmaRequests: [rma, ...prev.rmaRequests] }));
    showToast(`售後申請 ${rma.rmaNo} 已送出，後台將立即同步受理`, 'success');
    return { ok: true };
  };

  const setAdminRole = (role: AdminRole) => {
    setState((prev) => ({ ...prev, adminRole: role }));
    showToast(`後台視角已切換為「${role}」`, 'info');
  };

  const upsertProduct = (product: Product) => {
    setState((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev.products],
      };
    });
    showToast(`已儲存商品：${product.name}`, 'success');
  };

  const toggleProductActive = (productId: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, active: !p.active } : p
      ),
    }));
  };

  const adjustStock = (productId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p
      ),
    }));
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus, trackingNumber?: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        return {
          ...o,
          status,
          paymentStatus: status === '待出貨' || status === '已出貨' || status === '已完成' ? '已付款' : o.paymentStatus,
          trackingNumber: trackingNumber !== undefined ? trackingNumber : o.trackingNumber,
          updatedAt: nowIso,
        };
      }),
    }));
    showToast(`訂單狀態已更新為「${status}」`, 'success');
  };

  const batchShipOrders = (orderIds: string[]) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (!orderIds.includes(o.id) || o.status !== '待出貨') return o;
        return {
          ...o,
          status: '已出貨',
          trackingNumber: o.trackingNumber || `CG-EXP-${Math.floor(100000 + Math.random() * 900000)}`,
          updatedAt: nowIso,
        };
      }),
    }));
    showToast(`已完成 ${orderIds.length} 筆訂單批次出貨`, 'success');
  };

  const updateRmaStatus = (rmaId: string, status: RmaStatus, adminNote?: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      rmaRequests: prev.rmaRequests.map((r) =>
        r.id === rmaId
          ? { ...r, status, adminNote: adminNote ?? r.adminNote, updatedAt: nowIso }
          : r
      ),
    }));
    showToast(`RMA 狀態已更新為「${status}」`, 'success');
  };

  const upsertCampaign = (campaign: GroupBuyCampaign) => {
    setState((prev) => {
      const exists = prev.campaigns.some((c) => c.id === campaign.id);
      return {
        ...prev,
        campaigns: exists
          ? prev.campaigns.map((c) => (c.id === campaign.id ? campaign : c))
          : [campaign, ...prev.campaigns],
      };
    });
    showToast(`已更新團購活動：${campaign.title}`, 'success');
  };

  const updateBulkInquiryStatus = (inquiryId: string, status: BulkInquiryStatus) => {
    setState((prev) => ({
      ...prev,
      bulkInquiries: prev.bulkInquiries.map((inq) =>
        inq.id === inquiryId ? { ...inq, status } : inq
      ),
    }));
    showToast(`詢價單狀態已更新為「${status}」`, 'info');
  };

  const convertInquiryToOrder = (inquiryId: string): { ok: boolean; message?: string } => {
    const inq = state.bulkInquiries.find((i) => i.id === inquiryId);
    if (!inq) return { ok: false, message: '找不到詢價單。' };
    const prod = state.products.find((p) => p.id === inq.productId);
    if (!prod) return { ok: false, message: '找不到對應商品。' };

    const unitPrice = Math.max(1, Math.round(inq.targetBudget / inq.quantity));
    const subtotal = unitPrice * inq.quantity;
    const nowIso = new Date().toISOString();
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNo: generateOrderNo(),
      userId: 'user-host',
      customerName: `${inq.companyOrGroupName} (${inq.contactName})`,
      customerEmail: inq.contactEmail,
      customerPhone: inq.contactPhone,
      items: [
        {
          productId: prod.id,
          sku: prod.sku,
          productName: prod.name,
          purchaseMode: 'group',
          unitPrice,
          quantity: inq.quantity,
          lineTotal: subtotal,
        },
      ],
      subtotal,
      discountAmount: 0,
      shippingFee: 0,
      total: subtotal,
      paymentMethod: 'ATM 虛擬帳號',
      paymentStatus: '待付款',
      shippingMethod: '黑貓宅配',
      shippingTarget: `企業批購配送 (${inq.contactPhone})`,
      invoiceType: '三聯式統一編號發票',
      status: '待付款',
      hasRetailBatch: false,
      hasGroupBatch: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
      bulkInquiries: prev.bulkInquiries.map((item) =>
        item.id === inquiryId
          ? { ...item, status: '已轉訂單', convertedOrderId: newOrder.id }
          : item
      ),
    }));
    showToast(`已將詢價單轉為訂單 ${newOrder.orderNo}`, 'success');
    return { ok: true };
  };

  const upsertPromoCode = (promo: PromoCode) => {
    setState((prev) => {
      const exists = prev.promoCodes.some(
        (p) => p.code.toUpperCase() === promo.code.toUpperCase()
      );
      return {
        ...prev,
        promoCodes: exists
          ? prev.promoCodes.map((p) =>
              p.code.toUpperCase() === promo.code.toUpperCase() ? promo : p
            )
          : [promo, ...prev.promoCodes],
      };
    });
    showToast(`已儲存折扣碼 ${promo.code}`, 'success');
  };

  const togglePromoCode = (code: string) => {
    setState((prev) => ({
      ...prev,
      promoCodes: prev.promoCodes.map((p) =>
        p.code === code ? { ...p, active: !p.active } : p
      ),
    }));
  };

  const resetDemoData = () => {
    const fresh = createInitialSeed();
    setState({
      ...fresh,
      currentUserId: null,
      cart: [],
      adminRole: '系統管理員',
    });
    localStorage.removeItem(STORAGE_KEY);
    showToast('已重設所有示範資料與庫存', 'info');
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        currentUser,
        view,
        setView,
        isDark,
        toggleTheme,
        toast,
        showToast,
        login,
        loginAsDemo,
        registerUser,
        logout,
        addAddress,
        deleteAddress,
        setDefaultAddress,
        addToCart,
        updateCartQty,
        removeCartItem,
        clearCart,
        placeOrder,
        simulatePaymentResult,
        cancelOrder,
        createGroupRoom,
        submitBulkInquiry,
        submitRma,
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
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
