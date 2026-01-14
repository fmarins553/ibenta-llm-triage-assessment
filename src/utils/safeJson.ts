export function parseJsonObject(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Empty JSON payload from provider');
  return JSON.parse(trimmed) as unknown;
}
