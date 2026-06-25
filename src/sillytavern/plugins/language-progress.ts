/**
 * Language Progress Plugin
 * Gradually improves language mastery: listening, speaking, reading.
 */

import { registerHandler } from '../plugin-system';
import type { HookContext } from '../types';

registerHandler('language-progress', 'postApply', (ctx: HookContext) => {
  const vars = { ...ctx.variables };

  // Ensure language object exists
  if (typeof vars['语言'] !== 'object' || vars['语言'] == null) {
    vars['语言'] = { 听力: 0, 口语: 0, 识字: 0 };
  }
  const lang = { ...vars['语言'] };

  lang['听力'] = Math.min(100, (typeof lang['听力'] === 'number' ? lang['听力'] : 0) + 0.5);
  lang['口语'] = Math.min(100, (typeof lang['口语'] === 'number' ? lang['口语'] : 0) + 0.3);
  lang['识字'] = Math.min(100, (typeof lang['识字'] === 'number' ? lang['识字'] : 0) + 0.1);

  vars['语言'] = lang;

  // Also update the legacy flat-structured language values
  vars['语言.听力'] = lang['听力'];
  vars['语言.口语'] = lang['口语'];
  vars['语言.识字'] = lang['识字'];

  return { ...ctx, variables: vars };
});
