# Note Maker

A fast, private, single-file markdown notes app that runs in your browser and keeps your notes as plain `.md` files in a folder you choose.

No server, no account, no build step, no dependencies, no network requests. Open `index.html`, pick a folder, write.

Built as a replacement for Notable: it reads and writes the same kind of folder (markdown files with optional front matter, `#tags`, and `@attachment/` images).

## Features

- **Plain files.** Every note is a `.md` file in your folder. Edit them with any other tool too; Note Maker picks up outside changes when you return to the tab.
- **Live editor with syntax highlighting** for headings, lists, quotes, code, links, `#tags`, front matter and more.
- **Three view modes:** Edit, Split (editor and preview side by side) and View (full-width preview).
- **Vim key bindings** (on by default, toggle with the **Vim** button). See [Vim support](#vim-support).
- **Search and tags.** Instant full-text search across names and content. Tags come from `#hashtags` and from front matter `tags: [a, b]`.
- **Rich preview:** headings, lists, task lists (click a checkbox to tick it in the file), tables, fenced code, quotes, links, images and `[[wiki links]]`.
- **Images.** Paste an image into the editor and it is saved to `attachments/` and linked as `![](@attachment/name.png)`.
- **Safe by default.** Autosave while you type; deleting moves a note to `.trash/` instead of erasing it.
- **Light and dark themes** that follow your system, with a manual toggle.
- **Word count and reading time** in the toolbar.

## Getting started

1. Download or clone this repository.
2. Open `index.html` in a Chromium-based browser (Chrome, Edge, Brave, Arc, ...).
3. Click **Open notes folder** and choose the folder that holds (or will hold) your notes. Grant read/write access when asked.

The app remembers your folder. After a browser restart it asks you to re-allow access with one click.

You can also serve it locally if you prefer a URL:

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

### Install as an app (PWA)

Note Maker is a Progressive Web App, so you can install it and use it in its own window, with its own icon, even offline.

1. Open the hosted copy: **https://pankaj2806.github.io/note-maker/**
2. Click the **Install** icon at the right end of Chrome's address bar (or menu, then *Cast, save and share*, then *Install page as app*).
3. Launch it from your dock, Launchpad or Start menu. Choose your notes folder on first run.

Your notes never go to the server. GitHub Pages only serves the app's files; everything else stays on your machine. Updates arrive automatically: after you push a change, the installed app picks it up the next time it is launched (it may take one extra relaunch).

To host your own copy, fork the repo and turn on GitHub Pages (*Settings, Pages, Deploy from a branch, `main`, `/ (root)`*). The service worker only runs over `https://` or `http://localhost`, not when you open `index.html` straight from disk. Both ways of running work, the disk version just does not install.

### Chrome extension

The same app is also packaged as a Chrome extension: click its toolbar icon to open Note Maker in a tab. Build the package with `./scripts/build-extension.sh` (output in `dist/`). Publishing steps are in [store/PUBLISHING.md](store/PUBLISHING.md) and the store text is in [store/LISTING.md](store/LISTING.md).

### Your first note

Click **+ New** (or press `Alt+N`) and paste this sample to see most features at once. Save it as e.g. `Welcome.md` by renaming the file in the toolbar.

`````markdown
---
title: Welcome to Note Maker
tags: [welcome, how-to]
---

# Welcome to Note Maker

Notes are plain markdown files. This block at the top is *front matter*:
`title` sets the name shown in the sidebar and `tags` become tag chips.
You can also tag inline anywhere in the text, like #ideas or #work/project-x.

## Things to try

- [x] Create a note
- [ ] Click this checkbox in the preview (it ticks the box in the file)
- [ ] Search for a word with `Cmd/Ctrl+K`
- [ ] Switch between Edit, Split and View with `Cmd/Ctrl+E`

## Formatting

**Bold**, *italic*, ~~strikethrough~~, `inline code`, and [links](https://example.com).

> Quotes look like this.

```js
// fenced code blocks keep their formatting
console.log("hello");
```

| Shortcut | Action |
| --- | --- |
| Alt+N | New note |
| Cmd/Ctrl+S | Save now |

## Linking and images

Link to another note by its title: [[Another note]]. Click it to open it,
or to create it if it does not exist yet.

Paste an image straight into the editor and it is stored in `attachments/`:

![](@attachment/example.png)
`````

How the pieces map to the UI:

| In the file | What you get |
| --- | --- |
| `title:` in the front matter | The note's name in the list (falls back to the first `# heading`, then the file name) |
| `tags: [a, b]` or `#tag` in the text | Tag chips in the sidebar; click one to filter |
| `- [ ]` / `- [x]` | Clickable checkboxes in the preview |
| `[[Note title]]` | A link to another note (red if it does not exist yet) |
| `@attachment/name.png` | An image loaded from the `attachments/` folder |

### Browser support

Note Maker uses the [File System Access API](https://developer.mozilla.org/docs/Web/API/File_System_Access_API) to read and write your folder directly. That is available in Chromium-based browsers (Chrome, Edge, Brave, Arc, Opera). Firefox and Safari do not support it, so the app will not work there.

### Moving from Notable

Point Note Maker at your existing Notable data folder (or a copy of it first, to be safe). It scans `notes/` recursively, reads Notable front matter (`title`, `tags`), and resolves `@attachment/...` images from `attachments/`. New notes are created in `notes/` when that folder exists, otherwise in the folder root.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+N` | New note |
| `⌘/Ctrl+S` | Save now |
| `⌘/Ctrl+K` | Focus search (`Esc` clears it) |
| `⌘/Ctrl+E` | Cycle Edit / Split / View |
| `⌘/Ctrl+B`, `⌘/Ctrl+I` | Bold / italic (outside Vim normal mode) |
| `Tab` | Indent (insert mode) |
| `Enter` in a list | Continue the list; on an empty item, end it |

Rename a note by editing its file name in the toolbar and pressing Enter.

## Vim support

Notes open in normal mode; press `i` to start typing. A badge at the bottom of the editor shows the current mode and pending keys.

- **Modes:** normal, insert, visual (`v`), visual-line (`V`)
- **Motions:** `h j k l`, `w b e` / `W B E`, `0 ^ $`, `gg G`, `{ }`, `%`, `f t F T` with `; ,`, `Ctrl-d/u/f/b`, counts (`3j`, `5G`)
- **Operators:** `d c y > <`, doubled for lines (`dd cc yy >>`), combined with any motion
- **Text objects:** `iw aw`, `i" a"`, `i( a(`, `i[ a[`, `i{ a{`, `ip ap`
- **Editing:** `x X s S D C Y p P J r ~ o O i I a A u Ctrl-r` and `.` to repeat
- **Search:** `/` `?` `n N * #` (regex, smart-case)
- **Ex commands:** `:w`, `:q` (switches to View mode), `:42` (go to line), `:s/a/b/g`, `:%s/a/b/g`

Not implemented: macros, marks, named registers, block-visual mode, `gu`/`gU`.

In normal mode Vim owns `Ctrl-r`, `Ctrl-d` and `Ctrl-f`, so the browser's reload and find shortcuts do not fire while the editor is focused. Use the **Vim** button to switch the bindings off.

## Privacy

Everything happens locally in your browser. The app makes no network requests, has no analytics, and stores only a handle to your chosen folder (in IndexedDB) plus a few UI preferences (in `localStorage`).

## Project layout

```
index.html        page skeleton: markup plus <link>/<script> tags
manifest.webmanifest   PWA metadata: name, colours, icons
extension/        Chrome extension wrapper (manifest.json, background.js)
scripts/          build-extension.sh builds the Web Store zip into dist/
store/            Web Store listing text and publishing guide
sw.js             service worker: offline cache (bump CACHE_VERSION when files change)
icons/            app icon (SVG source plus PNGs: 16, 48, 128, 192, 512)
css/
  base.css        theme variables, reset, buttons
  sidebar.css     folder header, search, tags, note list
  toolbar.css     file name, word count, status, view-mode buttons
  layout.css      main column and the Edit / Split / View panes
  editor.css      textarea, syntax colours, Vim status bar
  welcome.css     empty state
  markdown.css    rendered preview
js/               classic scripts that share globals; load order matters
  state.js        $ helper, app state, IndexedDB storage for the folder handle
  notes.js        title/tag helpers, folder scanning, (re)loading notes
  folder.js       choosing and re-opening the notes folder
  sidebar.js      note list and tag chips
  editor.js       showing the editor, selecting a note, view modes
  highlight.js    markdown syntax highlighting behind the textarea
  editing.js      autosave, list continuation, image paste
  files.js        create, rename, delete (to .trash)
  markdown.js     markdown to HTML renderer
  preview.js      preview pane, images, wiki links, task checkboxes
  vim.js          Vim key bindings
  app.js          theme, global shortcuts, re-sync on focus, startup
  pwa.js          registers the service worker
```

There is intentionally nothing to install or build, and no module bundler. The scripts are plain `<script>` tags (not ES modules) so the app still works when opened straight from disk via `file://`. To hack on it, edit the files and reload.

## License

[MIT](LICENSE). See also the [privacy policy](PRIVACY.md).
