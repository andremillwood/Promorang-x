# FlashCreate Design Intelligence

CHIEF or Codex entry point: read .agents/skills/fdi-director/SKILL.md and profile.json. Use the local skill folders as instructions. No hosted service required.

Use Python 3.10+ in a virtual environment. Install with python -m pip install playwright and python -m playwright install chromium. Start the project using its normal dev command. Use the actual local port and a trusted test route.

    python fdi/audit.py http://localhost:5173/ /tmp/fdi-before

Read report.json and inspect all PNGs. Exit 1 signals errors. Warnings require review. Counts are errors then warnings. The output directory must be new. Keep captures private. Check for redirects, loading placeholders and wrong data. The name and size heuristics are triage only.

For each affected route, fix the highest priority reproducible issue in source, rerun with a fresh directory and compare each width. Revert regressions in your own patch. Stop after three rounds or no improvement. Report remaining issues. Never auto-publish. Review motion separately with normal preferences. Record conversion evidence only from authorized analytics. Screenshots cannot demonstrate conversion uplift.
