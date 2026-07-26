"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Toaster } from "@/components/ui/sonner"

// shadcn's "form" registry item has no implementation for the radix-nova
// style (an empty stub, no files), so this composes Input + Label + Button
// with react-hook-form directly instead of a shadcn Form wrapper.
const contactSchema = z.object({
  name: z.string().min(1, "Name is required."),
  email: z.string().email("Enter a valid email address."),
})

type ContactFormValues = z.infer<typeof contactSchema>

const badgeExamples: {
  label: string
  variant: "default" | "secondary" | "destructive" | "outline"
}[] = [
  { label: "Pending", variant: "secondary" },
  { label: "Confirmed", variant: "default" },
  { label: "Cancelled", variant: "destructive" },
]

const StyleGuidePage = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
  })

  const onSubmit = (values: ContactFormValues) => {
    toast.success(`Saved ${values.name}.`)
    reset()
  }

  return (
    <main className="mx-auto max-w-3xl space-y-16 p-8">
      <Toaster />

      <div>
        <h1 className="font-heading text-4xl">Style Guide</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Internal reference for every installed shadcn/ui component with the
          brand theme applied. Not linked from any navigation. Placeholder
          content throughout, not final UI copy.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Button</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Input</h2>
        <div className="grid max-w-sm gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="input-default">Default</Label>
            <Input id="input-default" placeholder="Type something" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="input-focused">
              Focused (click in to see the focus ring)
            </Label>
            <Input id="input-focused" placeholder="Click into me" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="input-error">Error</Label>
            <Input
              id="input-error"
              aria-invalid="true"
              defaultValue="not-an-email"
            />
            <p className="text-destructive text-sm">Enter a valid value.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="input-disabled">Disabled</Label>
            <Input id="input-disabled" disabled placeholder="Disabled" />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Form</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="grid max-w-sm gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="form-name">Name</Label>
            <Input id="form-name" {...register("name")} />
            {errors.name && (
              <p className="text-destructive text-sm">
                {errors.name.message}
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="form-email">Email</Label>
            <Input id="form-email" {...register("email")} />
            {errors.email && (
              <p className="text-destructive text-sm">
                {errors.email.message}
              </p>
            )}
          </div>
          <Button type="submit">Submit</Button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Card</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Without image</CardTitle>
              <CardDescription>Placeholder description text.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">Placeholder body content.</p>
            </CardContent>
            <CardFooter>
              <Button size="sm">Action</Button>
            </CardFooter>
          </Card>
          <Card>
            <div className="bg-muted aspect-video w-full rounded-t-xl" />
            <CardHeader>
              <CardTitle>With image</CardTitle>
              <CardDescription>Placeholder description text.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">Placeholder body content.</p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Dialog</h2>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">Open dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Placeholder title</DialogTitle>
              <DialogDescription>
                Placeholder description text.
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm">Placeholder dialog body content.</p>
            <DialogFooter>
              <Button>Confirm</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Select</h2>
        <div className="flex flex-wrap gap-4">
          <Select>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="No selection" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lab-1">Lab 1</SelectItem>
              <SelectItem value="lab-2">Lab 2</SelectItem>
              <SelectItem value="lab-3">Lab 3</SelectItem>
            </SelectContent>
          </Select>
          <Select defaultValue="lab-2">
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lab-1">Lab 1</SelectItem>
              <SelectItem value="lab-2">Lab 2</SelectItem>
              <SelectItem value="lab-3">Lab 3</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Checkbox</h2>
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <Checkbox id="checkbox-unchecked" />
            <Label htmlFor="checkbox-unchecked">Unchecked</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="checkbox-checked" defaultChecked />
            <Label htmlFor="checkbox-checked">Checked</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="checkbox-disabled" disabled />
            <Label htmlFor="checkbox-disabled">Disabled</Label>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Badge</h2>
        <div className="flex flex-wrap gap-2">
          {badgeExamples.map((badge) => (
            <Badge key={badge.label} variant={badge.variant}>
              {badge.label}
            </Badge>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Sonner (toast)</h2>
        <div className="flex gap-3">
          <Button onClick={() => toast.success("Saved successfully.")}>
            Trigger success
          </Button>
          <Button
            variant="destructive"
            onClick={() => toast.error("Something went wrong.")}
          >
            Trigger error
          </Button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl">Skeleton</h2>
        <div className="flex max-w-sm items-center gap-4">
          <Skeleton className="size-12 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </section>
    </main>
  )
}

export default StyleGuidePage
