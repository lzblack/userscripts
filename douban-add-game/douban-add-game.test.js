'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  parseAppId,
  parseDate,
  htmlToText,
  normalizeLatin,
  normalizeCjk,
  latinSegment,
  isTitleMatch,
  isSearchResultsPage,
  searchFailureReason,
  mapGenres,
  mapPlatforms,
  GENRE_MAP,
  DOUBAN_GENRES,
  coverCandidates,
  parseItemAssets,
  isSupportedType,
  isPayloadFresh,
  parseGameSearchResults,
  buildPayload,
  classifyDedup,
  steamAppIdFromGamePage,
  verifyCandidates,
  refineDedup,
  buildFillPlan,
  groupControls,
  detectStep,
} = require('./douban-add-game.user.js');

// ── Steam appdetails 样本（字段取自实测响应，正文截短） ────────────────────────
// 1145360 Hades：无中文商店名（schinese name 仍是 "Hades"）。
const HADES_ZH = {
  name: 'Hades',
  short_description: '挑战死神，在地狱中杀出血路。',
  about_the_game:
    '<span class="bb_img_ctn"><video class="bb_img" autoplay muted loop playsinline poster="https://x/p.avif" width=600 height=338 >' +
    '<source src="https://x/a.webm" type="video/webm; codecs=vp9"></video></span><br>' +
    '<strong>Hades</strong> 是一款高自由度砍杀型地下城游戏。' +
    '<h2 class="bb_tag" >杀出地狱</h2>作为不朽的冥界王子，你将挥舞着来自奥林匹斯山的武器。' +
    '<ul class="bb_ul"><li>肉鸽式玩法<br></li><li>数千种武器组合<br></li></ul>' +
    '<img src="https://x/img.jpg">Supergiant &amp; Co.',
  website: 'http://www.supergiantgames.com',
  header_image:
    'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/header.jpg?t=1758127023',
  developers: ['Supergiant Games'],
  publishers: ['Supergiant Games'],
  platforms: { windows: true, mac: true, linux: false },
  genres: [
    { id: '1', description: '动作' },
    { id: '23', description: '独立' },
    { id: '3', description: '角色扮演' },
  ],
  release_date: { coming_soon: false, date: '2020 年 9 月 17 日' },
};
const HADES_EN = {
  name: 'Hades',
  release_date: { coming_soon: false, date: 'Sep 17, 2020' },
};

// 2358720 黑神话：悟空——有中文商店名，中英名都在。
const WUKONG_ZH = {
  name: '黑神话：悟空',
  short_description: '《黑神话：悟空》是一款以中国神话为背景的动作角色扮演游戏。',
  about_the_game: '<p>你将扮演一位「天命人」。</p>',
  website: 'https://www.heishenhua.com',
  developers: ['Game Science'],
  publishers: ['Game Science'],
  platforms: { windows: true, mac: false, linux: false },
  genres: [
    { id: '1', description: '动作' },
    { id: '25', description: '冒险' },
    { id: '3', description: '角色扮演' },
  ],
  release_date: { coming_soon: false, date: '2024 年 8 月 19 日' },
};
const WUKONG_EN = {
  name: 'Black Myth: Wukong',
  release_date: { coming_soon: false, date: 'Aug 19, 2024' },
};

const AT = 1_700_000_000_000;
const build = (zh, en, appid, assets) =>
  buildPayload({ zh, en, appid, assets, url: `https://store.steampowered.com/app/${appid}/`, now: AT });

// ── parseAppId ──────────────────────────────────────────────────────────────
test('parseAppId: 取 /app/{id}/ 的数字段', () => {
  assert.equal(parseAppId('/app/1145360/Hades/'), 1145360);
  assert.equal(parseAppId('/app/1145360'), 1145360);
  assert.equal(parseAppId('/app/1145360/Hades/?snr=1_7_7_230_150_1'), 1145360);
  // 年龄门页面同样落在 /app/{id}/ 下，因此不需要特判
  assert.equal(parseAppId('/agecheck/app/1145360/'), 1145360);
});

test('parseAppId: 非 app 页返回 null', () => {
  assert.equal(parseAppId('/search/?term=hades'), null);
  assert.equal(parseAppId('/bundle/232/'), null);
  assert.equal(parseAppId(''), null);
  assert.equal(parseAppId(null), null);
});

// ── parseDate ───────────────────────────────────────────────────────────────
test('parseDate: 解析 Steam 英文发行日期', () => {
  assert.deepEqual(parseDate('Sep 17, 2020'), { y: 2020, m: 9, d: 17 });
  assert.deepEqual(parseDate('Aug 19, 2024'), { y: 2024, m: 8, d: 19 });
  assert.deepEqual(parseDate('December 10, 2020'), { y: 2020, m: 12, d: 10 });
  assert.deepEqual(parseDate('Q3 2026'), { y: 2026, m: null, d: null });
  assert.deepEqual(parseDate('2026'), { y: 2026, m: null, d: null });
});

