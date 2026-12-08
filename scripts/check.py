"""Run a targeted pytest selection. Requires pytest in the active environment.

Usage: python scripts/check.py tests/test_example.py
       python scripts/check.py   # runs all tests
"""
import subprocess
import sys


def main() -> int:
    targets = sys.argv[1:] or ["tests"]
    if any(arg.startswith("-") for arg in targets):
        print("Pass test paths only; configure pytest flags in your project.", file=sys.stderr)
        return 2
    return subprocess.call([sys.executable, "-m", "pytest", "-q", *targets])


if __name__ == "__main__":
    raise SystemExit(main())
