import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type * as React from 'react'
import { cn } from '@/lib/utils'

/** Botón basado en el de shadcn/ui, con estilo "presionable" para las acciones principales. */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-base font-extrabold tracking-wide transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-5 select-none',
  {
    variants: {
      variant: {
        default: 'press bg-primary text-primary-foreground [--press-shadow:var(--primary-shadow)] hover:brightness-105',
        success: 'press bg-success text-success-foreground [--press-shadow:var(--success-shadow)] hover:brightness-105',
        danger: 'press bg-danger text-danger-foreground [--press-shadow:var(--danger-shadow)] hover:brightness-105',
        outline: 'press border-2 border-border bg-card text-foreground hover:bg-muted',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-accent',
        ghost: 'text-foreground hover:bg-muted',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-12 px-5',
        sm: 'h-10 rounded-xl px-4 text-sm',
        lg: 'h-14 px-6 text-lg',
        icon: 'size-11 rounded-xl',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button'
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { buttonVariants }