test('parseDate: 无年份或未定档返回 null', () => {
  assert.equal(parseDate('Coming soon'), null);
  assert.equal(parseDate('To be announced'), null);
  assert.equal(parseDate(''), null);
  assert.equal(parseDate(null), null);
});

// ── htmlToText ──────────────────────────────────────────────────────────────
test('htmlToText: 丢弃媒体、块级换行、li 加前缀、解实体', () => {
  const t = htmlToText(HADES_ZH.about_the_game);
  assert.ok(!/video|source|img|<|>/.test(t), `残留标签: ${t}`);
  assert.ok(t.startsWith('Hades 是一款高自由度砍杀型地下城游戏。'), t);
  assert.ok(t.includes('\n杀出地狱\n'), t); // h2 前后成块
  assert.ok(t.includes('· 肉鸽式玩法'), t);
  assert.ok(t.includes('· 数千种武器组合'), t);
  assert.ok(t.endsWith('Supergiant & Co.'), t); // &amp; 已解码
});

test('htmlToText: 空白折叠且不留超过一个空行', () => {
  const t = htmlToText('<p>一</p><br><br><br><p>二</p>');
  assert.equal(t, '一\n\n二');
  assert.equal(htmlToText('&nbsp;&nbsp;a&nbsp;b'), 'a b');
  assert.equal(htmlToText(''), '');
  assert.equal(htmlToText(null), '');
});

// ── 标题归一 / 匹配 ─────────────────────────────────────────────────────────
test('normalizeLatin / normalizeCjk: 各取一路字符', () => {
  assert.equal(normalizeLatin('哈迪斯 Hades'), 'hades');
  assert.equal(normalizeLatin("Hades' Star: DARK NEBULA"), 'hadesstardarknebula');
  assert.equal(normalizeLatin('Sam & Max'), 'samandmax');
  assert.equal(normalizeCjk('黑神话：悟空 Black Myth: Wukong'), '黑神话悟空');
  assert.equal(normalizeCjk('Hades'), '');
});

test('isTitleMatch: 中英任一路精确相等即命中', () => {
  const hades = build(HADES_ZH, HADES_EN, 1145360);
  const wukong = build(WUKONG_ZH, WUKONG_EN, 2358720);
  assert.equal(isTitleMatch('哈迪斯 Hades', hades), true); // 英文路命中
  assert.equal(isTitleMatch('黑神话：悟空 Black Myth: Wukong', wukong), true);
  assert.equal(isTitleMatch('黑神话：悟空', wukong), true); // 中文路命中
  assert.equal(isTitleMatch('哈迪斯2 Hades II', hades), false);
  assert.equal(isTitleMatch("冥王星：黑暗星云 Hades' Star: DARK NEBULA", hades), false);
});

test('isTitleMatch: 数字续作——中文段里的序号不能污染英文段', () => {
  // 豆瓣把序号写在中文名上（「哈迪斯2 Hades II」）。整串归一得 '2hadesii'，
  // 与 payload 的 'hadesii' 对不上；而续作往往没有中文商店名，中文那路也救不了。
  const sequel = { title: 'Hades II', titleEn: 'Hades II' };
  assert.equal(isTitleMatch('哈迪斯2 Hades II', sequel), true);
  assert.equal(isTitleMatch('街霸6 Street Fighter 6', { title: 'Street Fighter 6', titleEn: 'Street Fighter 6' }), true);
  // 不能因此放宽到误伤：一代不该匹配二代，反之亦然
  assert.equal(isTitleMatch('哈迪斯 Hades', sequel), false);
  assert.equal(isTitleMatch('哈迪斯2 Hades II', { title: 'Hades', titleEn: 'Hades' }), false);
});

test('latinSegment: 丢掉含 CJK 的词块；整串都含 CJK 时退回原串', () => {
  assert.equal(latinSegment('哈迪斯2 Hades II'), 'Hades II');
  assert.equal(latinSegment('Hades II'), 'Hades II');
  assert.equal(latinSegment('黑神话：悟空'), '黑神话：悟空'); // 没有可留的词块 → 原样交给 normalizeLatin 归零
  assert.equal(latinSegment('哈迪斯Hades'), '哈迪斯Hades'); // 无空格分隔时保持旧行为
});

test('isTitleMatch: 空归一结果不算命中（纯中文条目 vs 纯英文 payload）', () => {
  const hades = build(HADES_ZH, HADES_EN, 1145360);
  assert.equal(isTitleMatch('仙剑奇侠传', hades), false); // 双方 CJK 都不为空才比
  assert.equal(isTitleMatch('', hades), false);
});

// ── 类型 / 平台映射 ─────────────────────────────────────────────────────────
test('mapGenres: 按 Steam genre id 映射到豆瓣类型名，无对应的进 unmapped', () => {
  const r = mapGenres(HADES_ZH.genres);
  assert.deepEqual(r.genres, ['动作', '角色扮演']);
  assert.deepEqual(r.unmapped, ['独立']); // Steam 23 Indie 在豆瓣无对应
});

