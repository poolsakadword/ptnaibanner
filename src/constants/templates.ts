import { CopyVariant } from '../types/banner';

export interface ThaiBannerTemplate extends CopyVariant {
  id: string;
  title: string;
  tag: string;
}

export const THAI_TEMPLATES: ThaiBannerTemplate[] = [
  {
    id: 'tpl-flash-11',
    title: 'Flash Sale ลดแรง',
    tag: 'โปรแรง',
    style: 'flash_sale',
    styleLabel: 'Flash Sale',
    headline: 'FLASH SALE ลดสูงสุด 50%',
    subheadline: 'ช้อปด่วน! สินค้าจำนวนจำกัด เฉพาะวันนี้เท่านั้น',
    badgeText: 'วันนี้วันเดียว',
    ctaText: 'ช้อปเลยทันที',
    palette: {
      bg: '#7f1d1d',
      accent: '#facc15',
      text: '#ffffff',
      ctaBg: '#facc15',
      ctaText: '#111827',
    },
    bgPrompt: '',
  },
  {
    id: 'tpl-free-ship',
    title: 'ส่งฟรีทั่วไทย',
    tag: 'E-Commerce',
    style: 'minimal',
    styleLabel: 'ส่งฟรี',
    headline: 'ช้อปครบ 499.- ส่งฟรีทั่วไทย',
    subheadline: 'มีบริการเก็บเงินปลายทาง แพ็กอย่างดีส่งไวใน 24 ชม.',
    badgeText: 'ส่งฟรี + ปลายทาง',
    ctaText: 'สั่งซื้อเลย',
    palette: {
      bg: '#064e3b',
      accent: '#34d399',
      text: '#ffffff',
      ctaBg: '#10b981',
      ctaText: '#022c22',
    },
    bgPrompt: '',
  },
  {
    id: 'tpl-luxury-launch',
    title: 'เปิดตัวสินค้าใหม่ Luxury',
    tag: 'พรีเมียม',
    style: 'luxury',
    styleLabel: 'Luxury',
    headline: 'สัมผัสความหรูหราระดับพรีเมียม',
    subheadline: 'คอลเลกชันใหม่ล่าสุด คัดสรรวัสดุคุณภาพเพื่อคุณโดยเฉพาะ',
    badgeText: 'NEW ARRIVAL',
    ctaText: 'ดูคอลเลกชัน',
    palette: {
      bg: '#0f172a',
      accent: '#eab308',
      text: '#f8fafc',
      ctaBg: '#eab308',
      ctaText: '#0f172a',
    },
    bgPrompt: '',
  },
  {
    id: 'tpl-payday',
    title: 'Payday Sale สิ้นเดือน',
    tag: 'เทศกาล',
    style: 'flash_sale',
    styleLabel: 'Payday',
    headline: 'PAYDAY SALE เงินเดือนออกแล้ว!',
    subheadline: 'แจกโค้ดลดเพิ่ม 200.- พร้อมของแถมพิเศษทุกออเดอร์',
    badgeText: 'โค้ดลดเพิ่ม 200.-',
    ctaText: 'เก็บโค้ดเลย',
    palette: {
      bg: '#312e81',
      accent: '#f472b6',
      text: '#ffffff',
      ctaBg: '#ec4899',
      ctaText: '#ffffff',
    },
    bgPrompt: '',
  },
  {
    id: 'tpl-b1g1',
    title: 'ซื้อ 1 แถม 1 สุดคุ้ม',
    tag: 'คุ้มค่า',
    style: 'flash_sale',
    styleLabel: '1 แถม 1',
    headline: 'โปรสุดคุ้ม ซื้อ 1 แถม 1 ฟรี!',
    subheadline: 'จับคู่ความคุ้มค่า หารกับเพื่อนหรือตุนไว้ใช้ก็คุ้มเกินต้าน',
    badgeText: 'BUY 1 GET 1',
    ctaText: 'รับสิทธิ์เลย',
    palette: {
      bg: '#4c1d95',
      accent: '#fb923c',
      text: '#ffffff',
      ctaBg: '#f97316',
      ctaText: '#ffffff',
    },
    bgPrompt: '',
  },
  {
    id: 'tpl-minimal-beauty',
    title: 'คลินิก / บิวตี้ Minimal',
    tag: 'มินิมอล',
    style: 'minimal',
    styleLabel: 'Minimal',
    headline: 'ดูแลผิวสวยใสอย่างเป็นธรรมชาติ',
    subheadline: 'สูตรอ่อนโยน ผ่านการรับรองจากผู้เชี่ยวชาญ ผิวแพ้ง่ายใช้ได้',
    badgeText: 'BEST SELLER',
    ctaText: 'ปรึกษาฟรี',
    palette: {
      bg: '#1c1917',
      accent: '#fda4af',
      text: '#fafaf9',
      ctaBg: '#fb7185',
      ctaText: '#ffffff',
    },
    bgPrompt: '',
  },
];

export interface StickerPreset {
  id: string;
  text: string;
  bgColor: string;
  textColor: string;
}

export const ECOM_STICKERS: StickerPreset[] = [
  { id: 'stk-free', text: 'ส่งฟรีทั่วไทย', bgColor: '#10b981', textColor: '#022c22' },
  { id: 'stk-cod', text: 'เก็บเงินปลายทาง', bgColor: '#f59e0b', textColor: '#111827' },
  { id: 'stk-auth', text: 'ของแท้ 100%', bgColor: '#3b82f6', textColor: '#ffffff' },
  { id: 'stk-war', text: 'รับประกัน 1 ปี', bgColor: '#6366f1', textColor: '#ffffff' },
  { id: 'stk-hot', text: 'สินค้าขายดี', bgColor: '#ef4444', textColor: '#ffffff' },
  { id: 'stk-50', text: 'ลดสูงสุด 50%', bgColor: '#ec4899', textColor: '#ffffff' },
];

export interface BrandLogoPreset {
  id: string;
  name: string;
  url: string;
}

export const PTN_LOGO_PRESETS: BrandLogoPreset[] = [
  {
    id: 'ptn-badge',
    name: 'PTN Center (ไอคอนเขียว)',
    url: '/logos/ptn-center-badge.png',
  },
  {
    id: 'ptn-text',
    name: 'PTN Center (พื้นใส)',
    url: '/logos/ptn-center-text.png',
  },
];
