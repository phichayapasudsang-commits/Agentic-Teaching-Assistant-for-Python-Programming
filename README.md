# Codex Efficiency Kit

Copy `AGENTS.md`, `.agents/skills/`, and optionally `scripts/check.py` to the root of an existing VS Code project. Open that folder in VS Code with the OpenAI Codex extension and sign in. Start a new Codex task to pick up the project instructions.

Use `$bug-fix`, `$feature-dev`, `$code-review`, or `$test-runner` when you want to explicitly invoke a skill. Skill selection can also occur automatically based on the description.

`check.py` is an optional example for Python projects using pytest; it is not appropriate for every language or test framework. Install pytest in your project's environment before using it. Do not copy this script into non-Python projects unless adapted.

These practices can reduce unnecessary context and repeated work, but no specific token savings are guaranteed. Follow your repository's existing policies and validation requirements.
