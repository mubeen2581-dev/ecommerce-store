import { prisma } from './prisma';

export interface CalculateTaxParams {
  countryCode: string;
  regionCode?: string;
  subtotalMinor: number;
  currency: string;
}

export interface TaxResult {
  rate: number;
  taxMinor: number;
  name: string;
  countryCode: string;
  regionCode?: string | null;
}

export async function calculateTax(params: CalculateTaxParams): Promise<TaxResult> {
  const { countryCode, regionCode, subtotalMinor } = params;

  // Find tax rule - try region-specific first, then country default
  let taxRule = null;

  if (regionCode) {
    taxRule = await prisma.taxRule.findFirst({
      where: {
        countryCode,
        regionCode,
      },
    });
  }

  if (!taxRule) {
    taxRule = await prisma.taxRule.findFirst({
      where: {
        countryCode,
        isDefault: true,
      },
    });
  }

  // If still no rule, return 0% tax
  if (!taxRule) {
    return {
      rate: 0,
      taxMinor: 0,
      name: 'No tax',
      countryCode,
      regionCode: regionCode || null,
    };
  }

  const rate = Number(taxRule.rate);
  const taxMinor = Math.round(subtotalMinor * rate);

  return {
    rate,
    taxMinor,
    name: taxRule.name,
    countryCode: taxRule.countryCode,
    regionCode: taxRule.regionCode,
  };
}

