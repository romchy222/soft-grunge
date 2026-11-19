import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_audit_logs_collection" ADD VALUE 'media';
  ALTER TYPE "public"."enum_audit_logs_collection" ADD VALUE 'store-content';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "audit_logs" ALTER COLUMN "collection" SET DATA TYPE text;
  DROP TYPE "public"."enum_audit_logs_collection";
  CREATE TYPE "public"."enum_audit_logs_collection" AS ENUM('products', 'banners', 'users');
  ALTER TABLE "audit_logs" ALTER COLUMN "collection" SET DATA TYPE "public"."enum_audit_logs_collection" USING "collection"::"public"."enum_audit_logs_collection";`)
}
