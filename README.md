# Alyssa Merkley — Creating Experiences

A book-themed 3D teaching portfolio. Scroll through the story; **click the books**, the **encyclopedia**, or the **newspaper** to open them.

Copy is pulled **verbatim** from Alyssa’s [Online Teaching Portfolio](https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/home) and the Docs/Slides she embedded there, plus her 2026 résumé.

## Run locally

```bash
py -m http.server 5180
```

Or double-click `start-local.bat`, then open http://localhost:5180.

## Shelf volumes (7)

| # | Book | Source |
| --- | --- | --- |
| I | Introduction | Portfolio page |
| II | Philosophy | About Me / Teaching Philosophy |
| III | Classroom | Classroom Management |
| IV | Lessons | Lesson & Unit Exemplars overview |
| V | Technology | Technology Integration |
| VI | Credentials | Professional Development & Credentials |
| VII | Reflections | ICT 361 reflection |

The Lessons volume embeds her four Google Docs / Slides (Lesson Planning, Centre Rotation, Ocean animal lesson plan, Final Ocean Animal Profile) exactly as the Lesson & Unit Exemplars page does. Each has an Expand button for a full-screen reader.

Local text exports of the embeds live in `assets/exemplars/` (reference only; not shown on the site). Regenerate `content.js` with `py _build_content.py` after refreshing `_exact_pull/`.

Portrait: `assets/alyssa-portrait.jpg`. Résumé: `assets/Alyssa_Merkley_Resume_2026.pdf`.
