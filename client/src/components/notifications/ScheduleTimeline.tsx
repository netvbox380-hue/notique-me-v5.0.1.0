import React from "react";
import {
  Dialog,
  DialogBody,
  DialogContentScrollable,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTimeBR } from "./utils";

interface TimelineItem {
  id: number;
  status: string;
  message?: string;
  successCount?: number;
  failureCount?: number;
  targetCount?: number;
  createdAt: string | Date;
}

interface ScheduleTimelineProps {
  scheduleId: number | null;
  onClose: () => void;
  timelineData: TimelineItem[];
  isLoading: boolean;
}

export function ScheduleTimeline({ scheduleId, onClose, timelineData, isLoading }: ScheduleTimelineProps) {
  return (
    <Dialog open={Boolean(scheduleId)} onOpenChange={(v) => !v && onClose()}>
      <DialogContentScrollable className="max-w-2xl border-4 border-border shadow-[8px_8px_0_0_oklch(0.2_0_0)]">
        <DialogHeader className="p-6 border-b-4 border-border bg-card">
          <DialogTitle className="text-2xl font-black mono uppercase">Histórico de Execuções</DialogTitle>
        </DialogHeader>
        <DialogBody className="p-6 space-y-4 bg-background">
          {isLoading ? (
            <div className="p-12 text-center text-sm font-bold text-muted-foreground animate-pulse">Carregando histórico...</div>
          ) : timelineData.length === 0 ? (
            <div className="p-12 text-center text-sm font-bold text-muted-foreground italic border-2 border-dashed border-border">
              Nenhuma execução registrada para este agendamento.
            </div>
          ) : (
            <div className="space-y-4">
              {timelineData.map((item) => (
                <div key={item.id} className="border-2 border-border p-4 bg-card shadow-[2px_2px_0_0_oklch(0.2_0_0)]">
                  <div className="flex items-center justify-between mb-2">
                    <div className={`text-[10px] font-black mono px-2 py-0.5 border-2 border-border uppercase ${
                      item.status === "sent" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/40" : 
                      item.status === "failed" ? "bg-red-500/10 text-red-400 border-red-500/40" : 
                      "bg-amber-500/10 text-amber-300 border-amber-500/40"
                    }`}>
                      {item.status.toUpperCase()}
                    </div>
                    <div className="text-[10px] font-bold text-muted-foreground">{formatDateTimeBR(item.createdAt)}</div>
                  </div>
                  
                  {item.message && (
                    <p className="text-xs font-bold mb-3 p-2 bg-background border border-border italic">
                      {item.message}
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center p-2 bg-background border border-border">
                      <div className="text-[8px] font-black mono text-muted-foreground uppercase">Sucesso</div>
                      <div className="text-sm font-black mono">{Number(item.successCount || 0)}</div>
                    </div>
                    <div className="text-center p-2 bg-background border border-border">
                      <div className="text-[8px] font-black mono text-muted-foreground uppercase">Falha</div>
                      <div className="text-sm font-black mono">{Number(item.failureCount || 0)}</div>
                    </div>
                    <div className="text-center p-2 bg-background border border-border">
                      <div className="text-[8px] font-black mono text-muted-foreground uppercase">Total</div>
                      <div className="text-sm font-black mono">{Number(item.targetCount || 0)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogBody>
      </DialogContentScrollable>
    </Dialog>
  );
}
