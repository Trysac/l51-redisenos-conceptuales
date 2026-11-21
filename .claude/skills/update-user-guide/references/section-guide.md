# User guide sections (doc 00 §5.8)

`docs/user-guide/README.md` keeps these headings, in this order, exactly:

| # | Heading | Must contain |
|---|---|---|
| 1 | `## 1. Audience and roles` | who uses it; a table role / responsibilities / permissions |
| 2 | `## 2. Concepts and vocabulary` | the domain terms a new user needs, one line each |
| 3 | `## 3. Getting started` | access, demo credentials (placeholders), what to look at first |
| 4 | `## 4. Main workflows` | one subsection per workflow: goal, numbered steps, expected result, screenshot |
| 5 | `## 5. Interpreting AI output` | confidence, citations, explanations; when not to trust an answer |
| 6 | `## 6. Actions that need human approval` | which actions wait, how to approve or reject, what is logged |
| 7 | `## 7. When something fails` | error messages and their meaning, degraded mode (soft cap), escalation |
| 8 | `## 8. Privacy and data` | what is recorded, retention, how to request deletion |
| 9 | `## 9. Known limits` | honest limits: languages, volumes, unsupported cases |
| 10 | `## 10. FAQ` | questions real users ask, short answers |
| 11 | `## 11. Glossary` | table term / definition, alphabetical |
| 12 | `## 12. For administrators` | configuration, users and permissions, updating knowledge/rules, backup and restore |

Workflow subsection pattern:

```markdown
### 4.2 Approve a proposed refund

Goal: review a refund the agent proposed and approve or reject it.

1. Open **Approvals** in the left menu. The queue shows proposals oldest first.
2. Select a proposal. The right pane shows the evidence the agent used and its confidence.
3. Choose **Approve** or **Reject** and add a reason. The decision is logged with your user id.

![TODO screenshot: approvals queue with one proposal selected](img/approvals-1.png)
```

Glossary table:

```markdown
| Term | Definition |
|---|---|
| Soft cap | Spend level (90 % of the monthly budget) where the system switches to a cheaper model. |
```

Style: second person, present tense, UI labels in bold, one action per step, the result after
each step. Error messages are quoted exactly as the code emits them.
