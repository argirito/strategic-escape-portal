import webpush from 'web-push'

// Non-null assertions, not a runtime check: these three are guaranteed to
// exist in every real deployment (set in Vercel Production and Preview,
// and in local .env, see feature/web-push-infra), same trust-the-environment
// convention as AUTH_RESEND_KEY/AUTH_RESEND_FROM in auth.ts, not a
// "can't happen" scenario worth defending against at runtime.
webpush.setVapidDetails(
  process.env.VAPID_SUBJECT!,
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

export type PushPayload = {
  title: string
  body: string
}

type PushSubscriptionRecord = {
  endpoint: string
  p256dh: string
  auth: string
}

// Best-effort, deliberately swallowed: the spec is explicit that a failed
// send to one participant (expired subscription, unreachable push service)
// must not interrupt sending to the rest, and must never fail the
// announcement's own creation. Same "best effort, deliberately swallowed"
// reasoning already used for blob deletions elsewhere in this project.
export const sendPushNotification = async (
  subscription: PushSubscriptionRecord,
  payload: PushPayload
): Promise<void> => {
  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth }
      },
      JSON.stringify(payload)
    )
  } catch (error) {
    console.error('Failed to send push notification:', error)
  }
}
