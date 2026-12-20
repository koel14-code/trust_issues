# Database Migrations

No SQL migrations have been authored or applied yet.

Once the schema in [../schemas/proposed-schema.md](../schemas/proposed-schema.md) is locked and a Supabase project is linked, add ordered SQL files here using the Supabase CLI convention:

```text
YYYYMMDDHHMMSS_create_initial_schema.sql
YYYYMMDDHHMMSS_enable_rls_policies.sql
```

Never edit a migration that has already been applied to a shared environment — create a new forward migration instead.
