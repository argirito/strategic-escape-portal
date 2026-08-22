'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { subscribeToPush, unsubscribeFromPush } from '@/app/(protected)/announcements/actions'

type PushPermissionToggleProps = {
  // Passed down from the Profile Server Component (process.env.VAPID_PUBLIC_KEY)
  // rather than a NEXT_PUBLIC_ env var: it's not actually secret (that's
  // the point of a "public" key), but this avoids adding a whole new env
  // var and Vercel configuration step for one small value already
  // available server-side.
  vapidPublicKey: string
}

// Standard Web Push boilerplate: PushManager.subscribe's applicationServerKey
// wants raw bytes, not the base64url string VAPID keys are generated as.
const urlBase64ToUint8Array = (base64String: string): Uint8Array<ArrayBuffer> => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  // new Uint8Array(length), not Uint8Array.from(...): the latter's return
  // type widened to Uint8Array<ArrayBufferLike> under this TS lib version,
  // which PushSubscriptionOptionsInit's BufferSource rejects (it wants a
  // real ArrayBuffer, ArrayBufferLike also covers SharedArrayBuffer).
  // Allocating directly is always backed by a genuine ArrayBuffer.
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

// The toggle click itself is the "explicit user action" the spec requires
// before requesting permission, nothing here runs automatically on mount.
export const PushPermissionToggle = ({
  vapidPublicKey
}: PushPermissionToggleProps) => {
  const [permission, setPermission] = useState<
    NotificationPermission | 'unsupported'
  >('default')
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    // Legitimate synchronous setState in an effect, same exception already
    // established in MessageBubble.tsx: Notification/serviceWorker/
    // PushManager and the current permission value can only be read
    // client-side after mount, there's no way to compute this during
    // render without breaking SSR.
    if (
      !('Notification' in window) ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window)
    ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPermission('unsupported')
      return
    }

    setPermission(Notification.permission)
    navigator.serviceWorker.ready
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => setIsSubscribed(subscription !== null))
  }, [])

  const handleEnable = async () => {
    setIsBusy(true)
    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      if (result !== 'granted') return

      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
      })
      const json = subscription.toJSON()
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        toast.error('Could not enable notifications.')
        return
      }

      const saveResult = await subscribeToPush({
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth
      })
      if (saveResult.status === 'error') {
        toast.error(saveResult.message)
        return
      }

      setIsSubscribed(true)
      toast.success('Notifications enabled.')
    } catch {
      toast.error('Could not enable notifications.')
    } finally {
      setIsBusy(false)
    }
  }

  const handleDisable = async () => {
    setIsBusy(true)
    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) await subscription.unsubscribe()

      const result = await unsubscribeFromPush()
      if (result.status === 'error') {
        toast.error(result.message)
        return
      }

      setIsSubscribed(false)
      toast.success('Notifications disabled.')
    } finally {
      setIsBusy(false)
    }
  }

  if (permission === 'unsupported') return null

  return (
    <Card>
      <CardContent>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-medium">Push notifications</p>
            <p className="text-sm text-muted-foreground">
              {permission === 'denied'
                ? 'Notifications blocked. Enable them in your browser settings.'
                : 'Get notified when the admins post a new announcement.'}
            </p>
          </div>
          <Switch
            checked={isSubscribed}
            disabled={isBusy || permission === 'denied'}
            onCheckedChange={(checked) =>
              checked ? handleEnable() : handleDisable()
            }
          />
        </div>
      </CardContent>
    </Card>
  )
}