test('mapGenres: 覆盖全部八条映射且去重', () => {
  const ids = [1, 2, 3, 9, 18, 25, 28, 29].map((id) => ({ id: String(id), description: 'x' }));
  assert.deepEqual(mapGenres(ids).genres, [
    '动作', '策略', '角色扮演', '竞速', '体育', '冒险', '模拟', '大型多人在线',
  ]);
  const dup = mapGenres([{ id: '1', description: 'a' }, { id: '1', description: 'a' }]);
  assert.equal(dup.genres.length, 1);
  assert.deepEqual(mapGenres(null), { genres: [], unmapped: [] });
});

test('mapGenres: 映射目标必须都在建条目页的类型全表里', () => {
  // 建条目页有 19 个类型，比 /game/explore 筛选器的 15 个多；映射写错字就填不进去。
  for (const name of Object.values(GENRE_MAP)) {
    assert.ok(DOUBAN_GENRES.includes(name), `${name} 不在豆瓣类型表里`);
  }
});

test('mapPlatforms: 只映射 Steam 能确知的三个', () => {
  assert.deepEqual(mapPlatforms({ windows: true, mac: true, linux: false }), ['PC', 'Mac']);
  assert.deepEqual(mapPlatforms({ windows: true, mac: false, linux: true }), ['PC', 'Linux']);
  assert.deepEqual(mapPlatforms(null), []);
});

// ── 封面 ────────────────────────────────────────────────────────────────────
const A = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps';

// GetItems 实测响应（截取 assets）。asset_url_format 里的 ${FILENAME} 是字面占位符，
// 故用普通引号字符串，不能写进模板字面量。
const MINDBREAK_ITEMS = {
  response: {
    store_items: [{
      appid: 3470490, success: 1,
      assets: {
        asset_url_format: 'steam/apps/3470490/${FILENAME}?t=1787655679',
        header: '66dc56656360fcf8372dbceea37698ae874e4b4f/header.jpg',
        library_capsule: '406767df736ffceee28bbc9a7bb013ae1b5a05dc/library_capsule.jpg',
        library_capsule_2x: '406767df736ffceee28bbc9a7bb013ae1b5a05dc/library_capsule_2x.jpg',
      },
    }],
  },
};
const HADES_ASSETS = {
  asset_url_format: 'steam/apps/1145360/${FILENAME}?t=1758127023',
  header: 'header.jpg',
  library_capsule: 'library_600x900.jpg',
  library_capsule_2x: 'library_600x900_2x.jpg',
};

test('parseItemAssets: 取出对应 appid 的 assets', () => {
  const a = parseItemAssets(MINDBREAK_ITEMS, 3470490);
  assert.equal(a.library_capsule_2x, '406767df736ffceee28bbc9a7bb013ae1b5a05dc/library_capsule_2x.jpg');
});

test('parseItemAssets: 失败/不存在/缺格式一律 null', () => {
  // 999999999 实测返回 success:15、appid:0、无 assets
  const unknown = { response: { store_items: [{ id: 999999999, success: 15, appid: 0 }] } };
  assert.equal(parseItemAssets(unknown, 999999999), null);
  assert.equal(parseItemAssets(MINDBREAK_ITEMS, 1145360), null); // appid 对不上
  assert.equal(parseItemAssets({ response: {} }, 3470490), null);
  assert.equal(parseItemAssets(null, 3470490), null);
  const noFmt = { response: { store_items: [{ appid: 1, success: 1, assets: { header: 'h.jpg' } }] } };
  assert.equal(parseItemAssets(noFmt, 1), null);
});

test('coverCandidates: 竖版取自 GetItems 的现行文件名，header 兜底', () => {
  const header = `${A}/3470490/66dc56656360fcf8372dbceea37698ae874e4b4f/header.jpg?t=1787655679`;
  const out = coverCandidates(parseItemAssets(MINDBREAK_ITEMS, 3470490), header);
  assert.deepEqual(out, [
    `${A}/3470490/406767df736ffceee28bbc9a7bb013ae1b5a05dc/library_capsule_2x.jpg?t=1787655679`,
    `${A}/3470490/406767df736ffceee28bbc9a7bb013ae1b5a05dc/library_capsule.jpg?t=1787655679`,
    header,
  ]);
});

test('coverCandidates: 回归 3470490——不再去拼 appid 裸路径上的旧竖版', () => {
  // 改名前（Mindbound）的竖版仍留在 .../apps/3470490/library_600x900*.jpg 上且 200，
  // 拼路径会注入错图。
  const out = coverCandidates(parseItemAssets(MINDBREAK_ITEMS, 3470490), '');
  assert.ok(out.every((u) => !/\/apps\/3470490\/library_600x900/.test(u)), out.join('\n'));
});

