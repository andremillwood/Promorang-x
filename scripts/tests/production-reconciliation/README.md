# Production-reconciliation SQL regression fixtures

Run `npm install --ignore-scripts --no-audit --no-fund` then `npm test` from this directory (pinned PGlite 0.5.17).

The private-preferences test executes the exact reviewed bundle in an isolated synthetic database, with Supabase-like roles, broad default grants, and two synthetic auth IDs. It checks grants, RLS, owner isolation, service-only aims, constraints, repeat execution and FK cleanup. It does not connect to production and does not create real accounts.

The bundle `../../reconciliation/p1_private_preferences.sql` reuses the two historical canonical migrations. The source historical files remain unchanged. Production catalog checks found neither object, while auth.users, user_promo_cards and discovery_card_unlocks already exist. This is preference persistence, not financial or entitlement machinery. Review the exact bundle before applying; after successful connector application record the generated production migration version and reconcile the migration ledger instead of replaying historical files blindly. The exact approved scope is only these two relations and their access constraints.

The matching backend tests `backend/tests/unit/promocardAimPersistence.test.js` verify the service caller does not fabricate success when persistence fails. Targeted TypeScript definitions reflect these two relations; this is not a full generated schema regeneration.
