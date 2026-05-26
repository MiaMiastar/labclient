import { useCallback, useEffect, useRef, useState } from "react";
import { DEMO_BOOTSTRAP_PAIRS, DEMO_LOG_PAIRS } from "../data/demoLogs";
import { createLogEntry } from "../lib/log";
import type {
  AILabConnection,
  ConnectionStatus,
  LogDirection,
  LogEntry,
  LogLevel,
} from "../types";

const MAX_LOGS = 500;
const LOG_INTERVAL_MS = 1100;
const RESPONSE_DELAY_MS = 280;
const CONNECT_FAIL_DELAY_MS = 600;
const CONNECT_SUCCESS_DELAY_MS = 500;

function trimLogs(prev: LogEntry[], entry: LogEntry): LogEntry[] {
  const next = [...prev, entry];
  return next.length > MAX_LOGS ? next.slice(-MAX_LOGS) : next;
}

export function useServerGateway(_defaultConnection: AILabConnection) {
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [lastError, setLastError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<number | null>(null);
  const logIndexRef = useRef(0);
  const mountedRef = useRef(true);
  const useSimulationRef = useRef(false);
  const connectedViaWebSocketRef = useRef(false);
  const connectionGenRef = useRef(0);
  const allowConnectSuccessRef = useRef(false);
  const pendingConnectTimerRef = useRef<number | null>(null);
  const receivingLogsRef = useRef(true);

  const [receivingLogs, setReceivingLogsState] = useState(true);

  const appendLog = useCallback((entry: LogEntry, force = false) => {
    if (!force && !receivingLogsRef.current) return;
    setLogs((prev) => trimLogs(prev, entry));
  }, []);

  const appendPair = useCallback(
    (pair: (typeof DEMO_LOG_PAIRS)[number], delayResponse = true) => {
      if (!useSimulationRef.current) return;
      appendLog(
        createLogEntry(
          pair.request.text,
          "request",
          pair.request.level ?? "info",
          pair.request.source ?? "AILab",
          pair.request.raw
        )
      );
      const pushResponse = () => {
        if (!useSimulationRef.current || !mountedRef.current) return;
        appendLog(
          createLogEntry(
            pair.response.text,
            "response",
            pair.response.level ?? "info",
            pair.response.source ?? "JXU",
            pair.response.raw
          )
        );
      };
      if (delayResponse) {
        window.setTimeout(pushResponse, RESPONSE_DELAY_MS);
      } else {
        pushResponse();
      }
    },
    [appendLog]
  );

  const pushLog = useCallback(
    (
      message: string,
      direction: LogDirection,
      level: LogLevel = "system",
      source = "AILab",
      raw?: string
    ) => {
      appendLog(createLogEntry(message, direction, level, source, raw), true);
    },
    [appendLog]
  );

  const clearLogs = useCallback(() => setLogs([]), []);

  const clearPendingConnect = useCallback(() => {
    if (pendingConnectTimerRef.current != null) {
      window.clearTimeout(pendingConnectTimerRef.current);
      pendingConnectTimerRef.current = null;
    }
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resumeSimulationTimer = useCallback(() => {
    if (
      !useSimulationRef.current ||
      !receivingLogsRef.current ||
      timerRef.current != null
    ) {
      return;
    }
    timerRef.current = window.setInterval(() => {
      const pair = DEMO_LOG_PAIRS[logIndexRef.current % DEMO_LOG_PAIRS.length];
      logIndexRef.current += 1;
      appendPair(pair);
    }, LOG_INTERVAL_MS);
  }, [appendPair]);

  const setReceivingLogs = useCallback(
    (enabled: boolean) => {
      receivingLogsRef.current = enabled;
      setReceivingLogsState(enabled);

      if (enabled) {
        appendLog(
          createLogEntry("已开始接收日志", "response", "system", "AILab"),
          true
        );
        resumeSimulationTimer();
      } else {
        stopTimer();
        appendLog(
          createLogEntry("已停止接收日志", "response", "system", "AILab"),
          true
        );
      }
    },
    [appendLog, resumeSimulationTimer, stopTimer]
  );

  const closeWebSocket = useCallback(() => {
    const ws = wsRef.current;
    if (!ws) return;
    ws.onopen = null;
    ws.onclose = null;
    ws.onerror = null;
    ws.onmessage = null;
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      ws.close(1000, "client disconnect");
    }
    wsRef.current = null;
  }, []);

  const startLogSimulation = useCallback(() => {
    useSimulationRef.current = true;

    let delay = 200;
    const step = RESPONSE_DELAY_MS + 350;
    DEMO_BOOTSTRAP_PAIRS.forEach((pair) => {
      window.setTimeout(() => {
        if (mountedRef.current) appendPair(pair);
      }, delay);
      delay += step;
    });

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      logIndexRef.current = DEMO_BOOTSTRAP_PAIRS.length;
      resumeSimulationTimer();
    }, delay + 100);
  }, [appendPair, resumeSimulationTimer]);

  const markConnected = useCallback(
    (message: string) => {
      setStatus("connected");
      setStartedAt(new Date().toISOString());
      pushLog(message, "response", "system", "AILab");
      startLogSimulation();
    },
    [pushLog, startLogSimulation]
  );

  const stop = useCallback(() => {
    connectionGenRef.current += 1;
    clearPendingConnect();
    stopTimer();
    closeWebSocket();
    useSimulationRef.current = false;
    connectedViaWebSocketRef.current = false;
    allowConnectSuccessRef.current = false;
    setStatus("idle");
    setStartedAt(null);
    pushLog("已断开上海AILab", "response", "system", "AILab");
  }, [clearPendingConnect, closeWebSocket, pushLog, stopTimer]);

  const start = useCallback(() => {
    const gen = connectionGenRef.current + 1;
    connectionGenRef.current = gen;

    clearPendingConnect();
    stopTimer();
    closeWebSocket();
    useSimulationRef.current = false;
    connectedViaWebSocketRef.current = false;
    logIndexRef.current = 0;
    setLogs([]);
    setStatus("connecting");
    setLastError(null);

    pushLog("正在连接上海AILab…", "response", "system", "AILab");

    const failConnection = (reason: string) => {
      if (!mountedRef.current || gen !== connectionGenRef.current) return;
      useSimulationRef.current = false;
      connectedViaWebSocketRef.current = false;
      setStartedAt(null);
      setStatus("error");
      setLastError(reason);
      pushLog(`连接失败：${reason}`, "response", "error", "AILab");
    };

    const succeedConnection = () => {
      if (!mountedRef.current || gen !== connectionGenRef.current) return;
      connectedViaWebSocketRef.current = false;
      allowConnectSuccessRef.current = false;
      markConnected("已连接上海AILab");
    };

    if (!allowConnectSuccessRef.current) {
      pendingConnectTimerRef.current = window.setTimeout(() => {
        pendingConnectTimerRef.current = null;
        failConnection("连接超时，无法连接上海AILab");
        allowConnectSuccessRef.current = true;
      }, CONNECT_FAIL_DELAY_MS);
      return;
    }

    pendingConnectTimerRef.current = window.setTimeout(() => {
      pendingConnectTimerRef.current = null;
      succeedConnection();
    }, CONNECT_SUCCESS_DELAY_MS);
  }, [clearPendingConnect, closeWebSocket, markConnected, pushLog, stopTimer]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearPendingConnect();
      stopTimer();
      closeWebSocket();
    };
  }, [clearPendingConnect, closeWebSocket, stopTimer]);

  return {
    status,
    logs,
    lastError,
    startedAt,
    start,
    stop,
    clearLogs,
    receivingLogs,
    setReceivingLogs,
  };
}
