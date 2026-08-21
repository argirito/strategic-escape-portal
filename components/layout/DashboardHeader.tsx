import { auth, signOut } from '@/auth'
import { AvatarButton } from '@/components/avatar/AvatarButton'
import { Button } from '@/components/ui/button'

type DashboardHeaderProps = {
  title: string
}

// Shared between admin/page.tsx and participant/page.tsx: both rendered an
// almost identical header block (title, avatar, "Signed in as X (role)",
// sign out), differing only in the title text, the role itself already
// comes from the session, no need to pass it in separately.
export const DashboardHeader = async ({ title }: DashboardHeaderProps) => {
  const session = await auth()

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <AvatarButton avatarUrl={session?.user?.image ?? null} />
        <div>
          <h1 className="font-heading text-3xl text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">
            Signed in as {session?.user?.email} ({session?.user?.role})
          </p>
        </div>
      </div>
      <form
        action={async () => {
          'use server'
          await signOut({ redirectTo: '/login' })
        }}
      >
        <Button type="submit" variant="outline">
          Sign out
        </Button>
      </form>
    </div>
  )
}
