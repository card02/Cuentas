/** Resaltado de sintaxis SQL para el editor del laboratorio (devuelve HTML escapado). */

const KEYWORDS = new Set(
  `SELECT FROM WHERE AND OR NOT IN IS NULL AS ON JOIN LEFT RIGHT INNER FULL OUTER CROSS GROUP BY ORDER HAVING LIMIT OFFSET
  DISTINCT ASC DESC BETWEEN LIKE ILIKE WITH CASE WHEN THEN ELSE END UNION ALL EXISTS OVER PARTITION INSERT INTO VALUES
  UPDATE SET DELETE CREATE TABLE DROP TRUE FALSE NULLS FIRST LAST FILTER INTERVAL USING`.split(/\s+/),
)
const FUNCTIONS = new Set(
  `COUNT SUM AVG MIN MAX ROUND EXTRACT DATE_TRUNC DATE_PART COALESCE NULLIF UPPER LOWER LENGTH CONCAT SUBSTRING TRIM
  RANK DENSE_RANK ROW_NUMBER LAG LEAD NOW CAST TO_CHAR ABS STRING_AGG FLOOR CEIL`.split(/\s+/),
)

const TOKEN = /(--[^\n]*)|('(?:[^']|'')*'?)|("(?:[^"]|"")*"?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|([\s\S])/g

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function highlightSql(sql: string): string {
  let out = ''
  for (const m of sql.matchAll(TOKEN)) {
    const [text, comment, str, quoted, num, word] = m
    const e = escape(text)
    if (comment) out += `<span class="sql-comment">${e}</span>`
    else if (str) out += `<span class="sql-string">${e}</span>`
    else if (quoted) out += e
    else if (num) out += `<span class="sql-number">${e}</span>`
    else if (word) {
      const up = word.toUpperCase()
      if (KEYWORDS.has(up)) out += `<span class="sql-keyword">${e}</span>`
      else if (FUNCTIONS.has(up)) out += `<span class="sql-function">${e}</span>`
      else out += e
    } else out += e
  }
  return out
}
