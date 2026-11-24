import * as migration_20261119_103417_initial_storefront from './20261119_103417_initial_storefront';
import * as migration_20261119_103950_audit_media_and_store_content from './20261119_103950_audit_media_and_store_content';
import * as migration_20261119_112200_staff_session_activity from './20261119_112200_staff_session_activity';
import * as migration_20261124_150000_vercel_blob_object_key from './20261124_150000_vercel_blob_object_key';

export const migrations = [
  {
    up: migration_20261119_103417_initial_storefront.up,
    down: migration_20261119_103417_initial_storefront.down,
    name: '20261119_103417_initial_storefront',
  },
  {
    up: migration_20261119_103950_audit_media_and_store_content.up,
    down: migration_20261119_103950_audit_media_and_store_content.down,
    name: '20261119_103950_audit_media_and_store_content',
  },
  {
    up: migration_20261119_112200_staff_session_activity.up,
    down: migration_20261119_112200_staff_session_activity.down,
    name: '20261119_112200_staff_session_activity'
  },
  {
    up: migration_20261124_150000_vercel_blob_object_key.up,
    down: migration_20261124_150000_vercel_blob_object_key.down,
    name: '20261124_150000_vercel_blob_object_key',
  },
];
