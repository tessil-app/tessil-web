import { planOf } from "./plans";

const MB = 1024 * 1024;
const GB = 1024 * MB;

/** What one new transfer may hold. Mirrors tessil-api/src/config/tiers.ts; the server decides. */
export function sendLimits(tier: string | null | undefined): { file: number; transfer: number } {
  switch (planOf(tier)) {
    case "pro":
      return { file: 5 * GB, transfer: 10 * GB };
    case "free":
      return { file: GB, transfer: GB };
    default:
      return { file: 500 * MB, transfer: 500 * MB };
  }
}
