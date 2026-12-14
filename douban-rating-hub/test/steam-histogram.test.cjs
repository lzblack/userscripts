'use strict';

// Steam 好评率改从 appreviewhistogram 的按月 rollups 加总（appreviews?json=1 在 2026-12 起一律 302 回商店首页）。
// Run: node --test douban-rating-hub/test/steam-histogram.test.cjs

const { test } = require('node:test');
const assert = require('node:assert');

const { steamTotalsFromHistogram } = require('../douban-rating-hub.user.js');

test('按月 rollups 加总好评与差评', () => {
  assert.deepStrictEqual(steamTotalsFromHistogram({
    success: 1,
    results: { rollup_type: 'month', rollups: [
      { date: 1575158400, recommendations_up: 100, recommendations_down: 3 },
      { date: 1577836800, recommendations_up: 50, recommendations_down: 7 },
    ] },
  }), { positive: 150, total: 160, pct: 94 });
});

test('没有评测或接口失败时为 null', () => {
  assert.strictEqual(steamTotalsFromHistogram({ success: 1, results: { rollups: [] } }), null);
  assert.strictEqual(steamTotalsFromHistogram({ success: 1, results: { rollups: [{ recommendations_up: 0, recommendations_down: 0 }] } }), null);
  assert.strictEqual(steamTotalsFromHistogram({ success: 2 }), null);
  assert.strictEqual(steamTotalsFromHistogram(null), null);
});

test('字段缺失或是字符串时按数字处理', () => {
  assert.deepStrictEqual(steamTotalsFromHistogram({
    success: 1,
    results: { rollups: [{ recommendations_up: '9' }, { recommendations_down: 1 }] },
  }), { positive: 9, total: 10, pct: 90 });
});
