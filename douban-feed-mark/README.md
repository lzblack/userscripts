# 豆瓣广播：这个我标过

在豆瓣广播流（首页 + 成员 statuses 页）、豆列页、榜单页（`/subject_collection/*`，如年度榜单）和游戏频道列表页（首页、热门、高分、发现）中，自动显示你对书影音游戏条目的标记状态和评分。

## 截图

### 印章模式（默认）

| 已看过 + 星级 | 已想看 + ✓ |
|:---:|:---:|
| ![stamp-collect](screenshots/stamp-collect.png) | ![stamp-wish](screenshots/stamp-wish.png) |

### 标签模式

| 已读过 + 星级 | 已想看 |
|:---:|:---:|
| ![tag-collect](screenshots/tag-collect.png) | ![tag-wish](screenshots/tag-wish.png) |

通过 Tampermonkey 菜单「切换显示模式（印章 / 标签）」一键切换。

## 安装

[GreasyFork 安装页面](https://greasyfork.org/zh-CN/scripts/572857)

## 支持的条目类型

| 类型 | 标记状态 |
|------|----------|
| 书籍 | 已想读 / 已在读 / 已读过 |
| 影视 | 已想看 / 已在看 / 已看过 |
| 音乐 | 已想听 / 已在听 / 已听过 |
| 游戏 | 已想玩 / 已在玩 / 已玩过 |

## 特性

- 两种显示模式：印章（仿豆瓣 app 盖章效果）和标签（简洁 inline）
- 覆盖广播流、豆列页和游戏频道列表页，印章样式一致。游戏列表页只认卡片标题链接（`a.game-home-title`、发现页 `.game-title a`），印章盖在同卡片的封面（`a.game-home-cover` / `a.game-poster`，豆瓣 CSS 里本来就是 `display:block; position:relative`）右下角。榜单页的条目由页面脚本异步渲染，只认 `li.collection-item h3 a`（侧栏「相关榜单」不算），印章盖在整行条目 `li.collection-item` 的右下角（右侧是留白；盖在封面上时，半透明印章在花封面上看不清）；舞台剧、播客等不在支持类型里的条目跳过
- 自动扫描页面条目链接，去重后批量查询；下拉加载的新广播也会自动标记
- 缓存：已标记 7 天，未标记 1 天；请求失败（限流、验证页、未登录）不缓存，下次重新请求
- 并发控制：最多 3 个请求，不触发限流
- 需登录豆瓣
