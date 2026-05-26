import type { LogDirection, LogEntry, LogLevel } from "../types";

let seq = 0;

export function formatTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function createLogEntry(
  message: string,
  direction: LogDirection,
  level: LogLevel = "info",
  source?: string,
  raw?: string
): LogEntry {
  seq += 1;
  return {
    id: `${Date.now()}-${seq}`,
    timestamp: formatTimestamp(),
    direction,
    level,
    message,
    source,
    raw,
  };
}

/** 从协议 JSON 提取可读文案 */
export function readableFromPayload(raw: string): { message: string; raw: string } {
  try {
    const data = JSON.parse(raw) as {
      op?: string;
      id?: string;
      ok?: boolean;
      device?: string;
      payload?: Record<string, unknown>;
      data?: { message?: string; [k: string]: unknown };
    };
    if (typeof data.data?.message === "string") {
      return { message: data.data.message, raw };
    }
    if (data.op === "session.connect" && data.payload) {
      const p = data.payload as { client?: string; labId?: string };
      return {
        message: `发起连接请求：${p.client ?? "AILab"} → ${p.labId ?? "JXU"}`,
        raw,
      };
    }
    if (data.op) {
      const payloadStr = data.payload
        ? ` ${JSON.stringify(data.payload)}`
        : "";
      return { message: `[${data.op}]${payloadStr}`, raw };
    }
  } catch {
    /* plain */
  }
  return { message: raw, raw };
}

function parseDirection(value: unknown): LogDirection | undefined {
  if (value === "request" || value === "response") return value;
  if (value === "req") return "request";
  if (value === "res" || value === "reply") return "response";
  return undefined;
}

/** 解析 WebSocket 报文；defaultDirection 由服务端视角指定（收请求 / 发回复） */
export function parseWireLog(
  raw: string,
  defaultDirection: LogDirection = "request"
): Pick<LogEntry, "direction" | "level" | "message" | "source" | "raw"> {
  try {
    const data = JSON.parse(raw) as {
      direction?: LogDirection | "req" | "res" | "reply";
      type?: LogDirection | "req" | "res" | "reply";
      level?: LogLevel;
      message?: string;
      source?: string;
      text?: string;
    };
    const direction =
      parseDirection(data.direction) ??
      parseDirection(data.type) ??
      defaultDirection;
    if (typeof data.text === "string") {
      return {
        direction,
        level: data.level ?? "info",
        message: data.text,
        source: data.source,
        raw,
      };
    }
    if (typeof data.message === "string" && !data.message.trim().startsWith("{")) {
      return {
        direction,
        level: data.level ?? "info",
        message: data.message,
        source: data.source,
        raw,
      };
    }
    const { message } = readableFromPayload(raw);
    return {
      direction,
      level: data.level ?? "info",
      message,
      source: data.source,
      raw,
    };
  } catch {
    /* plain text */
  }
  return { direction: defaultDirection, level: "info", message: raw };
}
