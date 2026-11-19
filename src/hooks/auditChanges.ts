import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
  PayloadRequest,
} from 'payload'

type AuditedCollection = 'products' | 'banners' | 'users' | 'media' | 'store-content'

async function recordAudit(
  req: PayloadRequest,
  collection: AuditedCollection,
  action: 'create' | 'update' | 'delete',
  documentId: number | string,
) {
  const actor = req.user
  if (actor?.role !== 'admin' && actor?.role !== 'content_manager') return

  // A deleted user cannot be a relationship target, including on self-deletion.
  const deletedActor =
    collection === 'users' && action === 'delete' && String(actor.id) === String(documentId)

  await req.payload.create({
    collection: 'audit-logs',
    data: {
      actor: deletedActor ? null : actor.id,
      actorIdentifier: String(actor.id),
      action,
      collection,
      documentId: String(documentId),
      timestamp: new Date().toISOString(),
    },
    overrideAccess: true,
    req,
  })
}

export function auditChanges(collection: AuditedCollection) {
  const afterChange: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
    await recordAudit(req, collection, operation, doc.id)
    return doc
  }

  const afterDelete: CollectionAfterDeleteHook = async ({ doc, id, req }) => {
    await recordAudit(req, collection, 'delete', id)
    return doc
  }

  return { afterChange: [afterChange], afterDelete: [afterDelete] }
}

export const auditStoreContent: GlobalAfterChangeHook = async ({ doc, req }) => {
  await recordAudit(req, 'store-content', 'update', 'store-content')
  return doc
}
