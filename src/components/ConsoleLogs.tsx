import React, { useEffect, useRef } from "react";
import { Terminal, Shield, Zap, CheckCircle2, AlertTriangle, MessageSquare } from "lucide-react";

interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: "info" | "warning" | "success" | "danger" | "story";
}

interface ConsoleLogsProps {
  logs: LogEntry[];
  onClear: () => void;
}

export const ConsoleLogs: React.FC<ConsoleLogsProps> = ({ logs, onClear }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogStyles = (type: LogEntry["type"]) => {
    switch (type) {
      case "warning":
        return {
          bg: "bg-amber-950/20 border-amber-900/30",
          text: "text-amber-400 font-mono",
          icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />,
        };
      case "success":
        return {
          bg: "bg-emerald-950/20 border-emerald-900/30",
          text: "text-emerald-400 font-mono",
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />,
        };
      case "danger":
        return {
          bg: "bg-rose-950/20 border-rose-900/30",
          text: "text-rose-400 font-mono font-semibold",
          icon: <Shield className="w-3.5 h-3.5 text-rose-500 shrink-0 animate-pulse" />,
        };
      case "story":
        return {
          bg: "bg-purple-950/10 border-purple-900/20",
          text: "text-purple-300 font-sans italic",
          icon: <MessageSquare className="w-3.5 h-3.5 text-purple-400 shrink-0" />,
        };
      default:
        return {
          bg: "bg-slate-900/30 border-slate-800/20",
          text: "text-cyan-400 font-mono",
          icon: <Terminal className="w-3.5 h-3.5 text-cyan-500 shrink-0" />,
        };
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800/80 rounded-xl overflow-hidden shadow-2xl backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900/60 border-b border-slate-800/60">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
          <span className="text-xs font-mono font-bold tracking-widest text-slate-300">
            COMMS_SYS // FEED
          </span>
        </div>
        <button
          onClick={onClear}
          id="btn-clear-logs"
          className="text-[10px] font-mono text-slate-500 hover:text-cyan-400 hover:bg-slate-800/40 px-2 py-0.5 rounded transition"
        >
          CLEAR
        </button>
      </div>

      {/* Logs Window */}
      <div
        ref={scrollRef}
        className="flex-1 p-3 overflow-y-auto space-y-2 h-[180px] max-h-[300px] scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent"
      >
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-6 text-slate-600 font-mono text-xs">
            <Terminal className="w-6 h-6 mb-2 opacity-30 text-slate-500" />
            <span>WAITING FOR TRANSMISSIONS...</span>
          </div>
        ) : (
          logs.map((log) => {
            const styles = getLogStyles(log.type);
            return (
              <div
                key={log.id}
                className={`flex items-start gap-2.5 p-2 rounded border ${styles.bg} text-xs transition duration-200 hover:bg-slate-900/40`}
              >
                <div className="mt-0.5 text-[9px] text-slate-500 font-mono select-none shrink-0">
                  {log.timestamp}
                </div>
                {styles.icon}
                <div className={`flex-1 leading-relaxed ${styles.text}`}>
                  {log.message}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
