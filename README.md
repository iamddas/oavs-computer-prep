# OAVS Computer Prep

Personal practice portal for **OAVS Computer Teacher** and **OAVS PGT Computer Science**.
Static site: HTML, CSS, ES modules. No server, login, paid API or install step for the app itself.

## Read this first

- **The exam pattern is not confirmed against the official notice.** `oav.edu.in` refused automated access (HTTP 403). The configuration in `js/config/exams.js` follows your specification, which matches an [aggregator page](https://www.freejobalert.com/articles/oavs-teacher-recruitment-2026-apply-online-for-815-principals-and-teachers-posts-3069031). The 5/5/13 qualifying minimums are stated there for the Principal post.
- **No previous-year questions are included.** Everything authored here is labelled *Model Question*.
- **Odia questions need a check by a fluent reader.**
- **Current affairs** come from single web sources, many of them exam-preparation sites. Open the source link shown in the answer review if an item looks doubtful.

## Run on your computer

The app must be served over HTTP (opening `index.html` directly will not work).

```powershell
python -m http.server 8123
```

Then open <http://localhost:8123>.

## Publish on GitHub Pages

1. Create an empty repository on GitHub.
2. Put the contents of this folder at the repository root, commit and push to `main`.
3. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. The *Deploy to GitHub Pages* workflow validates, tests and publishes to `https://USERNAME.github.io/REPOSITORY-NAME/`.

A public repository makes the question bank and answers public. Your results stay in your browser.

## Using it

| Button | What you get |
|---|---|
| Today's Mock Test | 20 mixed questions |
| Study Session | about 50 questions; split shifts toward weak subjects |
| Full-Length Mock | 200 questions, 200 minutes, official-style section counts |
| Weekly Assessment | 100 questions |
| Exam-Pattern Mock | same pattern as the full mock, model questions |
| Weak Topic / Revision | topics under 60% accuracy / questions you got wrong (1, 3, 7, 21 day spacing) |

A refresh resumes the running test. The clock keeps running while the page is closed, and an expired test is submitted when you return.

Data lives in this browser only. Use **Data → Export backup** regularly.

## Structure

```
index.html  css/
js/config/       exams.js, syllabus.js      <- edit to change pattern or syllabus
js/core/         selector, scoring, storage, bank loader, validator
js/generators/   numerical, verbal and figure question generators
js/ui/           dashboard, CBT screen, results
data/questions/  JSON question bank
data/manifest.json
tools/           build, validate, test, freshness check; source/ holds authored questions
.github/workflows/
```

## Adding questions

Either edit `tools/source/*.mjs` and run `node tools/build-bank.mjs` (needs Node, Python and a JDK, because output questions are executed to check the key), or add a new JSON file to `data/questions/` and run `node tools/update-manifest.mjs`. You can also import a JSON file from the **Data** page (stays in this browser).

Do not hand-edit the generated files (`computer-science.json`, `programming.json`, `english.json`, `odia.json`, `static-gk.json`): the build overwrites them.

```json
{
  "id": "PY2024-001",
  "exam": ["computer-teacher", "pgt-computer-science"],
  "subject": "Computer Science",
  "topic": "CPU scheduling",
  "subtopic": "Round Robin",
  "question": "Question text",
  "options": ["A", "B", "C", "D"],
  "correctAnswer": 1,
  "explanation": "Why",
  "difficulty": "Medium",
  "questionType": "Conceptual",
  "sourceType": "Previous Year",
  "sourceName": "Exam, paper, question number",
  "sourceUrl": "",
  "year": 2024,
  "verified": true
}
```

- `correctAnswer` is 0-based (0 = first option).
- `topic` must appear in `js/config/syllabus.js`.
- `verified: false` items are never used in tests.
- Current affairs also need `publishedDate` (YYYY-MM-DD) and `sourceUrl`. Items older than 180 days drop out of tests automatically.

## Current affairs

Nothing is scraped or AI-generated automatically. Add dated, sourced items every few weeks. A weekly workflow fails when the newest item is more than 35 days old, and GitHub notifies you. If fewer than 30 recent items exist, a full mock fills the gap with labelled static GK and says so.

## Checks

```powershell
node tools/validate.mjs
```

```powershell
node tools/test.mjs
```
