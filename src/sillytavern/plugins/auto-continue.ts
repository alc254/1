/**
 * Auto-Continue Plugin
 * After AI response, if no <option> tags were produced, auto-sends [继续]
 * to keep the narrative flowing.
 */

import { registerHandler } from '../plugin-system';
import type { HookContext } from '../types';

// We use a module-level counter to prevent infinite loops
let continueCount = 0;

registerHandler('auto-continue', 'postPersist', (ctx: HookContext, cfg?: Record<string, any>) => {
  const maxContinues = cfg?.maxContinues ?? 3;

  // Check if the last assistant message has options
  const parsed = ctx.parsed;
  if (parsed && parsed.options && parsed.options.length > 0) {
    // Options found — stop continuing
    continueCount = 0;
    return ctx;
  }

  // Check if maintext was produced (has content)
  if (parsed && parsed.maintext && parsed.maintext.trim().length > 0) {
    if (continueCount < maxContinues) {
      continueCount++;
      // Signal that auto-continue should fire
      // The actual continue action is handled by the hook consumer (useSillytavern)
      return { ...ctx, variables: { ...ctx.variables, __autoContinue: true } };
    }
  }

  // Reset if nothing meaningful was produced (error/empty response)
  if (!parsed?.maintext || !parsed.maintext.trim()) {
    continueCount = 0;
  }

  return ctx;
});

/** Reset the auto-continue counter (call on new user message) */
export function resetAutoContinue(): void {
  continueCount = 0;
}
