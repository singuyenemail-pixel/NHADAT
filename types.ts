
export enum LogType {
  MARKET_PRICE = 'MARKET_PRICE',
  REGULATION = 'REGULATION',
  LOGISTICS = 'LOGISTICS',
  COMPETITOR = 'COMPETITOR',
  COMPANY_PROFILE = 'COMPANY_PROFILE',
  DATA_PROVIDER = 'DATA_PROVIDER',
  GENERAL = 'GENERAL'
}

export interface SourceLink {
  title: string;
  url: string;
}

export interface MarketInsight {
  id: string;
  timestamp: number;
  query: string;
  type: LogType;
  summary: string;
  sources: SourceLink[];
  rawText?: string;
  priority: 'normal' | 'high';
  alertReason?: string;
}

export interface SearchConfig {
  keywords: string[];
  intervalMinutes: number;
  products: string[]; // e.g. "Dehydrated Garlic", "Dried Onions"
  regions: string[]; // e.g. "EU", "USA", "Southeast Asia"
}

export interface ReportData {
  title: string;
  generatedAt: number;
  content: string;
}
