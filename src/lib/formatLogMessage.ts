/** 将 JSON 字符串格式化为多行，便于阅读 */
export function formatLogMessage(message: string): string {
  const trimmed = message.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return message;
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2);
  } catch {
    return message;
  }
}

export function isJsonMessage(message: string): boolean {
  const t = message.trim();
  return t.startsWith("{") || t.startsWith("[");
}
