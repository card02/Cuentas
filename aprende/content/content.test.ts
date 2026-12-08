import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { validateStep } from '../src/lib/steps'
import { TOPIC_ICONS } from '../src/lib/topic-icons'
import { areas, topics } from './index'

describe('contenido', () => {
  it('tiene slugs únicos y áreas válidas', () => {
    const slugs = topics.map((t) => t.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const t of topics) {
      expect(areas.map((a) => a.slug)).toContain(t.area)
      expect(Object.keys(TOPIC_ICONS)).toContain(t.icon)
      expect(t.color).toMatch(/^#[0-9a-f]{6}$/i)
      const lessonSlugs = t.lessons.map((l) => l.slug)
      expect(new Set(lessonSlugs).size, `lecciones repetidas en ${t.slug}`).toBe(lessonSlugs.length)
      expect(t.lessons.length).toBeGreaterThan(0)
    }
  })

  for (const t of topics) {
    for (const l of t.lessons) {
      it(`${t.slug}/${l.slug} está bien armada`, () => {
        expect(l.steps.length).toBeGreaterThanOrEqual(4)
        expect(l.steps.some((s) => s.kind === 'concept'), 'sin conceptos').toBe(true)
        expect(l.steps.filter((s) => s.kind !== 'concept').length, 'pocos ejercicios').toBeGreaterThanOrEqual(3)
        l.steps.forEach((s, i) => {
          expect(validateStep(s), `paso ${i + 1}`).toEqual([])
          const image = 'image' in s ? s.image : undefined
          if (image) {
            expect(existsSync(path.join('public', image.src)), `falta la imagen ${image.src}`).toBe(true)
            expect(image.alt.length).toBeGreaterThan(10)
          }
        })
      })
    }
  }
})
