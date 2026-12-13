import type { AiCreditPurchaseConfig } from '../api/aiCredits.api';

export function isValidCustomCreditAmount(
  amount: string,
  config: AiCreditPurchaseConfig | undefined
): boolean {
  if (!config?.customPurchaseEnabled || !/^\d+$/.test(amount)) return false;

  const credits = Number(amount);
  const { customMinCredits: minimum, customMaxCredits: maximum, customStep: step } = config;
  if (
    !Number.isSafeInteger(credits) ||
    !Number.isSafeInteger(minimum) ||
    !Number.isSafeInteger(maximum) ||
    !Number.isSafeInteger(step) ||
    minimum < 0 ||
    maximum < minimum ||
    step <= 0
  ) {
    return false;
  }

  return credits >= minimum && credits <= maximum && (credits - minimum) % step === 0;
}
