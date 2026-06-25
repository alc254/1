/**
 * Signal Tracker Plugin
 * Passively increases signal exposure on each AI response.
 * Checks user input for qi/power keywords and adds extra exposure.
 */

import { registerHandler } from '../plugin-system';
import type { HookContext } from '../types';

// Power-related keywords that suggest active qi usage
const POWER_KEYWORDS = ['灵力', '法力', '仙术', '神识', '真气', '丹田', '功法', '法术', '符箓', '飞剑', '剑气', '灵气'];

registerHandler('signal-tracker', 'postApply', (ctx: HookContext) => {
  const vars = { ...ctx.variables };

  // Passive accumulation — always happens
  const currentSignal = typeof vars['信号暴露度'] === 'number' ? vars['信号暴露度'] : 0;
  vars['信号暴露度'] = Math.min(10, currentSignal + 0.3);

  // Active detection — check if user input mentions power keywords
  if (ctx.userInput) {
    const hasPowerUse = POWER_KEYWORDS.some((kw) => ctx.userInput!.includes(kw));
    if (hasPowerUse) {
      vars['信号暴露度'] = Math.min(10, vars['信号暴露度'] + 2);
    }
  }

  return { ...ctx, variables: vars };
});
