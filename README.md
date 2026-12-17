# userscripts

Browser userscripts for Tampermonkey / Violentmonkey.

## Scripts

| Script | Description | Install | Greasy Fork |
|--------|-------------|---------|-------------|
| [豆瓣条目 NeoDB 评分增强](douban-neodb-ratings/) | 在豆瓣条目页（书籍、电影、音乐、游戏）上添加 NeoDB.social 的评分展示（含条目链接） | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/douban-neodb-ratings/douban-neodb-ratings.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/559133-%E8%B1%86%E7%93%A3%E6%9D%A1%E7%9B%AE-neodb-%E8%AF%84%E5%88%86%E5%A2%9E%E5%BC%BA) |
| [豆瓣书名号转搜索链接](douban-title-mark-search/) | 将豆瓣网站上的书名号《》中的内容转换为可点击的搜索链接，就像豆瓣 App 一样！点击书名号内的文字即可快速搜索，无需手动复制粘贴。 | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/douban-title-mark-search/douban-title-mark-search.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/558844-%E8%B1%86%E7%93%A3%E4%B9%A6%E5%90%8D%E5%8F%B7%E8%BD%AC%E6%90%9C%E7%B4%A2%E9%93%BE%E6%8E%A5) |
| [豆瓣读书版本标记提示](douban-book-version-marker/) | 在豆瓣读书条目页提示你标记过同一作品的其他版本 | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/douban-book-version-marker/douban-book-version-marker.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/572604-%E8%B1%86%E7%93%A3%E8%AF%BB%E4%B9%A6%E7%89%88%E6%9C%AC%E6%A0%87%E8%AE%B0%E6%8F%90%E7%A4%BA) |
| [豆瓣评分汇](douban-rating-hub/) | 豆瓣全品类（电影、剧集、图书、音乐、游戏、播客）评分聚合 — IMDB、烂番茄、Letterboxd、Goodreads 等 16 个平台 | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/douban-rating-hub/douban-rating-hub.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/572796) |
| [豆瓣广播：这个我标过](douban-feed-mark/) | 在豆瓣广播流和豆列页中，显示你对书影音游戏条目的标记状态（想读/在读/已读等）和评分 | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/douban-feed-mark/douban-feed-mark.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/572857) |
| [豆瓣一键添书](douban-add-book/) | 在 Amazon / O'Reilly 图书页查豆瓣是否收录；未收录则一键跳转「添加书籍」流程、自动回填全字段并注入封面，人工只审核和提交 | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/douban-add-book/douban-add-book.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/582130) |
| [豆瓣一键添游戏](douban-add-game/) | 在 Steam 商店页查豆瓣是否已收录；未收录则一键跳转「创建游戏条目」、自动回填全字段并注入封面，人工只核对和提交 | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/douban-add-game/douban-add-game.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/591798) |
| [豆仓：豆瓣标记备份](douban-archive/) | 导出你在豆瓣的全部书影音游戏舞台剧标记（含私密），下载为原始 JSON 与可导入 NeoDB 的 CSV；只在本机处理 | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/douban-archive/douban-archive.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/602023) |
| [豆瓣移动版转桌面版](douban-mobile-to-desktop/) | 把 Google 搜索结果里的豆瓣移动版链接直接改成桌面版；误入服务器不会自动跳转的移动版页面时补一次跳转 | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/douban-mobile-to-desktop/douban-mobile-to-desktop.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/605544) |
| [双击选中文短语 / CJK Phrase Select（Firefox）](cjk-dblclick-select/) | 恢复 Firefox 双击 CJK 文本（中/日/韩）的旧行为：选中连续整段 CJK 字符直到下一个非 CJK 边界为止，修复 ICU4X 引入的"双击只选单字"回归 | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/cjk-dblclick-select/cjk-dblclick-select.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/578908) |
| [Local Time Annotator](local-time-annotator/) | Append your local time after unambiguous absolute times on any page (`14:42 UTC` → ` (10:42 AM EDT)`), non-destructively; handles `<time>`, in-text offsets, and timestamps split across inline nodes (e.g. status pages) | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/local-time-annotator/local-time-annotator.user.js) | [Greasy Fork](https://greasyfork.org/) |
| [Google Search: No Drop Zones](google-no-drop-zone/) | Keep Google's Lens and AI Mode drop zones from swallowing links you drag on the results page, so drag-gesture extensions like Glitter Drag work again | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/google-no-drop-zone/google-no-drop-zone.user.js) | — |
| [X.com Draggable Tweets](x-draggable-tweets/) | Make entire tweet cards draggable as real links (works with Glitter Drag); quote cards drag as the quoted tweet, tweet text stays selectable | [Install](https://raw.githubusercontent.com/lzblack/userscripts/main/x-draggable-tweets/x-draggable-tweets.user.js) | [Greasy Fork](https://greasyfork.org/zh-CN/scripts/570633) |

## License

MIT