test('coverCandidates: 老式无哈希段的 app 同样按 GetItems 拼', () => {
  const header = `${A}/1145360/header.jpg?t=1758127023`;
  assert.deepEqual(coverCandidates(HADES_ASSETS, header), [
    `${A}/1145360/library_600x900_2x.jpg?t=1758127023`,
    `${A}/1145360/library_600x900.jpg?t=1758127023`,
    header,
  ]);
});

test('coverCandidates: 拿不到 assets 时只剩 header；两者皆无则空', () => {
  assert.deepEqual(coverCandidates(null, 'https://x/h.jpg'), ['https://x/h.jpg']);
  assert.deepEqual(coverCandidates({ asset_url_format: 'steam/apps/1/${FILENAME}' }, 'https://x/h.jpg'), ['https://x/h.jpg']);
  assert.deepEqual(coverCandidates(null, ''), []);
  assert.deepEqual(coverCandidates(undefined, null), []);
});

test('isSupportedType: 只接 game，DLC/原声带/demo 一律不接', () => {
  assert.equal(isSupportedType('game'), true);
  assert.equal(isSupportedType('music'), false); // 1206340 Hades Original Soundtrack
  assert.equal(isSupportedType('dlc'), false);
  assert.equal(isSupportedType('demo'), false);
  assert.equal(isSupportedType(undefined), false);
});

// ── isPayloadFresh ──────────────────────────────────────────────────────────
test('isPayloadFresh: TTL 窗口内为真', () => {
  const p = { source: { capturedAt: 1000 } };
  assert.equal(isPayloadFresh(p, 1500, 300), false); // 已过期
  assert.equal(isPayloadFresh(p, 1500, 600), true); // 边界内
  assert.equal(isPayloadFresh(p, 1500, 500), false); // 边界上（严格小于）
  assert.equal(isPayloadFresh({}, 1500, 600_000), false);
  assert.equal(isPayloadFresh(null, 1500, 600_000), false);
});

// ── buildPayload ────────────────────────────────────────────────────────────
test('buildPayload: 无中文名时中英同名', () => {
  const p = build(HADES_ZH, HADES_EN, 1145360);
  assert.equal(p.appid, 1145360);
  assert.equal(p.title, 'Hades');
  assert.equal(p.titleEn, 'Hades');
  assert.equal(p.hasChineseName, false);
  assert.deepEqual(p.developers, ['Supergiant Games']);
  assert.deepEqual(p.releaseDate, { y: 2020, m: 9, d: 17 }); // 取自英文响应
  assert.equal(p.comingSoon, false);
  assert.deepEqual(p.genres, ['动作', '角色扮演']);
  assert.deepEqual(p.unmappedGenres, ['独立']);
  assert.deepEqual(p.platforms, ['PC', 'Mac']);
  assert.equal(p.website, 'http://www.supergiantgames.com');
  assert.ok(p.description.startsWith('Hades 是一款高自由度砍杀型地下城游戏。'));
  assert.deepEqual(p.coverCandidates, [HADES_ZH.header_image]); // 无 assets 只剩 header
  assert.equal(p.source.name, 'steam');
  assert.equal(p.source.capturedAt, AT);
});

test('buildPayload: assets 透传给封面候选，竖版排在 header 前', () => {
  const p = build(HADES_ZH, HADES_EN, 1145360, HADES_ASSETS);
  assert.deepEqual(p.coverCandidates, [
    `${A}/1145360/library_600x900_2x.jpg?t=1758127023`,
    `${A}/1145360/library_600x900.jpg?t=1758127023`,
    HADES_ZH.header_image,
  ]);
});

test('buildPayload: 有中文名时中英名分列', () => {
  const p = build(WUKONG_ZH, WUKONG_EN, 2358720);
  assert.equal(p.title, '黑神话：悟空');
  assert.equal(p.titleEn, 'Black Myth: Wukong');
  assert.equal(p.hasChineseName, true);
  assert.deepEqual(p.releaseDate, { y: 2024, m: 8, d: 19 });
});

test('buildPayload: 剥掉 Steam 中文名自带的整对书名号', () => {
  // 实测 2584270 的 schinese name 就是「《致命躯壳 II》」；豆瓣条目名不带书名号。
  const p = build({ ...WUKONG_ZH, name: '《致命躯壳 II》' }, { ...WUKONG_EN, name: 'Mortal Shell II' }, 2584270);
  assert.equal(p.title, '致命躯壳 II');
  // 只剥完整包住整个标题的那一对，名字内部的书名号不动
  assert.equal(build({ ...WUKONG_ZH, name: '重返《魔兽世界》' }, WUKONG_EN, 1).title, '重返《魔兽世界》');
  assert.equal(build({ ...WUKONG_ZH, name: '《一》与《二》' }, WUKONG_EN, 1).title, '《一》与《二》');
});

