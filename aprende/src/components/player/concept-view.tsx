import { Lightbulb } from 'lucide-react'
import { CodeBlock } from '@/components/code-block'
import { Illustration } from '@/components/illustration'
import { RichText } from '@/components/rich-text'
import type { ConceptStep } from '@/lib/steps'

export function ConceptView({ step }: { step: ConceptStep }) {
  return (
    <article className="grid gap-5 animate-pop">
      <div>
        <p className="text-sm font-black tracking-wider text-primary uppercase">Concepto</p>
        <h2 className="mt-1 text-2xl leading-tight font-black">{step.title}</h2>
      </div>
      {step.image && <Illustration image={step.image} />}
      <RichText text={step.body} className="text-[17px]" />
      {step.code && <CodeBlock code={step.code.text} lang={step.code.lang} />}
      {step.tip && (
        <p className="flex gap-3 rounded-2xl bg-accent p-4 text-accent-foreground">
          <Lightbulb className="mt-0.5 size-5 shrink-0" />
          <span className="font-semibold">{step.tip}</span>
        </p>
      )}
    </article>
  )
}
