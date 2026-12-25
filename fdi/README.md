# FlashCreate Design Intelligence

CHIEF or Codex entry point: read .agents/skills/fdi-director/SKILL.md and profile.json. Use the local skill folders as instructions. No hosted service required.

Use Python 3.10+ in a virtual environment. Install with python -m pip install playwright and python -m playwright install chromium. Start the project using its normal dev command. Use the actual local port and a trusted test route.

    python fdi/audit.py http://localhost:5173/ /tmp/fdi-before

Read report.json and inspect all PNGs. Exit 1 signals errors. Warnings require review. Counts are errors then warnings. The output directory must be new. Keep captures private. Check for redirects, loading placeholders and wrong data. The name and size heuristics are triage only.

For each affected route, fix the highest priority reproducible issue in source, rerun with a fresh directory and compare each width. Revert regressions in your own patch. Stop after three rounds or no improvement. Report remaining issues. Never auto-publish. Review motion separately with normal preferences. Record conversion evidence only from authorized analytics. Screenshots cannot demonstrate conversion uplift.

## Participation review for CHIEF and FlashCreate Studio

Use participation.json as the campaign brief for motion. The four loops link user journeys and review tasks. They do not grant permissions or transfer data to other systems. Run node fdi/check-motion.mjs from the repository root to list each registered surface, duration and purpose. This checks role declarations per component. Check combined screens manually for excess motion and old effects outside the registry.

For an English preview use /for-merchants?pilot=rituals or /for-merchants?pilot=munchies. These are illustrations with sample photography. The CTA opens a business brief. Test at the six profile widths, select 25, 125 and 75 in succession, then press Enter on the CTA. Expect J$30,000, J$150,000 and J$90,000. Repeat with reduced motion. Verify failed clipboard access shows a selectable URL, cancelled shares remain quiet, rejected RSVPs stay unreserved and pending payments show no checkmark.

The optional VITE_MOTION_SPLIT=true build flag assigns static or motion locally at 50/50 for the registered web effects. Reduced motion is excluded. Leave it off until a study is ready. Existing growth events carry properties.motionMode. Other experiments retain their own keys. Use growth_events grouped by experiment_variant and distinct anonymous_id to compare page_view to cta_clicked actions start_merchant_brief and claim_requested. Treat link_copied and share_handoff as handoffs only. Compare verified claims, redemptions, activated merchants and repeat activity separately using attributable server records. Do not count scanner staff as customers. Log missing attribution before interpreting differences. Decide whether to retain, simplify or remove each interaction, then rerun the review.