test('buildPayload: 未发售走 comingSoon，日期可为 null', () => {
  const zh = { ...HADES_ZH, release_date: { coming_soon: true, date: '即将推出' } };
  const en = { name: 'Hades', release_date: { coming_soon: true, date: 'Coming soon' } };
  const p = build(zh, en, 1145360);
  assert.equal(p.comingSoon, true);
  assert.equal(p.releaseDate, null);
});

test('buildPayload: 英文响应缺失时退回中文响应，不崩', () => {
  const p = build(HADES_ZH, null, 1145360);
  assert.equal(p.titleEn, 'Hades'); // 无英文响应就沿用 schinese name
  assert.equal(p.releaseDate, null); // 中文日期不解析，宁缺勿错
  assert.ok(p.warnings.includes('缺发行日期'));
});

test('buildPayload: 简介缺失时退回 short_description 并告警', () => {
  const p = build({ ...HADES_ZH, about_the_game: '' }, HADES_EN, 1145360);
  assert.equal(p.description, '挑战死神，在地狱中杀出血路。');
  const empty = build({ ...HADES_ZH, about_the_game: '', short_description: '' }, HADES_EN, 1145360);
  assert.equal(empty.description, '');
  assert.ok(empty.warnings.includes('缺简介'));
});

// ── parseGameSearchResults ──────────────────────────────────────────────────
const SEARCH_HTML = fs.readFileSync(path.join(__dirname, 'fixture-search.html'), 'utf8');

test('parseGameSearchResults: 从 sid 重建裸条目 URL，不用 link2 包装', () => {
  const items = parseGameSearchResults(SEARCH_HTML);
  assert.equal(items.length, 3);
  assert.deepEqual(items[0], {
    id: 30397999,
    title: '哈迪斯 Hades',
    url: 'https://www.douban.com/game/30397999/',
    rating: '9.2',
    cast: '游戏 / 乱斗/清版 / 角色扮演 / 动作 PC / iPhone / iPad / PS5 / XSX / Nintendo Switch / Steam Deck / PS4 / Xbox One',
  });
});

test('parseGameSearchResults: 评价人数不足时 rating 为 null，标题实体已解码', () => {
  const items = parseGameSearchResults(SEARCH_HTML);
  assert.equal(items[2].rating, null);
  assert.equal(items[2].title, "冥王星：黑暗星云 Hades' Star: DARK NEBULA");
});

test('parseGameSearchResults: 空页/垃圾输入返回空数组', () => {
  assert.deepEqual(parseGameSearchResults('<div class="result-list"></div>'), []);
  assert.deepEqual(parseGameSearchResults(''), []);
  assert.deepEqual(parseGameSearchResults(null), []);
});

// ── classifyDedup ───────────────────────────────────────────────────────────
test('classifyDedup: 精确命中 → hit，附带条目与评分', () => {
  const p = build(HADES_ZH, HADES_EN, 1145360);
  const r = classifyDedup(p, parseGameSearchResults(SEARCH_HTML));
  assert.equal(r.kind, 'hit');
  assert.equal(r.item.id, 30397999);
  assert.equal(r.item.rating, '9.2');
});

test('classifyDedup: 有结果但不精确 → maybe，只留前三条', () => {
  const p = build({ ...HADES_ZH, name: 'Bastion' }, { ...HADES_EN, name: 'Bastion' }, 107100);
  const items = parseGameSearchResults(SEARCH_HTML);
  const r = classifyDedup(p, [...items, ...items]);
  assert.equal(r.kind, 'maybe');
  assert.equal(r.items.length, 3);
});

test('classifyDedup: 无结果 → none', () => {
  const p = build(HADES_ZH, HADES_EN, 1145360);
  assert.deepEqual(classifyDedup(p, []), { kind: 'none', items: [] });
});

test('classifyDedup: 续作能命中已有条目，不退成 maybe', () => {
  const sequel = build({ ...HADES_ZH, name: 'Hades II' }, { ...HADES_EN, name: 'Hades II' }, 1145350);
  const r = classifyDedup(sequel, parseGameSearchResults(SEARCH_HTML));
  assert.equal(r.kind, 'hit');
  assert.equal(r.item.id, 36185144);
});

// ── 条目页 Steam 链接核对 ────────────────────────────────────────────────────
const GAME_LINKS_HTML = fs.readFileSync(path.join(__dirname, 'fixture-game-links.html'), 'utf8');

test('steamAppIdFromGamePage: 从条目页右栏外链读出 Steam appid', () => {
  assert.equal(steamAppIdFromGamePage(GAME_LINKS_HTML), '1145360');
});

