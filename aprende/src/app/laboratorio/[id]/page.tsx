import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LAB_CHALLENGES, getChallenge } from '@content/lab/challenges'
import { TIENDA_TABLES } from '@content/lab/tienda'
import { LabWorkbench } from '@/components/lab/workbench'
import { requireUser } from '@/server/auth/current'
import { getLabProgress } from '@/server/services/lab'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  return { title: id === 'libre' ? 'Consulta libre' : (getChallenge(id)?.title ?? 'Laboratorio SQL') }
}

export default async function LabChallengePage({ params }: Props) {
  const { id } = await params
  const user = await requireUser()
  if (id === 'libre') {
    return <LabWorkbench challenge={null} next={null} solvedBefore={false} tables={TIENDA_TABLES} />
  }
  const challenge = getChallenge(id)
  if (!challenge) notFound()
  const { solved } = await getLabProgress(user.id)
  const index = LAB_CHALLENGES.indexOf(challenge)
  // El siguiente reto sin resolver (o el siguiente en la lista).
  const next =
    LAB_CHALLENGES.slice(index + 1).find((c) => !solved[c.id]) ?? LAB_CHALLENGES.find((c, i) => i !== index && !solved[c.id]) ?? null
  return (
    <LabWorkbench
      key={challenge.id}
      challenge={challenge}
      number={index + 1}
      next={next ? { id: next.id, title: next.title } : null}
      solvedBefore={!!solved[challenge.id]}
      tables={TIENDA_TABLES}
    />
  )
}
