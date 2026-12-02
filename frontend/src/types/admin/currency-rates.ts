export interface CurrencyRate {
  currenyId: number; // Note: API has typo - "currenyId" instead of "currencyId"
  currency: string;
  credits: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CurrencyRateFilters {
  search?: string;
  currency?: string;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: string;
}

export interface CurrencyRateUpdatePayload {
  currency: string;
  credits: number;
  isActive: boolean;
}

export interface CurrencyRatesResponse {
  data: CurrencyRate[];
  total: number;
  success: boolean;
  message?: string;
}
