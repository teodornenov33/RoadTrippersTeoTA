/**
 * Escapes characters that have special meaning in a regular expression.
 * This lets a dynamic place name be matched as literal text.
 */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, (character) => `\\${character}`);
}
