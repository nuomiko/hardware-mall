import { GroupBuyCampaign, GroupBuyTier } from '../types/store';

export const FREE_SHIPPING_THRESHOLD = 3000;
export const BASE_SHIPPING_FEE = 120;

export function formatTWD(amount: number): string {
  return `NT$${Math.round(amount).toLocaleString('zh-TW')}`;
}

export function getActiveTier(campaign: GroupBuyCampaign): {
  currentTier: GroupBuyTier | null;
  nextTier: GroupBuyTier | null;
  discountRate: number;
} {
  const sorted = [...campaign.tiers].sort((a, b) => a.minUnits - b.minUnits);
  let currentTier: GroupBuyTier | null = null;
  let nextTier: GroupBuyTier | null = null;

  for (const tier of sorted) {
    if (campaign.currentUnits >= tier.minUnits) {
      currentTier = tier;
    } else if (!nextTier) {
      nextTier = tier;
    }
  }

  return {
    currentTier,
    nextTier,
    discountRate: currentTier ? currentTier.discountRate : 1,
  };
}

export function getGroupUnitPrice(basePrice: number, campaign: GroupBuyCampaign): number {
  const { discountRate } = getActiveTier(campaign);
  return Math.round(basePrice * discountRate);
}

export function formatCountdown(isoDate: string, nowMs: number = Date.now()): string {
  const diff = new Date(isoDate).getTime() - nowMs;
  if (diff <= 0) return '已結束';
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) {
    return `${days}天 ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateOrderNo(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CG${y}${m}${d}-${rand}`;
}

export function generateRmaNo(): string {
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `RMA-${rand}`;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'GRP-';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
