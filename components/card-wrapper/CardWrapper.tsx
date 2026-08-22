import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

type CardWrapperProps = {
  title: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
  // Separate from className (which only reaches the outer Card): needed so
  // a caller can make CardContent itself a flex-growing element (e.g.
  // Community's fullHeight mode), not just resize the Card shell around it.
  contentClassName?: string
}

const CardWrapper = ({
  title,
  description,
  children,
  footer,
  className,
  contentClassName
}: CardWrapperProps) => {
  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle className="font-heading">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className={cn(contentClassName)}>{children}</CardContent>
      {footer && <CardFooter>{footer}</CardFooter>}
    </Card>
  )
}

export { CardWrapper }
