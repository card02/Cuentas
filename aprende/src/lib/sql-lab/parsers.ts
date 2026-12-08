/**
 * Parsers de PGlite para el laboratorio: todos los valores llegan como texto, así fechas,
 * numéricos y conteos se muestran tal como los escribe Postgres (2026-01-03, 1500.00, 32).
 */
const asText = (v: string) => v
const TEXT_TYPES = [20, 21, 23, 26, 700, 701, 790, 1082, 1083, 1114, 1184, 1186, 1700, 114, 3802]

export const LAB_PARSERS: Record<number, (v: string) => string> = {
  ...Object.fromEntries(TEXT_TYPES.map((t) => [t, asText])),
  16: (v: string) => (v === 't' ? 'true' : 'false'),
}
