// ==UserScript==
// @name         Google Search: No Drop Zones
// @name:zh-CN   Google 搜索：拖链接不被 Lens / AI 拦截
// @namespace    https://github.com/lzblack
// @homepageURL  https://github.com/lzblack/userscripts
// @version      0.1.0
// @author       lzblack
// @description  Keep Google's Lens and AI Mode drop zones from swallowing links you drag on the results page, so drag-gesture extensions like Glitter Drag work again
// @description:zh-CN 在 Google 搜索结果页拖链接时，不让 Lens 和 AI 模式的拖放区截走，Glitter Drag 等拖拽手势扩展恢复正常
// @match        https://www.google.com/search*
// @icon         https://www.google.com/favicon.ico
// @grant        unsafeWindow
// @license      MIT
// @run-at       document-start
// @supportURL   https://github.com/lzblack/userscripts/issues
// @updateURL    https://raw.githubusercontent.com/lzblack/userscripts/main/google-no-drop-zone/google-no-drop-zone.user.js
// @downloadURL  https://raw.githubusercontent.com/lzblack/userscripts/main/google-no-drop-zone/google-no-drop-zone.user.js
// ==/UserScript==

// Google listens for drags on the whole results page so you can drop things
// into Lens or the AI Mode box, and it calls preventDefault() on the drop
// wherever you release. Drag-gesture extensions read that as "the page
// handled this drop" and give up: Glitter Drag 1.x checks defaultPrevented on
// drop, and 2.x does too unless the site is set to "force".
//
// Removing the drop zone elements breaks whenever Google renames its
// obfuscated classes. Instead, while a drag that started on this page is in
// progress, the page's own preventDefault() is a no-op for dragover and drop.
// Extensions run in their own world with the native prototype, so their
// preventDefault() is unaffected. Files dragged in from outside (e.g. an image
// for Lens) never fire dragstart here, so the guard stays off for them.

(function () {
  'use strict';

  const GUARDED_TYPES = new Set(['dragover', 'drop']);

  // ── Pure logic ──────────────────────────────────────────────────────────────

  // Wraps the page's preventDefault: during an in-page drag, calls on dragover
  // and drop do nothing; every other call goes to the original.
  function guardPreventDefault(original, isInPageDrag) {
    return function preventDefault() {
      if (GUARDED_TYPES.has(this.type) && isInPageDrag()) return undefined;
      return original.call(this);
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { guardPreventDefault };
    return;
  }

  // ── Runtime ─────────────────────────────────────────────────────────────────

  let inPageDrag = false;

  // Capture on window runs before any page handler.
  window.addEventListener('dragstart', () => { inPageDrag = true; }, true);
  // A page that cancels dragstart cancels the drag, and no dragend follows.
  window.addEventListener('dragstart', (e) => { if (e.defaultPrevented) inPageDrag = false; }, false);
  window.addEventListener('dragend', () => { inPageDrag = false; }, true);
  // dragend goes to the drag source; if Google re-rendered it mid-drag (e.g. a
  // citation in a streaming AI answer), dragend never arrives. Clear the flag
  // after the drop's own handlers have run, and on the next pointerdown
  // (pointer events do not fire during a drag).
  window.addEventListener('drop', () => { setTimeout(() => { inPageDrag = false; }, 0); }, true);
  window.addEventListener('pointerdown', () => { inPageDrag = false; }, true);

  // Patch the prototype the page's scripts see. In Firefox, Tampermonkey runs
  // this in a sandbox: unsafeWindow is the page's window, and exportFunction
  // makes our function callable from page code.
  const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const proto = page.Event.prototype;
  const guarded = guardPreventDefault(proto.preventDefault, () => inPageDrag);
  proto.preventDefault = typeof exportFunction === 'function'
    ? exportFunction(guarded, page)
    : guarded;
})();
