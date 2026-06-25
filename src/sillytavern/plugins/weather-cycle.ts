/**
 * Weather Cycle Plugin
 * Rotates weather based on time of day.
 */

import { registerHandler } from '../plugin-system';
import type { HookContext } from '../types';

const WEATHER_BY_TIME: Record<string, string[]> = {
  '清晨': ['薄雾', '晴', '多云', '小雪'],
  '正午': ['晴', '多云', '晴', '阴'],
  '黄昏': ['阴', '小雪', '晴', '雾'],
  '深夜': ['暴风雪', '阴', '小雪', '晴'],
};

const DEFAULT_WEATHERS = ['晴', '多云', '阴', '小雪', '暴风雪', '雾'];

registerHandler('weather-cycle', 'postApply', (ctx: HookContext) => {
  const vars = { ...ctx.variables };

  const timeOfDay = String(vars['时间'] ?? '深夜');
  const candidates = WEATHER_BY_TIME[timeOfDay] ?? DEFAULT_WEATHERS;
  const newWeather = candidates[Math.floor(Math.random() * candidates.length)];

  // Only change weather ~30% of the time, otherwise gradual
  if (Math.random() < 0.3) {
    vars['天气'] = newWeather;
  }

  // Adjust temperature based on weather
  const oldTemp = typeof vars['温度'] === 'number' ? vars['温度'] : -38;
  if (vars['天气'] === '暴风雪') vars['温度'] = Math.max(-50, oldTemp - 2);
  else if (vars['天气'] === '晴') vars['温度'] = Math.min(-20, oldTemp + 3);
  else if (vars['天气'] === '薄雾') vars['温度'] = oldTemp + 1;

  return { ...ctx, variables: vars };
});
