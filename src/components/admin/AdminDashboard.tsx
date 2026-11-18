import { Gutter } from '@payloadcms/ui'
import { RenderServerComponent } from '@payloadcms/ui/elements/RenderServerComponent'
import type { AdminViewServerProps } from 'payload'

export default function AdminDashboard({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  const { payload, user } = req

  return (
    <Gutter>
      {RenderServerComponent({
        Component: payload.config.admin.components.beforeDashboard,
        importMap: payload.importMap,
        serverProps: { payload, user, searchParams },
      })}
    </Gutter>
  )
}
