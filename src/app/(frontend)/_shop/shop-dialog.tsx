'use client'

import { useRef, type ComponentPropsWithRef, type PointerEvent } from 'react'

function isBackdrop(event: PointerEvent<HTMLDialogElement>) {
  const dialog = event.currentTarget
  const { left, right, top, bottom } = dialog.getBoundingClientRect()
  return (
    event.target === dialog &&
    (event.clientX < left ||
      event.clientX >= right ||
      event.clientY < top ||
      event.clientY >= bottom)
  )
}

export function ShopDialog({
  explicitClose = false,
  ...props
}: ComponentPropsWithRef<'dialog'> & { explicitClose?: boolean }) {
  const startedOnBackdrop = useRef(false)

  return (
    <dialog
      {...props}
      onCancel={explicitClose ? (event) => event.preventDefault() : undefined}
      onPointerDown={(event) => {
        startedOnBackdrop.current = event.button === 0 && isBackdrop(event)
      }}
      onPointerUp={(event) => {
        if (!explicitClose && startedOnBackdrop.current && isBackdrop(event)) {
          event.currentTarget.close()
        }
        startedOnBackdrop.current = false
      }}
      onPointerCancel={() => {
        startedOnBackdrop.current = false
      }}
    />
  )
}
