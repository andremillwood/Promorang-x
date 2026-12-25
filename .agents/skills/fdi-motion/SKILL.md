---
name: fdi-motion
description: Review interaction animation in this repository.
---

State what each transition communicates. Use short transform or opacity transitions for feedback. Remove blocking entrances and test reduced motion with final content visible. Check interruption by rapidly toggling twice.

Respect fdi/profile.json and local project guidance. Record the observed problem, smallest proposed change and verification result. Label untested assumptions.

For Promorang, read fdi/participation.json before creating campaign interactions. Follow a journey from discovery through return. Keep participation records server-owned. Use the role durations in milliseconds and one ease-out iteration. Run node fdi/check-motion.mjs and review the printed inventory. Verify the combined screen in a browser, including nested components, with a maximum of two primary motion moments. Report unverified states and never infer purchases from claims or shares.
