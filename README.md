# Alyssa Merkley — Selected Works

A book-themed 3D portfolio set in a library with mountains out the window. No build step: Three.js, GSAP and Lenis load from jsDelivr.

## Run locally

Double-click `start-local.bat`, or:

```bash
py -m http.server 5180
```

Then open http://localhost:5180. (ES modules need a server, so opening `index.html` directly won't work.)

## The story, as you scroll

1. **Prologue**: the camera drifts into the reading room, the book on the desk opens and Alyssa's name is projected above it.
2. **The Author**: the book closes and flips over to its back cover, the "About the Author" page with her photo.
3. **The Shelf**: it turns back to its mountain cover and flies onto the shelf.
4. **Chapters I–IV**: each project volume slides off the shelf, flies over, opens and flips to its chapter.
5. **Epilogue**: the camera pulls back to the whole library at sunset, with contact details.

## Editing content

Everything lives in `content.js`: name, bio, email, socials and the four chapters. The covers, pages, spines and on-screen cards are all generated from it. The author photo is `assets/alyssa.jpg`.

The four projects are placeholders. To swap one, edit its entry in `CHAPTERS`. `art` picks the illustration on its plate page (`brand`, `editorial`, `app` or `photo`), and `cloth` and `accent` set the book's colours.

## Files

- `library.js`: the 3D scene (room, window, mountains, shelves, lights) and the scroll choreography for the camera and books.
- `book.js`: the book model, with a hinged cover, spine and curling pages.
- `textures.js`: canvas painters for every printed surface.
- `main.js`: loader, intro timeline, smooth scroll, story progress and UI.
- `styles.css`: overlay UI.

If WebGL isn't available, the page falls back to a plain "paper edition" with the same content.
