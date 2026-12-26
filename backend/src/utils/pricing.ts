import type { IRequestItem } from '../models/Request.js';

export function calculateEstimatedFee(
  items: Pick<IRequestItem, 'estimatedWeightKg' | 'unitPricePerKg'>[]
): { estimatedFee: number; totalEstimatedWeightKg: number } {
  let estimatedFee = 0;
  let totalEstimatedWeightKg = 0;
  for (const item of items) {
    estimatedFee += Number(item.estimatedWeightKg) * Number(item.unitPricePerKg);
    totalEstimatedWeightKg += Number(item.estimatedWeightKg);
  }
  return {
    estimatedFee: Math.round(estimatedFee * 100) / 100,
    totalEstimatedWeightKg: Math.round(totalEstimatedWeightKg * 100) / 100,
  };
}

export function calculateFinalFee(
  items: Pick<IRequestItem, 'actualWeightKg' | 'unitPricePerKg'>[]
): { finalFee: number; totalActualWeightKg: number } {
  let finalFee = 0;
  let totalActualWeightKg = 0;
  for (const item of items) {
    const w = Number(item.actualWeightKg || 0);
    finalFee += w * Number(item.unitPricePerKg);
    totalActualWeightKg += w;
  }
  return {
    finalFee: Math.round(finalFee * 100) / 100,
    totalActualWeightKg: Math.round(totalActualWeightKg * 100) / 100,
  };
}
