---
name: bug-fix
description: Diagnose and fix a specific bug or failing test with a minimal patch and targeted validation.
---

1. Reproduce the issue or identify reliable evidence of failure.
2. Locate likely files with targeted searches; avoid reading the whole repository.
3. Identify the root cause before changing code.
4. Apply the smallest safe fix and add a regression test when practical.
5. Run relevant tests and report the cause, changes, and results.
6. Expand investigation when the focused approach cannot establish correctness.
