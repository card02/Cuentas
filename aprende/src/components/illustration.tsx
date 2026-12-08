import type { Media } from '@/lib/steps'
import { cn } from '@/lib/utils'

/** Ilustración de una lección: siempre sobre fondo claro para que se lea igual en modo oscuro. */
export function Illustration({ image, className }: { image: Media; className?: string }) {
  return (
    <figure className={cn('overflow-hidden rounded-2xl border-2 border-border bg-white', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} className="block h-auto w-full" loading="lazy" />
      {image.caption && <figcaption className="px-4 py-2 text-sm text-gray-600">{image.caption}</figcaption>}
    </figure>
  )
}
