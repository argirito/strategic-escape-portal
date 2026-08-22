'use client'

import { useEffect } from 'react'

// Registers the Service Worker silently on mount, no permission prompt:
// registration itself never asks the user anything, only a later
// Notification.requestPermission()/pushManager.subscribe() call would (that
// belongs to Feature 12 itself, an explicit user action per its own spec,
// not automatic). Renders nothing, this is a side-effect-only component.
export const ServiceWorkerRegistration = () => {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Service Worker registration failed:', error)
    })
  }, [])

  return null
}
