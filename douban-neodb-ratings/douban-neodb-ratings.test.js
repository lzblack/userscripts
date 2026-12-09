const { test } = require('node:test');
const assert = require('node:assert/strict');
const { doubanIdFromPath } = require('./douban-neodb-ratings.user.js');

test('条目页取到数字 id', () => {
  assert.equal(doubanIdFromPath('/subject/1292052/'), '1292052');
  assert.equal(doubanIdFromPath('/game/26817171/'), '26817171');
});

test('游戏频道的列表页没有 id（否则会拿页面标题去搜 NeoDB）', () => {
  for (const p of ['/game/', '/game/hot', '/game/highscore', '/game/explore', '/game/create']) {
    assert.equal(doubanIdFromPath(p), null, p);
  }
});
