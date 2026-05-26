export interface AILabConnection {
  /** 内置 AILab WebSocket 地址（不在界面展示） */
  url: string;
}

export const DEFAULT_AILAB_CONNECTION: AILabConnection = {
  url: "ws://127.0.0.1:8080/ws",
};

export type ConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

export type LogLevel = "info" | "warn" | "error" | "debug" | "system";

/** request = AILab 发起；response = JXU 回复 */
export type LogDirection = "request" | "response";

export interface LogEntry {
  id: string;
  timestamp: string;
  direction: LogDirection;
  level: LogLevel;
  /** 具体可读日志正文 */
  message: string;
  source?: string;
  /** 原始报文（可选） */
  raw?: string;
}
