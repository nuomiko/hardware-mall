export type HardwareCategory =
  | 'CPU 處理器'
  | 'GPU 顯示卡'
  | 'RAM 記憶體'
  | 'SSD 固態硬碟'
  | '主機板'
  | '電源供應器'
  | '機殼與散熱';

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: HardwareCategory;
  price: number;
  originalPrice?: number;
  stock: number;
  safetyStock: number;
  active: boolean;
  warrantyMonths: number;
  badge?: string;
  accentColor: string;
  summary: string;
  specs: Record<string, string>;
  soldCount: number;
}

export interface GroupBuyTier {
  minUnits: number;
  discountRate: number; // e.g., 0.92 means 92折 (8% off)
  label: string;
}

export interface GroupBuyCampaign {
  id: string;
  productId: string;
  title: string;
  subtitle: string;
  endsAt: string; // ISO timestamp
  currentUnits: number;
  targetUnits: number;
  tiers: GroupBuyTier[];
  active: boolean;
}

export interface GroupRoomMember {
  name: string;
  qty: number;
  joinedAt: string;
}

export interface GroupRoom {
  id: string;
  code: string;
  campaignId: string;
  hostUserId: string;
  hostName: string;
  title: string;
  targetUnits: number;
  currentUnits: number;
  members: GroupRoomMember[];
  createdAt: string;
}

export type BulkInquiryStatus = '待審核' | '已報價' | '已轉訂單' | '已婉拒';

export interface BulkInquiry {
  id: string;
  companyOrGroupName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  productId: string;
  productName: string;
  quantity: number;
  targetBudget: number;
  notes: string;
  status: BulkInquiryStatus;
  createdAt: string;
  convertedOrderId?: string;
}

export interface PromoCode {
  code: string;
  label: string;
  discountType: 'percent' | 'fixed';
  value: number; // percent (e.g. 5 = 5% off) or fixed TWD
  minSpend: number;
  active: boolean;
}

export interface Address {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  city: string;
  district: string;
  street: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  roleLabel: string;
  isGroupHost?: boolean;
  addresses: Address[];
}

export type PurchaseMode = 'retail' | 'group';

export interface CartItem {
  id: string;
  productId: string;
  purchaseMode: PurchaseMode;
  campaignId?: string;
  groupRoomCode?: string;
  quantity: number;
}

export type PaymentMethod = '信用卡' | 'ATM 虛擬帳號' | 'LINE Pay' | '貨到付款';
export type PaymentStatus = '待付款' | '已付款' | '付款失敗';
export type ShippingMethod = '黑貓宅配' | '7-11 超商取貨' | '全家超商取貨';
export type InvoiceType = '二聯式電子發票' | '三聯式統一編號發票';
export type OrderStatus = '待付款' | '待出貨' | '已出貨' | '已完成' | '已取消';

export interface OrderItem {
  productId: string;
  sku: string;
  productName: string;
  purchaseMode: PurchaseMode;
  campaignId?: string;
  groupRoomCode?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNo: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  promoCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  shippingMethod: ShippingMethod;
  shippingTarget: string;
  invoiceType: InvoiceType;
  taxId?: string;
  status: OrderStatus;
  trackingNumber?: string;
  hasRetailBatch: boolean;
  hasGroupBatch: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RmaStatus = '待審核' | '處理中' | '已核准/換貨中' | '已結案' | '已駁回';

export interface RmaRequest {
  id: string;
  rmaNo: string;
  orderId: string;
  orderNo: string;
  userId: string;
  customerName: string;
  productId: string;
  productName: string;
  serialHint: string;
  issueType: '新品瑕疵 DOA' | '保固維修' | '規格/型號退換';
  description: string;
  status: RmaStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type AdminRole = '系統管理員' | '倉儲出貨人員' | '客服人員';
export type AppView = 'storefront' | 'member' | 'admin';
