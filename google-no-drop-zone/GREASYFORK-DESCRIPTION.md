On Google search results, dragging a link with a drag-gesture extension such as [Glitter Drag](https://addons.mozilla.org/en-US/firefox/addon/glitterdrag/) does nothing: Google's own drop handling, there for Lens and the AI Mode box, claims the drop. This script hands the drop back to the extension.

## Why drags fail

Google listens for drags on the whole results page, so that you can drop things into Lens or the AI Mode box, and it cancels the drop (`preventDefault()`) wherever you release. Drag-gesture extensions take a canceled drop to mean that the site handled it, and do nothing. Glitter Drag 1.x always behaves this way; 2.x does too unless you set the site to "force" in its compatibility settings.

## How it works

While a drag that started on the results page is in progress, Google's own scripts can no longer cancel `dragover` and `drop`. Extensions run separately from the page, so they can still accept the drop.

The script does not look for Google's drop zone elements. Their class names are obfuscated and change with each redesign, which is why scripts that remove those elements stop working.

## What stays the same

- Clicks, typing and Google's own menus behave as before. Only drags that start on the results page are affected.

One side effect: if you drag a link from the results into the AI Mode box, Google no longer handles that drop itself, and the browser inserts the link's text as plain text.

## Requirements

Tested with Tampermonkey on Firefox. It runs on `www.google.com/search`.

## Feedback

[Open an issue](https://github.com/lzblack/userscripts/issues). Source: [google-no-drop-zone on GitHub](https://github.com/lzblack/userscripts/tree/main/google-no-drop-zone).
