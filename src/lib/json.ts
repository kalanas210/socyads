/**
 * Helpers for reading JSON columns that hold arrays.
 *
 * MySQL (via Prisma) has no scalar-list type, so former `String[]` / `Float[]`
 * columns are stored as `Json`. Prisma accepts a JS array as Json input, so
 * writes are unchanged; on read the value is typed `Prisma.JsonValue`, and these
 * helpers coerce it back to a typed array (returning `[]` for null/non-array).
 */

export function strArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
}

export function numArray(value: unknown): number[] {
  return Array.isArray(value) ? value.filter((x): x is number => typeof x === 'number') : [];
}
