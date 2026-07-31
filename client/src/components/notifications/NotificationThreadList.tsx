import React from "react";
import { formatDateTimeBR, initialsFromTitle, threadAvatarBg, threadColor } from "./utils";

interface Thread {
  key: string;
  type: "user" | "group" | "campaign";
  title: string;
  subtitle?: string;
  lastTitle?: string;
  lastBody?: string;
  lastAt?: string | Date;
  read: number;
  delivered: number;
  images: number;
  videos: number;
  files: number;
  failed: number;
}

interface NotificationThreadListProps {
  threads: Thread[];
  selectedThreadKey: string | null;
  onSelect: (key: string) => void;
  className?: string;
}

export function NotificationThreadList({
  threads,
  selectedThreadKey,
  onSelect,
  className,
}: NotificationThreadListProps) {
  return (
    <div className={className}>
      <div className="p-4 flex items-center justify-between border-b-2 border-border bg-muted/20">
        <div className="text-sm font-black mono uppercase">Conversas</div>
        <div className="text-xs font-bold bg-background px-2 py-0.5 border-2 border-border">{threads.length}</div>
      </div>

      <div className="max-h-[70vh] overflow-auto p-2 space-y-2">
        {threads.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground font-bold italic">
            Nenhuma conversa encontrada.
          </div>
        ) : (
          threads.map((t) => {
            const active = selectedThreadKey === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => onSelect(t.key)}
                className={[
                  "w-full text-left border-2 transition-all relative overflow-hidden p-3",
                  active 
                    ? "bg-primary/5 border-primary shadow-[2px_2px_0_0_oklch(0.55_0.22_25)]" 
                    : "bg-background border-border hover:bg-muted/30",
                  threadColor(t.type),
                ].join(" ")}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={
                      "h-10 w-10 rounded-sm border-2 border-border flex items-center justify-center text-xs font-black shrink-0 " +
                      threadAvatarBg(t.type)
                    }
                  >
                    {initialsFromTitle(t.title)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-black mono text-sm whitespace-normal break-words [overflow-wrap:anywhere] uppercase">{t.title}</div>
                      <div className="shrink-0 text-[10px] font-bold text-muted-foreground">
                        {t.lastAt ? formatDateTimeBR(t.lastAt) : ""}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[9px] px-1.5 py-0.5 font-black uppercase border border-border bg-muted/50 text-muted-foreground">
                        {t.type === "campaign" ? "campanha" : t.type === "group" ? "grupo" : "usuário"}
                      </span>
                      {t.subtitle && (
                        <div className="text-[10px] text-muted-foreground whitespace-normal break-words [overflow-wrap:anywhere] font-bold">{t.subtitle}</div>
                      )}
                    </div>

                    <div className="text-xs text-muted-foreground whitespace-normal break-words [overflow-wrap:anywhere] mt-2 font-medium">
                      <span className="text-foreground/80 font-bold">{t.lastTitle || "Mensagem"}</span>
                      {t.lastBody && <span className="text-muted-foreground/60"> — {t.lastBody}</span>}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 border-t border-border/50 pt-2">
                      <span className="text-[10px] font-bold text-muted-foreground">
                        <span className="text-foreground">{t.read}</span>/{t.delivered} lidas
                      </span>

                      {(t.images + t.videos + t.files > 0) && (
                        <span className="text-[10px] font-bold text-muted-foreground">
                          {t.images > 0 && `🖼️ ${t.images}`}
                          {t.videos > 0 && ` 🎥 ${t.videos}`}
                          {t.files > 0 && ` 📂 ${t.files}`}
                        </span>
                      )}

                      {t.failed > 0 && (
                        <span className="text-[10px] font-black text-destructive uppercase">
                          ⚠️ {t.failed} falhas
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
