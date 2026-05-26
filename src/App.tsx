import { ClientToolbar } from "./components/ClientToolbar";
import { LogModule } from "./components/LogModule";
import { TitleBar } from "./components/TitleBar";
import { useServerGateway } from "./hooks/useServerGateway";
import { DEFAULT_AILAB_CONNECTION } from "./types";

export default function App() {
  const {
    status,
    logs,
    lastError,
    startedAt,
    start,
    stop,
    clearLogs,
    receivingLogs,
    setReceivingLogs,
  } = useServerGateway(DEFAULT_AILAB_CONNECTION);

  return (
    <div className="desktop">
      <div className="app-window">
        <TitleBar />
        <main className="app-main">
          <ClientToolbar
            status={status}
            lastError={lastError}
            startedAt={startedAt}
            onConnect={start}
            onDisconnect={stop}
          />
          <LogModule
            logs={logs}
            statusConnected={status === "connected"}
            receivingLogs={receivingLogs}
            onReceivingChange={setReceivingLogs}
            onClear={clearLogs}
          />
        </main>
      </div>
    </div>
  );
}
