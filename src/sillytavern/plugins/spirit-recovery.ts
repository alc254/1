/**
 * Spirit Recovery Plugin
 * Slowly recovers qi pool percentage when not in combat.
 */

import { registerHandler } from '../plugin-system';
import type { HookContext } from '../types';

registerHandler('spirit-recovery', 'postApply', (ctx: HookContext) => {
  const vars = { ...ctx.variables };

  const currentQi = typeof vars['灵力池占比'] === 'number' ? vars['灵力池占比'] : 70;
  const safePercent = typeof vars['安全调用占比'] === 'number' ? vars['安全调用占比'] : 8;

  // Don't recover beyond 2x safe zone
  const maxRecovery = Math.min(safePercent * 2, 100);
  if (currentQi < maxRecovery) {
    vars['灵力池占比'] = Math.min(maxRecovery, currentQi + 1);
  }

  return { ...ctx, variables: vars };
});
