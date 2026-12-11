export type BannerCategory = 'web' | 'social' | 'ecommerce' | 'ads';

export interface BannerPreset {
  id: string;
  name: string;
  category: BannerCategory;
  width: number;
  height: number;
  aspectRatio: '1:1' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';
  description: string;
}

export interface ColorPalette {
  bg: string;
  accent: string;
  text: string;
  ctaBg: string;
  ctaText: string;
}

export interface CopyVariant {
  style: 'flash_sale' | 'luxury' | 'minimal' | string;
  styleLabel: string;
  headline: string;
  subheadline: string;
  badgeText: string;
  ctaText: string;
  palette: ColorPalette;
  bgPrompt: string;
}

export interface LayerItem {
  id: string;
  name: string;
  type: string;
  locked: boolean;
  visible: boolean;
}

export type ExportFormat = 'png' | 'jpeg' | 'webp';
