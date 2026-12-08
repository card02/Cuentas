import { MediaLibrary } from '@/components/admin/media-library'
import { listMedia } from '@/server/services/admin'

export const metadata = { title: 'Imágenes' }

export default async function AdminImagesPage() {
  const items = await listMedia()
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-3xl font-black">Imágenes</h1>
        <p className="mt-1 text-muted-foreground">
          PNG, JPG, WebP o SVG de hasta 1 MB. Después elígelas en cualquier paso de una lección.
        </p>
      </div>
      <MediaLibrary items={items.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))} />
    </div>
  )
}
