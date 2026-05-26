import { useEffect, useMemo, useRef, useState, type SVGProps } from "react";
import { formatLogMessage } from "../lib/formatLogMessage";
import type { LogDirection, LogEntry, LogLevel } from "../types";

const LEVEL_LABEL: Record<LogLevel, string> = {
  info: "INFO",
  warn: "WARN",
  error: "ERR",
  debug: "DBG",
  system: "SYS",
};

const DIRECTION_LABEL: Record<LogDirection, string> = {
  request: "请求",
  response: "回复",
};

type LogFilterSource = "all" | "AILab" | "JXU";

const FILTER_SOURCE_OPTIONS: { value: LogFilterSource; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "AILab", label: "AILab" },
  { value: "JXU", label: "JXU" },
];

function resolveLogSource(entry: LogEntry): string {
  if (entry.source) return entry.source;
  return entry.direction === "request" ? "AILab" : "JXU";
}

interface LogModuleProps {
  logs: LogEntry[];
  statusConnected: boolean;
  receivingLogs: boolean;
  onReceivingChange: (enabled: boolean) => void;
  onClear: () => void;
}

/** 运行日志模块：固定模块头 + 可滚动日志区 */
export function LogModule({
  logs,
  statusConnected,
  receivingLogs,
  onReceivingChange,
  onClear,
}: LogModuleProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterSource, setFilterSource] = useState<LogFilterSource>("all");
  const [filterText, setFilterText] = useState("");

  const counts = useMemo(() => {
    let request = 0;
    let response = 0;
    for (const e of logs) {
      if (e.direction === "request") request += 1;
      else response += 1;
    }
    return { request, response, total: logs.length };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const keyword = filterText.trim().toLowerCase();
    return logs.filter((entry) => {
      if (filterSource !== "all" && resolveLogSource(entry) !== filterSource) return false;
      if (!keyword) return true;
      const haystack = [
        entry.message,
        entry.source ?? "",
        entry.raw ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(keyword);
    });
  }, [filterText, filterSource, logs]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !stickToBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [filteredLogs]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    stickToBottomRef.current = nearBottom;
  };

  return (
    <section className="log-module" aria-label="日志">
      <header className="log-module__header">
        <div className="log-module__title-row">
          <h2 className="log-module__title">日志</h2>
          <span className="log-module__stats">
            请求 {counts.request} · 回复 {counts.response}
          </span>
          {statusConnected && receivingLogs && (
            <span className="log-module__badge log-module__badge--live">
              <span className="log-module__badge-dot" aria-hidden="true" />
              接收中
            </span>
          )}
          {statusConnected && !receivingLogs && (
            <span className="log-module__badge log-module__badge--paused">
              已暂停
            </span>
          )}
        </div>

        <div className="log-module__actions">
          <label className="log-module__switch" title="接收日志">
            <input
              type="checkbox"
              checked={receivingLogs}
              onChange={(e) => onReceivingChange(e.target.checked)}
              aria-label="接收日志"
            />
            <span className="log-module__switch-track" aria-hidden="true">
              <span className="log-module__switch-thumb" />
            </span>
            <span className="log-module__switch-state">
              {receivingLogs ? "接收日志" : "关闭日志"}
            </span>
          </label>
          <button
            type="button"
            className={`log-module__icon-btn${filterOpen ? " log-module__icon-btn--active" : ""}`}
            aria-pressed={filterOpen}
            aria-label="筛选"
            title="筛选"
            onClick={() => setFilterOpen((open) => !open)}
          >
            <IconFilter aria-hidden="true" />
          </button>
          <button
            type="button"
            className="log-module__icon-btn"
            aria-label="清空"
            title="清空"
            onClick={onClear}
          >
            <IconClear aria-hidden="true" />
          </button>
        </div>
      </header>

      {filterOpen && (
        <div className="log-module__filter">
          <label className="log-module__filter-field">
            <span className="log-module__filter-label">筛选来源</span>
            <select
              className="log-module__filter-select"
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value as LogFilterSource)}
            >
              {FILTER_SOURCE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="log-module__filter-field log-module__filter-field--grow">
            <span className="log-module__filter-label">筛选文本</span>
            <input
              className="log-module__filter-input"
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="输入关键词，匹配日志内容"
              spellCheck={false}
            />
          </label>
        </div>
      )}

      <div
        ref={scrollRef}
        className="log-module__content"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        onScroll={onScroll}
      >
        {logs.length === 0 ? (
          <p className="log-module__empty">
            点击「连接」开始接收日志
          </p>
        ) : filteredLogs.length === 0 ? (
          <p className="log-module__empty">无匹配的日志</p>
        ) : (
          filteredLogs.map((entry, i) => (
            <LogLine
              key={entry.id}
              entry={entry}
              highlight={
                i === filteredLogs.length - 1 &&
                statusConnected &&
                receivingLogs &&
                !filterText.trim() &&
                filterSource === "all"
              }
            />
          ))
        )}
        {statusConnected &&
          receivingLogs &&
          filteredLogs.length > 0 &&
          !filterText.trim() &&
          filterSource === "all" && (
          <div className="log-module__cursor" aria-hidden="true">
            <span className="log-module__cursor-blink">▌</span>
          </div>
        )}
      </div>
    </section>
  );
}

function LogLine({ entry, highlight }: { entry: LogEntry; highlight: boolean }) {
  const { time, date } = splitTimestamp(entry.timestamp);

  return (
    <div
      className={`log-line log-line--${entry.direction} log-line--${entry.level}${highlight ? " log-line--new" : ""}`}
    >
      <span className="log-ts" title={entry.timestamp}>
        <span className="log-ts-time">{time}</span>
        {date ? <span className="log-ts-date">{date}</span> : null}
      </span>
      <span className={`log-dir log-dir--${entry.direction}`}>
        {DIRECTION_LABEL[entry.direction]}
      </span>
      <span className={`log-level log-level--${entry.level}`}>
        {LEVEL_LABEL[entry.level]}
      </span>
      {entry.source ? (
        <span className="log-source">{entry.source}</span>
      ) : (
        <span className="log-source log-source--empty" aria-hidden="true" />
      )}
      <div className="log-msg-cell">
        <span className="log-msg">{entry.message}</span>
        {entry.raw ? (
          <details className="log-raw">
            <summary>原始报文</summary>
            <pre className="log-raw-body">{formatLogMessage(entry.raw)}</pre>
          </details>
        ) : null}
      </div>
    </div>
  );
}

function splitTimestamp(ts: string): { time: string; date: string } {
  const match = ts.trim().match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})/);
  if (match) return { date: match[1], time: match[2] };
  const spaceIdx = ts.indexOf(" ");
  if (spaceIdx > 0) {
    return { date: ts.slice(0, spaceIdx), time: ts.slice(spaceIdx + 1).trim() };
  }
  return { date: "", time: ts };
}

function IconFilter(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 16 16" fill="none" {...props}>
      <path
        d="M2.5 3.5h11L9.5 9v3.5L6.5 14V9L2.5 3.5z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconClear(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 16 16" fill="none" {...props}>
      <path
        d="M3.5 4.5h9M6 4.5V3.5h4v1M5.5 4.5l.5 8h4l.5-8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
