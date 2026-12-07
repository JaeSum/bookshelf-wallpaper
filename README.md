# Bookshelf Wallpaper

Turn the books you've read into a realistic bookshelf you can use as a wallpaper, as a still image for your phone or desktop, or as a **live wallpaper** where books lift off the shelf and your notes drift onto the wall.

**[Open the app →](https://jaesum.github.io/bookshelf-wallpaper/)**

![Live wallpaper: a book lifts, its note appears as a thought, and a wand casts a spell](docs/live-wallpaper.gif)

<p>
  <img src="docs/wallpaper-day.jpg" alt="Desktop wallpaper on a cream wall with sticky notes and a vase of tulips" width="66%">
  <img src="docs/wallpaper-phone.jpg" alt="Phone wallpaper on a blush wall in the rain" width="31%">
</p>

![Night mode: a table lamp lights the room while snow falls and settles on the shelves](docs/wallpaper-night-snow.jpg)

## Features

![The app: your shelf, with Add book and Make wallpaper](docs/app.jpg)

- **Add books in seconds.** Search [Open Library](https://openlibrary.org) by title or author. The author, page count and cover are filled in for you, and every book of the Bible (including the deuterocanon) is built in and works offline.
- **Looks like a real shelf.** Spines use each book's cover art, thickness follows the page count, and books sit on oak shelves with wood grain, contact shadows and a plaster wall.
- **Still wallpapers** for phone, desktop, Full HD, 4K and tablet, saved as PNG.
- **Live wallpaper.** Every few seconds a random book lifts off the shelf and its note appears as a thought bubble.
- **Make it yours:**
  - 16 wall colours (10 light, 6 dark)
  - day or night with a glowing table lamp
  - snow (which settles on the shelves) or rain
  - sticky notes with text or your own photos
  - a vase of flowers or wizard wands that cast spells in the live wallpaper
  - a window with a Victorian street lamp that lights up at night, and a steam train that passes by now and then
- **Share without accounts.** A share link opens a read-only copy of your shelf. The whole shelf is compressed into the link itself, so there's no server and no sign-up.
- **Private by default.** Your books stay in your browser (localStorage). Back up and restore them as a JSON file.

## Use it as your wallpaper

| Device              | How                                                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Phone**           | _Make wallpaper → Still image → Phone_, save, then set it from your photos.                                                             |
| **Desktop (still)** | _Make wallpaper → Still image → Desktop / 4K_, then set it as your background.                                                          |
| **Windows (live)**  | _Make wallpaper → Live → Copy link_, then add the link as a web wallpaper in [Lively Wallpaper](https://www.rocksdanister.com/lively/). |
| **Mac (live)**      | Same link, added as a website in [Plash](https://sindresorhus.com/plash).                                                               |

The live link contains a snapshot of your shelf, so copy a fresh one after adding books.

## How it works

Everything is drawn on a `<canvas>` with no images to download except book covers.

1. **Layout.** `buildScene()` splits the books across two shelves, balancing their total width, and picks a scale so everything fits the screen. All sizes are designed in "scene units" and multiplied by `scale`.
2. **Pre-rendering.** The wall, shelves, each book (with its snow cap and lamp lighting), the lamp and the notes are baked once into off-screen canvases.
3. **Frames.** `drawScene()` composites those layers, then adds anything that moves: weather particles, a lifted book, wand spells and the thought bubble. A frame only blits images and draws particles, so the live wallpaper stays light.
4. **Procedural textures.** The oak grain and plaster are generated in code from tileable value noise, and the snow, rain and spells are particle systems seeded with a deterministic RNG so they loop smoothly.

### Project structure

```
index.html            page markup
css/styles.css        styles (light UI, phone bottom-sheet dialogs)
js/
  main.js             entry point: page, shared shelf, or live wallpaper
  state.js            shared app state
  core.js             helpers: colours, hashing, seeded RNG, easing, wall palettes
  store.js            saving/loading, sorting, page-count backfill
  editor.js           add / edit / view dialogs and Open Library search
  bible.js            built-in list of Bible books
  scene.js            shelf layout and frame drawing
  spines.js           a single book spine (cover art or typeset design)
  textures.js         paper, oak and plaster textures
  lighting.js         night mode and the table lamp
  weather.js          snow, rain, splashes and settled snow
  notes.js            sticky notes
  vase.js             flowers and wizard wands
  window.js           the window, street lamp and passing train
  magic.js            wand spells (live wallpaper)
  thought.js          the thought bubble
  live.js             the live wallpaper animation loop
  shelf-view.js       the interactive shelf on the page
  share.js            share and live links (compressed into the URL)
  backup.js           JSON backup / restore
  wallpaper-ui.js     the "Make wallpaper" dialog
tests/                Playwright end-to-end and unit tests
```

## Development

No build step: the app is plain HTML, CSS and JavaScript modules.

```bash
npm install        # dev tools only (linting and tests)
npm start          # serves the app at http://localhost:4173
npm test           # Playwright tests on desktop and phone viewports
npm run lint       # ESLint + Prettier
```

Tests run fully offline: Open Library is blocked during tests so they never depend on the network. CI runs lint and tests on every push.

## Credits

- Book data and covers from [Open Library](https://openlibrary.org) (Internet Archive).
- Fonts from [Google Fonts](https://fonts.google.com).

## License

[MIT](LICENSE) © 2026 Jae Sum
