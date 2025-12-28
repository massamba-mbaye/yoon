/**
 * Senegal Carpooling Pricing Model
 *
 * VALIDATED PRICING RULES:
 * - Base price: 5,000 FCFA for trips up to 100 km
 * - Additional: +2,500 FCFA for every additional 100 km started
 * - Price is per passenger (carpooling model)
 * - No per-km pricing, no multipliers, no platform fees
 * - Deterministic pricing based on real road distance
 *
 * Formula: price = 5000 + max(0, ceil((distanceKm - 100) / 100)) * 2500
 */

/**
 * Calculate carpooling price based on road distance
 * Uses the validated step-based pricing model for Senegal
 *
 * @param distanceKm - Real road distance in kilometers (from HERE Routing API)
 * @returns Price in FCFA (per passenger)
 */
export function calculateCarpoolingPrice(distanceKm: number): number {
  // Base price for trips up to 100 km
  const BASE_PRICE = 5000;

  // Additional price per 100 km bracket
  const PRICE_PER_100KM = 2500;

  // Calculate additional distance beyond the first 100 km
  const additionalDistance = Math.max(0, distanceKm - 100);

  // Calculate number of additional 100 km brackets (rounded up)
  const additionalBrackets = Math.ceil(additionalDistance / 100);

  // Final price
  const price = BASE_PRICE + additionalBrackets * PRICE_PER_100KM;

  return price;
}

/**
 * Get pricing breakdown for transparency
 */
export function getPricingBreakdown(distanceKm: number): {
  distance: number;
  basePrice: number;
  additionalBrackets: number;
  additionalPrice: number;
  totalPrice: number;
} {
  const basePrice = 5000;
  const additionalDistance = Math.max(0, distanceKm - 100);
  const additionalBrackets = Math.ceil(additionalDistance / 100);
  const additionalPrice = additionalBrackets * 2500;
  const totalPrice = basePrice + additionalPrice;

  return {
    distance: distanceKm,
    basePrice,
    additionalBrackets,
    additionalPrice,
    totalPrice,
  };
}

/**
 * Reference routes for validation
 * Based on real carpooling prices in Senegal
 */
export const REFERENCE_ROUTES = [
  {
    from: 'Dakar',
    to: 'Mbour',
    expectedDistance: 80, // km (approximate)
    expectedPrice: 5000, // FCFA
    description: 'Short distance - base price only',
  },
  {
    from: 'Dakar',
    to: 'Saint-Louis',
    expectedDistance: 264, // km (approximate)
    expectedPrice: 10000, // FCFA
    description: 'Medium distance - 5000 + 2×2500',
  },
  {
    from: 'Dakar',
    to: 'Ziguinchor',
    expectedDistance: 450, // km (approximate)
    expectedPrice: 15000, // FCFA
    description: 'Long distance - 5000 + 4×2500',
  },
];

/**
 * Validate pricing against reference routes
 * Returns true if all reference routes match expected prices
 */
export function validatePricingModel(): boolean {
  console.log('📊 Validating Carpooling Pricing Model\n');

  let allValid = true;

  REFERENCE_ROUTES.forEach(route => {
    const calculatedPrice = calculateCarpoolingPrice(route.expectedDistance);
    const isValid = calculatedPrice === route.expectedPrice;

    console.log(`Route: ${route.from} → ${route.to}`);
    console.log(`  Distance: ${route.expectedDistance} km`);
    console.log(`  Expected: ${route.expectedPrice} FCFA`);
    console.log(`  Calculated: ${calculatedPrice} FCFA`);
    console.log(`  Status: ${isValid ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`  Description: ${route.description}\n`);

    if (!isValid) {
      allValid = false;
    }
  });

  return allValid;
}

/**
 * Example pricing table for different distances
 */
export const PRICING_TABLE = [
  { distance: '0-100 km', price: 5000, examples: 'Dakar-Thiès, Dakar-Mbour' },
  { distance: '101-200 km', price: 7500, examples: 'Dakar-Kaolack' },
  { distance: '201-300 km', price: 10000, examples: 'Dakar-Saint-Louis' },
  { distance: '301-400 km', price: 12500, examples: 'Dakar-Tambacounda' },
  { distance: '401-500 km', price: 15000, examples: 'Dakar-Ziguinchor' },
];
