# Tests

Automated checks driving headless Google Chrome via Chrome DevTools Protocol (CDP).
Requires only Node 22+ and Google Chrome — zero npm dependencies. Never loaded by the site.

```bash
# 1. serve the site
python3 -m http.server 8799 --bind 127.0.0.1

# 2. run checks
node tests/lesson-test.mjs 1-3 en,zh
node tests/lesson-test.mjs 1-3 zh 1
node tests/practice-test.mjs
node tests/notes-test.mjs        # class-notes worksheet quiz (159 blanks, grading, redo, instant mode, mobile)
node tests/reset-test.mjs
```

Screenshots are saved to `tests/shots/` (git-ignored) for visual inspection.
