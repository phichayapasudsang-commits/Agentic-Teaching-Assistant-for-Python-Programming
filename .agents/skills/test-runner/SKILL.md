---
name: test-runner
description: Select and run relevant project tests and checks efficiently, escalating to broader validation when needed.
---

1. Detect the project's existing test framework and commands.
2. Start with tests closest to changed behavior.
3. Run lint/type checks where applicable.
4. Escalate to integration or full-suite tests for shared interfaces, risky changes, or unclear impact.
5. Never claim a test passed unless it was actually run.
6. Report commands, results, and untested risks concisely.
