import webpush from 'web-push'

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
    // Called here, not at module scope: confirmed directly that a
    // top-level call broke the production build (GitHub Actions' build
    // step had no VAPID env vars configured, unlike Vercel), because
    // Next.js's page-data collection evaluates this module even though
    // sendPushNotification itself is never invoked at build time. Calling
    // it per-invocation instead means importing this module never fails,
    // only an actual misconfigured send does, and only this one send
    // (caught below), not the whole build. Non-null assertions, not a
    // runtime check: these are guaranteed to exist wherever this function
    // is actually called from (Vercel Production/Preview, local .env, and
    // now GitHub Actions), same trust-the-environment convention as
    // AUTH_RESEND_KEY/AUTH_RESEND_FROM in auth.ts.
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT!,
      process.env.VAPID_PUBLIC_KEY!,
      process.env.VAPID_PRIVATE_KEY!
    )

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
