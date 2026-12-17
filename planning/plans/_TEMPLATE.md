# Phase plan template

Each phase has three files in `planning/plans/`:

- `Pn-<slug>.html`: the plan, a readable styled HTML document (DEC-42)
- `Pn-questionnaire.md`: the decisions the plan needs
- `Pn-audit.md`: plan-auditor rounds and their resolutions

Copy the three sections below. Keep the plan to about 200 lines and the questionnaire to about 120.

**Binding context:**

- Authority order: `CLAUDE.md`.
- Code decides and Claude explains (DEC-06).
- Replay data leaves the server only through `getVisible()` (DEC-07).
- Numbers and thresholds live in `config/rules.ts`.
- A plan does not describe disk state ("not yet built", "currently missing"); the audit records that.

---

## `Pn-<slug>.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pn: &lt;title&gt;</title>
<style>
:root{--bg:#fff;--fg:#1c1f24;--mu:#5b6370;--line:#dde1e7;--soft:#f5f6f8;--acc:#1f6feb}
@media (prefers-color-scheme:dark){:root{--bg:#14171c;--fg:#e6e8eb;--mu:#9aa3af;--line:#2c323b;--soft:#1c2027;--acc:#6ea8ff}}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 "Segoe UI",system-ui,sans-serif}
main{max-width:980px;margin:0 auto;padding:32px 20px 80px}
h1{font-size:28px;line-height:1.25;margin:0 0 8px}
h2{font-size:21px;margin:40px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--line)}
h3{font-size:17px;margin:28px 0 8px;color:var(--acc)}
.wrap{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:14.5px;margin:8px 0}
th,td{border:1px solid var(--line);padding:7px 10px;text-align:left;vertical-align:top}
th{background:var(--soft)}
code{background:var(--soft);border:1px solid var(--line);border-radius:4px;padding:0 4px;font-size:.9em}
.done{background:var(--soft);border-left:4px solid var(--acc);padding:8px 12px;margin:8px 0}
ul.check{list-style:"☐  "}
</style>
</head>
<body>
<main>

<h1>Pn: &lt;title&gt;</h1>
<div class="wrap"><table>
<tr><th>Objective</th><td>&lt;what this phase makes true, one or two sentences&gt;</td></tr>
<tr><th>Rule for the phase</th><td>&lt;what it must not drift into&gt;</td></tr>
<tr><th>Requirements</th><td>R-ids it serves (docs/requirements.md)</td></tr>
<tr><th>Depends on</th><td>Phases whose deliverables it needs</td></tr>
<tr><th>Status</th><td>prose only; sign-off lives in planning/signoff.md</td></tr>
</table></div>

<h2>1. Inherited decisions and boundaries</h2>
<ul>
<li>DECs this phase must honour (id plus one line each)</li>
<li><b>Always / Ask first / Never</b> for this phase</li>
</ul>

<h2>2. Sessions</h2>
<div class="wrap"><table>
<tr><th>Session</th><th>Work items</th><th>Hours</th><th>Owner present?</th></tr>
</table></div>

<h2>3. Work items</h2>
<h3>Pn-01: &lt;title&gt;</h3>
<ul class="check">
<li>&lt;checkbox step&gt;</li>
</ul>
<div class="done"><b>Done when:</b> &lt;observable, measurable condition naming the file, test or screen it is read from&gt;<br><b>Depends on:</b> Pn-xx | none</div>

<h2>4. Deliverable map</h2>
<div class="wrap"><table>
<tr><th>Deliverable</th><th>Path</th><th>Writer</th><th>Read by</th></tr>
</table></div>

<h2>5. Exit checklist</h2>
<div class="wrap"><table>
<tr><th>#</th><th>Criterion</th><th>Numerator / denominator or pass rule</th><th>Evidence (test file, command, screen)</th></tr>
</table></div>

<h2>6. Risks and residuals</h2>
<div class="wrap"><table>
<tr><th>Id</th><th>Risk or accepted residual</th><th>Mitigation, or "owner-accepted &lt;date&gt;"</th></tr>
</table></div>

</main>
</body>
</html>
```

---

## `Pn-questionnaire.md`

```markdown
# Pn questionnaire

### Q1. <one decision, phrased as a question>
**Blocks:** Pn-xx, exit criterion #n
**Options:** (a) … (b) … (c) …
**Recommendation:** <choice + one-sentence reason>

> **Answer Q1:** _(write here)_
```

---

## `Pn-audit.md`

```markdown
# Pn audit

## Round 1 Audit (YYYY-MM-DD)
<plan-auditor report, verbatim>

### Round 1 Resolution
| Finding | Severity | Resolution (DEC / mechanism) | Where |
Re-audit required: yes | no
```
