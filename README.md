# 世界历史入门 · World History Basics

An interactive, bilingual (**English / 简体中文**) **world history** tutorial designed for **absolute beginners** with zero history background.
Learn how ancient civilizations rose, built monuments, wrote laws, and shaped our world through animated SVG panoramas, interactive maps, timelines, hands-on decision games, end-of-lesson quizzes, and generated Extra Practice workouts.

It is a **pure static site** (HTML + CSS + vanilla JavaScript) with **no build step** and **no external dependencies**, so it deploys directly on **GitHub Pages** and also works when opening `index.html` straight from disk (`file://`).

## Curriculum Roadmap

| Chapter | Topic | Lessons | Status |
| --- | --- | --- | --- |
| **Chapter 1** | **Ancient Mesopotamia (古代美索不达米亚)** | 1.1 Rivers & Farming · 1.2 Sumer & Cuneiform · **1.3 Babylon: Law, Wonders & Empires ✅** · 1.4 Assyria & Persia | Prototype live |
| **Chapter 2** | **Ancient Egypt (古埃及文明)** | 2.1 Nile & Two Kingdoms · 2.2 Pharaohs & Pyramids · 2.3 Hieroglyphs · 2.4 New Kingdom | Planned |
| **Chapter 3** | **Ancient Greece & Rome (古希腊与古罗马)** | 3.1 Athens & Sparta · 3.2 Myths & Democracy · 3.3 Alexander · 3.4 Roman Republic to Empire | Planned |
| **Chapter 4** | **Ancient India & China (古印度与中国)** | 4.1 Indus Valley · 4.2 Yellow River & Shang · 4.3 Classical Philosophers · 4.4 Silk Road | Planned |

## Run Locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly (`file://`) also works because scripts use classic `<script>` tags under the global `HT` namespace.

## Deploy on GitHub Pages

1. Push this repository to GitHub (includes `.nojekyll` and relative asset paths only).
2. Open **Settings → Pages → Deploy from a branch → `main` / `/ (root)`**.
3. Hash routing (`#/lesson/1-3/1`, `#/lesson/1-3/quiz`, `#/lesson/1-3/practice`, `#/lesson/1-3/notes`) works cleanly under project subpaths.

## Class-notes quiz

`#/lesson/1-3/notes` reproduces the 6-page class worksheet **word for word** (159 blanks). Every blank becomes a
multiple-choice pick; blanks printed as several short lines keep one line per word, and answers that the notes
list in no particular order (e.g. “thick and tall”) are accepted in any order. Learners can check answers after
each page or right away (first try counts), redo only their mistakes, and continue later (saved in the browser).
The worksheet text lives in `lessons/ch01-mesopotamia/03-babylon/notes.js`.

## Project Structure

```text
index.html                                  app shell (topbar, sound toggle, language switch)
css/main.css                                warm paper-craft design tokens, layout & SVG animations
js/core/util.js                             DOM/SVG factories, mini-markup, localStorage, disposer, confetti
js/core/i18n.js                             language registry, t(key), fallback, live in-place switching
js/core/audio.js                            subtle Web Audio SFX (tap, correct, wrong, done)
js/core/histviz.js                          reusable SVG stage engine (city map, geo map, timeline, reliefs, sky wheel, chain pump)
js/i18n/ui.{en,zh}.js                       shared interface strings & curriculum catalog text
js/ui/widgets.js                            reusable controls (guided tour, flip cards, segmented, mini-choice, tooltips, pins, reset modals)
js/ui/lesson-view.js                        slide player, keyboard nav, progress persistence, term <-> diagram sync
js/ui/quiz.js                               multi-format quiz engine (6 question types) + Extra Practice generator runner
js/ui/notes-quiz.js                         class-notes worksheet quiz (word-for-word fill in the blanks)
js/ui/home.js                               multi-chapter landing page
js/app.js                                   hash router & lazy lesson loader
lessons/catalog.js                          chapters -> lessons curriculum registry
lessons/ch01-mesopotamia/03-babylon/        Lesson 1.3 prototype (lesson.js + i18n.{en,zh}.js + notes.js worksheet)
tests/                                      zero-dependency headless Chrome QA scripts (never loaded by site)
```

## Automated Verification

```bash
# Terminal 1
python3 -m http.server 8799 --bind 127.0.0.1

# Terminal 2 (Node 22+ and Chrome)
node tests/lesson-test.mjs 1-3 en,zh      # Desktop EN + ZH: all 13 slides, interactions, mid-quiz language switch & 12-question quiz
node tests/lesson-test.mjs 1-3 zh 1       # Mobile (390x844) full pass
node tests/practice-test.mjs              # Audits 2,000 generated questions across EN & ZH + plays full sets through UI
node tests/notes-test.mjs                 # Class-notes worksheet: 159-blank audit, grading, redo, instant mode, mobile
node tests/reset-test.mjs                 # Verifies lesson, quiz, chapter, and course progress resets
```
