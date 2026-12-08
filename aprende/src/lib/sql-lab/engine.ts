'use client'

import { useSyncExternalStore } from 'react'
import type { QueryError, QueryResult, WorkerRequest, WorkerResponse } from './protocol'

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'error'
export type RunOutcome = { ok: true; result: QueryResult } | { ok: false; error: QueryError }

/** Una consulta que tarda más que esto se cancela reiniciando el motor. */
export const QUERY_TIMEOUT_MS = 6000

type Pending = { resolve: (r: RunOutcome) => void; timer: ReturnType<typeof setTimeout> }

/**
 * Motor SQL del laboratorio. Hay uno solo por pestaña: se carga la primera vez que
 * se abre un reto y se reutiliza al pasar de un reto a otro.
 */
class SqlEngine {
  private worker: Worker | null = null
  private ready: Promise<void> | null = null
  private pending = new Map<number, Pending>()
  private nextId = 1
  private listeners = new Set<() => void>()
  status: EngineStatus = 'idle'
  loadMs = 0
  error: string | null = null

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private set(status: EngineStatus, error: string | null = null) {
    this.status = status
    this.error = error
    this.listeners.forEach((fn) => fn())
  }

  /** Carga PGlite y la base de la tienda (solo la primera vez). */
  start(): Promise<void> {
    if (this.ready) return this.ready
    this.set('loading')
    this.ready = new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module', name: 'laboratorio-sql' })
      this.worker = worker
      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const msg = e.data
        if (msg.type === 'ready') {
          this.loadMs = msg.ms
          this.set('ready')
          resolve()
        } else if (msg.type === 'init-error') {
          this.fail(msg.message)
          reject(new Error(msg.message))
        } else if (msg.type === 'result') {
          const p = this.pending.get(msg.id)
          if (!p) return
          clearTimeout(p.timer)
          this.pending.delete(msg.id)
          p.resolve(msg.ok ? { ok: true, result: msg.result } : { ok: false, error: msg.error })
        }
      }
      worker.onerror = (e) => {
        const message = e.message || 'El motor SQL se detuvo inesperadamente'
        this.fail(message)
        reject(new Error(message))
      }
      worker.postMessage({ type: 'init' } satisfies WorkerRequest)
    })
    // Evita avisos de promesa sin manejar; quien llama a start() recibe el error.
    this.ready.catch(() => {})
    return this.ready
  }

  private fail(message: string) {
    this.terminate()
    this.set('error', message)
  }

  private terminate() {
    this.worker?.terminate()
    this.worker = null
    this.ready = null
    for (const [, p] of this.pending) {
      clearTimeout(p.timer)
      p.resolve({ ok: false, error: { message: 'El motor SQL se reinició' } })
    }
    this.pending.clear()
  }

  /** Vuelve a crear la base desde cero. */
  async reset() {
    this.terminate()
    this.set('idle')
    await this.start()
  }

  async run(sql: string, timeoutMs = QUERY_TIMEOUT_MS): Promise<RunOutcome> {
    await this.start()
    const worker = this.worker
    if (!worker) return { ok: false, error: { message: 'El motor SQL no está disponible' } }
    const id = this.nextId++
    return new Promise<RunOutcome>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        resolve({ ok: false, error: { message: `La consulta tardó más de ${timeoutMs / 1000} segundos y se canceló.` } })
        // La única forma de detener una consulta en curso es reiniciar el worker.
        this.terminate()
        this.set('idle')
        void this.start()
      }, timeoutMs)
      this.pending.set(id, { resolve, timer })
      worker.postMessage({ type: 'run', id, sql } satisfies WorkerRequest)
    })
  }
}

let engine: SqlEngine | null = null

export function getSqlEngine() {
  engine ??= new SqlEngine()
  return engine
}

/** Estado del motor para la interfaz (cargando, listo, error). */
export function useEngineStatus() {
  const e = getSqlEngine()
  return useSyncExternalStore(
    e.subscribe,
    () => e.status,
    () => 'idle' as EngineStatus,
  )
}
