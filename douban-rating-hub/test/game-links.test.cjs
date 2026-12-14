'use strict';

// 豆瓣游戏条目页右栏「官方商店 / 参考链接」里的外站链接 → 精确的 Steam appId 与 Metacritic slug。
// Run: node --test douban-rating-hub/test/game-links.test.cjs
// hrefs 抄自 2026-12 的线上条目页（哈迪斯 30397999、巫师3 血与酒 26682759、塞尔达 英杰们的诗篇 27599942）。

const { test } = require('node:test');
const assert = require('node:assert');

const { gameExternalIds } = require('../douban-rating-hub.user.js');

test('哈迪斯：从商店与参考链接取 Steam appId 与 Metacritic slug', () => {
  assert.deepStrictEqual(gameExternalIds([
    'https://store.steampowered.com/app/1145360/',
    'https://store.playstation.com/concept/10002648',
    'https://www.nintendo.com/us/store/products/hades-switch/',
    'https://store.epicgames.com/p/hades',
    'https://www.supergiantgames.com/games/hades',
    'https://www.metacritic.com/game/hades/',
    'https://www.mobygames.com/game/122190/',
  ]), { steamAppId: '1145360', metacriticSlug: 'hades' });
});

test('标题搜不到的 DLC 也能靠链接定位', () => {
  assert.deepStrictEqual(gameExternalIds([
    'https://store.steampowered.com/app/378648/',
    'https://www.metacritic.com/game/the-witcher-3-wild-hunt-blood-and-wine',
  ]), { steamAppId: '378648', metacriticSlug: 'the-witcher-3-wild-hunt-blood-and-wine' });
});

test('没有 Steam / Metacritic 链接时为 null，交给标题搜索', () => {
  assert.deepStrictEqual(gameExternalIds([
    'https://ec.nintendo.com/HK/zh/titles/70010000096820',
    'https://www.nintendo.co.jp/zelda/botw/',
  ]), { steamAppId: null, metacriticSlug: null });
  assert.deepStrictEqual(gameExternalIds([]), { steamAppId: null, metacriticSlug: null });
});

test('只认精确的路径形状：别的站、搜索页、Metacritic 的电影页都不算', () => {
  assert.deepStrictEqual(gameExternalIds([
    'https://store.steampowered.com/search/?term=hades',
    'https://steamcommunity.com/app/1145360/',
    'https://www.metacritic.com/movie/hades/',
    'https://www.metacritic.com/search/hades/',
    'not a url',
  ]), { steamAppId: null, metacriticSlug: null });
});

test('Metacritic 地区子路径与查询串不影响 slug', () => {
  assert.deepStrictEqual(gameExternalIds([
    'http://metacritic.com/game/hades-ii/critic-reviews/?platform=pc',
    'https://store.steampowered.com/app/1145350/Hades_II/?snr=1_7',
  ]), { steamAppId: '1145350', metacriticSlug: 'hades-ii' });
});
