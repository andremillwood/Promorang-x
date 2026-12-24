# Production-reconciliation SQL regression fixtures

Run `npm install --ignore-scripts --no-audit --no-fund` then `npm test` from this directory (pinned PGlite 0.5.17).

The private-preferences test executes the exact reviewed bundle in an isolated synthetic database, with Supabase-like roles, broad default grants, and two synthetic auth IDs. It checks grants, RLS, owner isolation, service-only aims, constraints, repeat execution and FK cleanup. It does not connect to production and does not create real accounts.

The bundle `../../../supabase/migrations/20261224151141_restore_private_participant_preferences.sql` reuses the two historical canonical migrations. The source historical files remain unchanged. Production catalog checks found neither object, while auth.users, user_promo_cards and discovery_card_unlocks already exist. This is preference persistence, not financial or entitlement machinery. The exact bundle was applied to production as migration 20261224151141_restore_private_participant_preferences by the coordinating release owner. Production verification confirmed both newly created tables empty, RLS enabled, anonymous denial, participant-own authenticated CRUD and aim service-only access. The source now preserves the connector migration version. Do not replay the historical migration files blindly: reconcile the historical migration ledger separately. The exact approved scope is only these two relations and their access constraints.

The matching backend tests `backend/tests/unit/promocardAimPersistence.test.js` verify the service caller does not fabricate success when persistence fails. Targeted TypeScript definitions reflect these two relations; this is not a full generated schema regeneration.