test('steamAppIdFromGamePage: 没有 Steam 链接 → null；正文里提到的 Steam 链接不算', () => {
  assert.equal(steamAppIdFromGamePage('<div class="game-related-links"><a class="game-related-link" href="https://ec.nintendo.com/HK/zh/titles/1">Nintendo</a></div>'), null);
  assert.equal(steamAppIdFromGamePage('<div class="review">见 https://store.steampowered.com/app/620/ <a href="https://store.steampowered.com/app/620/">x</a></div>'), null);
  assert.equal(steamAppIdFromGamePage(''), null);
});

test('verifyCandidates: 名字精确命中的排第一，最多三条', () => {
  const p = build(HADES_ZH, HADES_EN, 1145360);
  const items = parseGameSearchResults(SEARCH_HTML);
  const ids = verifyCandidates(p, [...items].reverse()).map((it) => it.id);
  assert.equal(ids[0], 30397999);
  assert.equal(ids.length, 3);
});

test('refineDedup: 候选页的 Steam appid 一致 → hit，即使名字对不上', () => {
  const p = build({ ...HADES_ZH, name: 'Hades Deluxe' }, { ...HADES_EN, name: 'Hades Deluxe' }, 1145360);
  const items = parseGameSearchResults(SEARCH_HTML);
  const r = refineDedup(p, items, new Map([[30397999, '1145360']]));
  assert.equal(r.kind, 'hit');
  assert.equal(r.item.id, 30397999);
  assert.equal(r.by, 'steam');
});

test('refineDedup: 名字精确命中但页面链到别的 appid → 不算已收录', () => {
  const p = build(HADES_ZH, HADES_EN, 999999);
  const items = parseGameSearchResults(SEARCH_HTML);
  const r = refineDedup(p, items, new Map([[30397999, '1145360']]));
  assert.notEqual(r.kind, 'hit');
  assert.ok(r.items.every((it) => it.id !== 30397999));
});

test('refineDedup: 页面没有 Steam 链接或没取到 → 按名字判定，与原来一致', () => {
  const p = build(HADES_ZH, HADES_EN, 1145360);
  const items = parseGameSearchResults(SEARCH_HTML);
  assert.deepEqual(refineDedup(p, items, new Map([[30397999, null]])), classifyDedup(p, items));
  assert.deepEqual(refineDedup(p, items, new Map()), classifyDedup(p, items));
});

test('refineDedup: 候选全都链到别的游戏 → none', () => {
  const p = build({ ...HADES_ZH, name: 'Bastion' }, { ...HADES_EN, name: 'Bastion' }, 107100);
  const items = parseGameSearchResults(SEARCH_HTML);
  const map = new Map(items.map((it) => [it.id, '1']));
  assert.deepEqual(refineDedup(p, items, map), { kind: 'none', items: [] });
});

// ── isSearchResultsPage ─────────────────────────────────────────────────────
const EMPTY_HTML = fs.readFileSync(path.join(__dirname, 'fixture-search-empty.html'), 'utf8');

test('isSearchResultsPage: 真结果页与真零结果页都认', () => {
  assert.equal(isSearchResultsPage(SEARCH_HTML), true);
  assert.equal(isSearchResultsPage(EMPTY_HTML), true);
  assert.deepEqual(parseGameSearchResults(EMPTY_HTML), []); // 零结果就是零结果
});

const BYWATER_HTML = fs.readFileSync(path.join(__dirname, 'fixture-search-bywater.html'), 'utf8');

test('isSearchResultsPage: 换成 bywater 前端后的搜索页也认（配置挪到了 BYWATER.search.resultConfig）', () => {
  assert.equal(isSearchResultsPage(BYWATER_HTML), true);
  assert.deepEqual(parseGameSearchResults(BYWATER_HTML), []);
});

const BYWATER_HITS_HTML = fs.readFileSync(path.join(__dirname, 'fixture-search-bywater-hits.html'), 'utf8');

test('bywater 前端的有结果页：认得出、解析得出、查重判得出', () => {
  assert.equal(isSearchResultsPage(BYWATER_HITS_HTML), true);
  const items = parseGameSearchResults(BYWATER_HITS_HTML);
  assert.equal(items.length, 5);
  assert.deepEqual(items[0], {
    id: 30397999,
    title: '哈迪斯 Hades',
    url: 'https://www.douban.com/game/30397999/',
    rating: '9.2',
    cast: '游戏 / 乱斗/清版 / 角色扮演 / 动作 PC / iPhone / iPad / PS5 / XSX / Nintendo Switch / Steam Deck / PS4 / Xbox One',
  });
  assert.equal(items[2].title, "冥王星 Hades' Star");
  assert.equal(items[2].rating, null);
  const result = classifyDedup({ titleEn: 'Hades', title: '哈迪斯' }, items);
  assert.equal(result.kind, 'hit');
  assert.equal(result.item.id, 30397999);
});

test('isSearchResultsPage: 光有 .search-result 不够，还得有搜索配置', () => {
  assert.equal(isSearchResultsPage('<div class="search-result"></div>'), false);
});

