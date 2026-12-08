'use client'

import { Dumbbell, House, Library, UserRound } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const ITEMS = [
  { href: '/aprende', label: 'Aprender', icon: House },
  { href: '/practicar', label: 'Practicar', icon: Dumbbell },
  { href: '/glosario', label: 'Glosario', icon: Library },
  { href: '/perfil', label: 'Perfil', icon: UserRound },
] as const

function useActive() {
  const pathname = usePathname()
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`)
}

/** Navegación inferior para el celular. */
export function BottomNav() {
  const isActive = useActive()
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t-2 bg-card/95 backdrop-blur md:hidden" aria-label="Principal">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-xs font-extrabold transition-colors',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <span className={cn('grid h-8 w-14 place-items-center rounded-full transition-colors', active && 'bg-accent')}>
                  <Icon className="size-6" strokeWidth={active ? 2.6 : 2.2} />
                </span>
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** Menú lateral para pantallas grandes. */
export function SideNav() {
  const isActive = useActive()
  return (
    <ul className="grid gap-1.5">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href)
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-12 items-center gap-3 rounded-2xl border-2 px-4 font-extrabold tracking-wide uppercase transition-colors',
                active ? 'border-primary/40 bg-accent text-primary' : 'border-transparent text-muted-foreground hover:bg-muted',
              )}
            >
              <Icon className="size-6" />
              {label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

