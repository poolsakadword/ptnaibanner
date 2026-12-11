import { BannerPreset } from '../types/banner';

export const BANNER_PRESETS: BannerPreset[] = [
  {
    id: 'web-hero-wide',
    name: 'Web Hero Banner (Wide)',
    category: 'web',
    width: 1920,
    height: 600,
    aspectRatio: '21:9',
    description: 'หน้าแรกเว็บไซต์ Desktop',
  },
  {
    id: 'web-hero-std',
    name: 'Web Hero Standard',
    category: 'web',
    width: 1200,
    height: 450,
    aspectRatio: '21:9',
    description: 'แบนเนอร์หัวเว็บมาตรฐาน',
  },
  {
    id: 'fb-og',
    name: 'Facebook Link / Web Card',
    category: 'social',
    width: 1200,
    height: 628,
    aspectRatio: '16:9',
    description: 'แชร์ลิงก์และโฆษณา Facebook',
  },
  {
    id: 'sq-1080',
    name: 'FB / IG Post (1:1)',
    category: 'social',
    width: 1080,
    height: 1080,
    aspectRatio: '1:1',
    description: 'โพสต์สี่เหลี่ยมจัตุรัส',
  },
  {
    id: 'story-9-16',
    name: 'IG Story / TikTok (9:16)',
    category: 'social',
    width: 1080,
    height: 1920,
    aspectRatio: '9:16',
    description: 'แนวตั้งเต็มจอ',
  },
  {
    id: 'line-oa',
    name: 'LINE OA / Rich Message',
    category: 'social',
    width: 1040,
    height: 1040,
    aspectRatio: '1:1',
    description: 'บรอดแคสต์ LINE OA',
  },
  {
    id: 'ecom-800',
    name: 'Shopee / Lazada Cover',
    category: 'ecommerce',
    width: 800,
    height: 800,
    aspectRatio: '1:1',
    description: 'ภาพหน้าปกสินค้า E-Commerce',
  },
  {
    id: 'gdn-leaderboard',
    name: 'Display Leaderboard',
    category: 'ads',
    width: 728,
    height: 90,
    aspectRatio: '21:9',
    description: 'Google Ads แนวนอนบนเว็บ',
  },
  {
    id: 'gdn-mrec',
    name: 'Display Medium Rectangle',
    category: 'ads',
    width: 300,
    height: 250,
    aspectRatio: '4:3',
    description: 'Google Ads สี่เหลี่ยมมาตรฐาน',
  },
  {
    id: 'gdn-skyscraper',
    name: 'Display Skyscraper',
    category: 'ads',
    width: 160,
    height: 600,
    aspectRatio: '9:16',
    description: 'Google Ads แนวตั้งข้างเว็บ',
  },
];

export interface ThaiFontOption {
  family: string;
  label: string;
  mood: string;
}

export const THAI_FONTS: ThaiFontOption[] = [
  { family: 'Prompt', label: 'Prompt (พรอมพ์)', mood: 'ทันสมัย อ่านง่าย เหมาะกับทุกงาน' },
  { family: 'Kanit', label: 'Kanit (คณิต)', mood: 'โฉบเฉี่ยว เหมาะกับ Flash Sale' },
  { family: 'Noto Sans Thai', label: 'Noto Sans Thai', mood: 'มาตรฐาน สะอาดตา' },
  { family: 'IBM Plex Sans Thai', label: 'IBM Plex Sans Thai', mood: 'เทค โมเดิร์น มืออาชีพ' },
  { family: 'Sarabun', label: 'Sarabun (สารบรรณ)', mood: 'สุภาพ น่าเชื่อถือ' },
  { family: 'Chakra Petch', label: 'Chakra Petch (จักรเพชร)', mood: 'เกมมิ่ง เทคโนโลยี ดุดัน' },
  { family: 'Chonburi', label: 'Chonburi (ชลบุรี)', mood: 'หรูหรา แฟชั่น พาดหัวใหญ่' },
  { family: 'Pridi', label: 'Pridi (ปรีดี)', mood: 'คลาสสิก พรีเมียม' },
  { family: 'Mitr', label: 'Mitr (มิตร)', mood: 'เป็นกันเอง น่ารัก สดใส' },
];

export function pickClosestAspectRatio(
  width: number,
  height: number,
): BannerPreset['aspectRatio'] {
  const ratio = width / height;
  const candidates: Array<{ key: BannerPreset['aspectRatio']; val: number }> = [
    { key: '1:1', val: 1 },
    { key: '4:3', val: 4 / 3 },
    { key: '3:4', val: 3 / 4 },
    { key: '16:9', val: 16 / 9 },
    { key: '9:16', val: 9 / 16 },
    { key: '21:9', val: 21 / 9 },
  ];
  let best = candidates[0];
  let minDiff = Math.abs(ratio - best.val);
  for (const c of candidates) {
    const diff = Math.abs(ratio - c.val);
    if (diff < minDiff) {
      minDiff = diff;
      best = c;
    }
  }
  return best.key;
}