// ── searchFailureReason ─────────────────────────────────────────────────────
// 「查重失败」原先不分原因；这里把每种失败说清楚，角标和控制台才能定位。
test('searchFailureReason: 真结果页返回 null', () => {
  const resp = { status: 200, finalUrl: 'https://www.douban.com/search?cat=3114&q=Hades', responseText: BYWATER_HITS_HTML };
  assert.equal(searchFailureReason(resp), null);
});

test('searchFailureReason: 非 200 报状态码', () => {
  assert.match(searchFailureReason({ status: 403, responseText: '' }), /HTTP 403/);
});

test('searchFailureReason: 被跳出 /search（验证码/风控）时报落地地址', () => {
  const resp = { status: 200, finalUrl: 'https://sec.douban.com/b?r=x', responseText: '<html></html>' };
  assert.match(searchFailureReason(resp), /sec\.douban\.com/);
});

test('searchFailureReason: 页面结构对不上时说缺哪个标记', () => {
  const base = { status: 200, finalUrl: 'https://www.douban.com/search?cat=3114&q=x' };
  assert.match(searchFailureReason({ ...base, responseText: '<div class="search-result"></div>' }), /搜索配置/);
  assert.match(searchFailureReason({ ...base, responseText: 'BYWATER.search.resultConfig = {}' }), /search-result/);
});

test('isSearchResultsPage: 200 的验证码/风控页不认，避免假装「没搜到」', () => {
  // 风控页也回 200 且没有 .result；若当成 none，用户会照着建出重复条目。
  const captcha = '<html><body><div class="captcha"><img src="/misc/captcha"><form>请输入验证码</form></div></body></html>';
  assert.equal(isSearchResultsPage(captcha), false);
  assert.equal(isSearchResultsPage('<html><body>502 Bad Gateway</body></html>'), false);
  assert.equal(isSearchResultsPage(''), false);
  assert.equal(isSearchResultsPage(null), false);
});

// ── buildFillPlan ───────────────────────────────────────────────────────────
// 标签取自登录态第二步「详细资料」实拍：名称（原文）与中文名称分列两个字段，
// 没有「别名」，日期只有一个「发售时间」。
test('buildFillPlan: 有中文名的完整 payload —— 原文名与中文名分列、无告警', () => {
  const plan = buildFillPlan(build(WUKONG_ZH, WUKONG_EN, 2358720));
  const byLabel = Object.fromEntries(plan.texts.map((t) => [t.label, t.value]));
  assert.equal(byLabel['名称'], 'Black Myth: Wukong'); // 原文名
  assert.equal(byLabel['中文名称'], '黑神话：悟空');
  // 建条目页两步都没有开发商/发行商/官网的输入框——不进回填，改成「创建后手动补」清单
  assert.equal(byLabel['开发商'], undefined);
  assert.deepEqual(plan.manual, [
    { label: '开发商', value: 'Game Science' },
    { label: '发行商', value: 'Game Science' },
    { label: '官方网站', value: 'https://www.heishenhua.com' },
  ]);
  assert.deepEqual(plan.date, { field: '发售时间', y: 2024, m: 8, d: 19 });
  assert.deepEqual(plan.genres, ['动作', '冒险', '角色扮演']);
  assert.deepEqual(plan.platforms, ['PC']);
  assert.ok(plan.textareas.some((a) => a.label === '简介' && a.value.includes('天命人')));
  assert.deepEqual(plan.warnings, []); // manual 不算告警，它是正常流程的一部分
});

test('buildFillPlan: 没有可手动补的信息时 manual 为空', () => {
  const bare = { ...WUKONG_ZH, developers: [], publishers: [], website: '' };
  assert.deepEqual(buildFillPlan(build(bare, WUKONG_EN, 2358720)).manual, []);
  assert.deepEqual(buildFillPlan(null).manual, []);
});

test('buildFillPlan: 无中文名 → 中文名称留空，不拿英文名去凑', () => {
  const plan = buildFillPlan(build(HADES_ZH, HADES_EN, 1145360));
  const byLabel = Object.fromEntries(plan.texts.map((t) => [t.label, t.value]));
  assert.equal(byLabel['名称'], 'Hades');
  assert.equal(byLabel['中文名称'], undefined); // 压根不进回填列表
  assert.ok(plan.skipped.includes('中文名称'));
  assert.ok(plan.warnings.some((w) => w.includes('中文名')));
  assert.ok(plan.warnings.some((w) => w.includes('独立'))); // 未映射类型要人工补
});

test('buildFillPlan: 未发售仍填「发售时间」，另出一条提醒', () => {
  // 建条目页只有一个日期字段，提示语写明未发售就填预计时间。
  const zh = { ...WUKONG_ZH, release_date: { coming_soon: true, date: '即将推出' } };
  const en = { ...WUKONG_EN, release_date: { coming_soon: true, date: 'Q4 2026' } };
  const plan = buildFillPlan(build(zh, en, 2358720));
  assert.equal(plan.date.field, '发售时间');
  assert.equal(plan.date.y, 2026);
  assert.equal(plan.date.m, null);
  assert.ok(plan.warnings.some((w) => w.includes('预计发售时间')));
});

