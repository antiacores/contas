import { normalizeText } from '../../lib/text'

// "Viaje, #regalo, viaje" → ["viaje", "regalo"]
export function parseTags(text: string): string[] {
  const tags = new Map<string, string>()
  for (const part of text.split(',')) {
    const tag = part
      .trim()
      .replace(/^#+\s*/, '')
      .replace(/\s+/g, ' ')
      .toLowerCase()
    // "mamá" y "mama" son la misma etiqueta; se queda la primera.
    if (tag && !tags.has(normalizeText(tag))) tags.set(normalizeText(tag), tag)
  }
  return Array.from(tags.values())
}

export function toggleTag(text: string, tag: string): string {
  const tags = parseTags(text)
  return (tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag]).join(', ')
}

// Las que más usas primero, para tocarlas en vez de escribirlas.
export function frequentTags(movements: { tags: string[] }[], limit = 8): string[] {
  const uses = new Map<string, number>()
  for (const tag of movements.flatMap((movement) => movement.tags)) uses.set(tag, (uses.get(tag) ?? 0) + 1)
  return Array.from(uses.keys())
    .sort((a, b) => uses.get(b)! - uses.get(a)!)
    .slice(0, limit)
}
