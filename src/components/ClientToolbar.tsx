import { useEffect, useState, type SVGProps } from "react";
import type { ConnectionStatus } from "../types";

const STATUS_LABEL: Record<ConnectionStatus, string> = {
  idle: "未连接",
  connecting: "连接中",
  connected: "已连接",
  disconnected: "未连接",
  error: "连接失败",
};

interface ClientToolbarProps {
  status: ConnectionStatus;
  lastError: string | null;
  startedAt: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function ClientToolbar({
  status,
  lastError,
  startedAt,
  onConnect,
  onDisconnect,
}: ClientToolbarProps) {
  const busy = status === "connecting";
  const connected = status === "connected";
  const failed = status === "error";
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!connected || !startedAt) return;
    setNow(Date.now());
    const timerId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timerId);
  }, [connected, startedAt]);

  return (
    <div className="client-toolbar">
      <div className="client-toolbar-property">
        <span className="client-property-name">连接上海AILab</span>
        {connected && startedAt && (
          <>
            <span className="client-property-connected">
              <span className="client-property-time-label">开启时间</span>
              <time className="client-property-time" dateTime={startedAt}>
                {formatConnectionTime(startedAt)}
              </time>
            </span>
            <span className="client-property-connected">
              <span className="client-property-time-label">已连接时长</span>
              <span className="client-property-duration">
                {formatConnectedDuration(startedAt, now)}
              </span>
            </span>
          </>
        )}
      </div>

      <div className="client-toolbar-status">
        <span className={`status-pill status-pill--${status}`}>
          <span className={`status-dot status-dot--${status}`} aria-hidden="true" />
          {STATUS_LABEL[status]}
        </span>
        {status === "error" && lastError && (
          <span className="client-toolbar-tips">
            <span className="client-toolbar-tips-btn" aria-hidden="true" title="失败原因">
              <IconTips aria-hidden="true" />
            </span>
            <div className="client-toolbar-tips-panel" role="tooltip">
              <span className="client-toolbar-tips-label">失败原因</span>
              <p className="client-toolbar-tips-text">{lastError}</p>
            </div>
          </span>
        )}
      </div>

      <div className="client-toolbar-actions">
        {!connected && !busy ? (
          <button type="button" className="btn btn--primary" onClick={onConnect}>
            {failed ? "重新连接" : "连接"}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onDisconnect}
            disabled={busy}
          >
            {busy ? "连接中…" : "断开"}
          </button>
        )}
      </div>
    </div>
  );
}

function formatConnectionTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatConnectedDuration(startIso: string, nowMs: number): string {
  const startMs = new Date(startIso).getTime();
  if (Number.isNaN(startMs)) return "--:--:--";
  const totalSeconds = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function IconTips(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 16 16" fill="none" {...props}>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M8 7.1V11M8 5.2v.01"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