// ── 表单归组（不依赖表单是 table / div / dl 哪种结构） ──────────────────────
const L = (text) => ({ kind: 'label', text });
const C = (control, text) => ({ kind: 'control', control, text: text || '' });

/** 按登录态第二步实拍复刻的 token 流：标签在左、控件在右，复选框自带文字。 */
const step2Tokens = () => [
  L('名称'), L('请填写 游戏名称（原文），如：Diablo III'), C('text'),
  L('中文名称'), L('请填写 游戏中文名称，如：暗黑破坏神 3'), C('text'),
  L('平台'), L('必填，该游戏可运行的平台'),
  C('checkbox', 'PC'), C('checkbox', 'Mac'), C('checkbox', 'Linux'), C('checkbox', 'PS5'),
  L('类型'), L('必填，该游戏所属的游戏类型'),
  C('checkbox', '动作'), C('checkbox', '策略'), C('checkbox', '角色扮演'), C('checkbox', '模拟'),
  L('发售时间'), L('必填，若游戏尚未发售请填写预计发售时间'),
  C('select'), L('年'), C('select'), L('月'), C('select'), L('日'),
  L('简介'), L('简介是条目的完整说明'), C('textarea'),
  L('图标'), L('可选，请不要上传带有水印的图标'), C('file'),
];

test('groupControls: 控件归到最近的前驱字段标签', () => {
  const g = groupControls(step2Tokens());
  assert.deepEqual(g.groups['名称'].map((c) => c.control), ['text']);
  assert.deepEqual(g.groups['平台'].map((c) => c.text), ['PC', 'Mac', 'Linux', 'PS5']);
  assert.deepEqual(g.groups['类型'].map((c) => c.text), ['动作', '策略', '角色扮演', '模拟']);
  assert.deepEqual(g.groups['发售时间'].map((c) => c.control), ['select', 'select', 'select']);
  assert.deepEqual(g.groups['简介'].map((c) => c.control), ['textarea']);
  assert.deepEqual(g.groups['图标'].map((c) => c.control), ['file']);
  assert.deepEqual(g.missing, []);
});

test('groupControls: 提示语与「年/月/日」不夺走归属', () => {
  // 只有 FIELD 表里的标签才开新组；说明文字、单位字都只是过路 token。
  const g = groupControls(step2Tokens());
  assert.equal(g.groups['发售时间'].length, 3); // 没被「年」截断
  assert.equal(g.groups['中文名称'].length, 1); // 没被提示语吞掉
});

test('groupControls: 名字取不到时留空，绝不拿上一个标签顶替', () => {
  // 这两种形状在 token 层完全同形，猜「上一个标签」就会把提示语当成选项名：
  //   [平台][必填，该游戏可运行的平台][□]  ← 上一个标签是提示语
  //   [平台][PC][□]                        ← 上一个标签是选项名
  // 所以宁可留空、让它匹配不上并如实报「没找到控件」。
  // 名字由 DOM 侧的 controlText() 从 label 结构里取，正常页面走不到这条分支。
  const g = groupControls([L('平台'), L('必填，该游戏可运行的平台'), C('checkbox')]);
  assert.equal(g.groups['平台'][0].text, '');
  assert.deepEqual(
    groupControls([L('平台'), C('checkbox', 'PC'), C('checkbox', 'Mac')]).groups['平台'].map((c) => c.text),
    ['PC', 'Mac']
  );
});

test('groupControls: 标签的空白与必填标记不影响匹配', () => {
  const g = groupControls([L(' 名 称 ：'), C('text'), L('简介*'), C('textarea')]);
  assert.deepEqual(Object.keys(g.groups), ['名称', '简介']);
});

test('groupControls: 未出现的字段进 missing，字段标签前的控件不误归', () => {
  const g = groupControls([C('text'), L('名称'), C('text')]);
  assert.equal(g.groups['名称'].length, 1); // 前面那个游离控件不算
  assert.ok(g.missing.includes('类型'));
  assert.ok(g.missing.includes('平台'));
  assert.deepEqual(groupControls([]).groups, {});
});

test('detectStep: 有类型/平台才是第二步', () => {
  assert.equal(detectStep(groupControls(step2Tokens()).groups), 'detail');
  // 第一步只有一个名字输入框（外加豆瓣自己的查重结果）
  assert.equal(detectStep(groupControls([L('名称'), C('text')]).groups), 'basic');
  assert.equal(detectStep({}), 'unknown');
});

test('buildFillPlan: 空 payload 不抛异常', () => {
  const plan = buildFillPlan(null);
  assert.deepEqual(plan.texts, []);
  assert.deepEqual(plan.genres, []);
  assert.ok(plan.warnings.length > 0);
});
