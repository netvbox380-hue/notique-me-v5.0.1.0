import React from "react";
import {
  Dialog,
  DialogBody,
  DialogContentScrollable,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Activity, Square, Download, Clock, ShieldCheck, AlertTriangle } from "lucide-react";
import { formatDateTimeBR } from "@/components/notifications/utils";

interface UserDiagnosticModalProps {
  user: any;
  onClose: () => void;
  captures: any[];
  activeCapture?: any;
  report?: any;
  selectedCaptureId: number | null;
  onSelectCapture: (id: number) => void;
  onStart: () => void;
  onStop: () => void;
  onDownload: () => void;
  isStarting: boolean;
  isStopping: boolean;
}

export function UserDiagnosticModal({
  user,
  onClose,
  captures,
  activeCapture,
  report,
  selectedCaptureId,
  onSelectCapture,
  onStart,
  onStop,
  onDownload,
  isStarting,
  isStopping,
}: UserDiagnosticModalProps) {
  if (!user) return null;

  return (
    <Dialog open={Boolean(user)} onOpenChange={(v) => !v && onClose()}>
      <DialogContentScrollable className="max-w-4xl border-4 border-border shadow-[8px_8px_0_0_oklch(0.2_0_0)] p-0 gap-0">
        <DialogHeader className="p-6 border-b-4 border-border bg-card">
          <DialogTitle className="text-3xl font-black mono flex items-center gap-3">
            <Activity className="w-8 h-8 text-primary" />
            DIAGNÓSTICO: {String(user.name || user.openId).toUpperCase()}
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="p-6 space-y-8 bg-background">
          {/* Status e Ações */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-4 border-border p-6 bg-card">
            <div className="space-y-2 text-center sm:text-left">
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <div className={`w-3 h-3 rounded-full animate-pulse ${activeCapture ? "bg-red-500" : "bg-emerald-500"}`} />
                <span className="text-sm font-black mono uppercase">
                  {activeCapture ? "GRAVAÇÃO EM ANDAMENTO" : "PRONTO PARA DIAGNÓSTICO"}
                </span>
              </div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase">
                {activeCapture 
                  ? "O app do usuário está enviando logs técnicos em tempo real." 
                  : "Inicie uma captura para depurar problemas de recebimento de mensagens."}
              </p>
            </div>

            <Button
              variant={activeCapture ? "destructive" : "default"}
              size="lg"
              onClick={activeCapture ? onStop : onStart}
              disabled={isStarting || isStopping}
              className="border-4 border-border font-black mono text-lg shadow-[4px_4px_0_0_oklch(0.2_0_0)]"
            >
              {activeCapture ? <Square className="w-5 h-5 mr-2" /> : <Activity className="w-5 h-5 mr-2" />}
              {activeCapture ? "PARAR CAPTURA" : "INICIAR CAPTURA"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-6">
            {/* Lista de Capturas */}
            <div className="space-y-4">
              <h3 className="text-sm font-black mono uppercase">Histórico de Sessões</h3>
              <div className="space-y-2 max-h-[400px] overflow-auto pr-2 custom-scrollbar">
                {captures.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => onSelectCapture(c.id)}
                    className={`w-full text-left p-3 border-2 transition-all ${
                      selectedCaptureId === c.id 
                        ? "border-primary bg-primary/5 shadow-[2px_2px_0_0_oklch(0.55_0.22_25)]" 
                        : "border-border bg-card hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-black mono uppercase">ID #{c.id}</span>
                      <Badge variant="outline" className="text-[8px] border-border uppercase">{c.status}</Badge>
                    </div>
                    <div className="text-[10px] font-bold text-muted-foreground">{formatDateTimeBR(c.createdAt)}</div>
                  </button>
                ))}
                {captures.length === 0 && (
                  <div className="p-8 text-center border-2 border-dashed border-border text-[10px] font-bold text-muted-foreground uppercase italic">
                    Nenhuma sessão gravada.
                  </div>
                )}
              </div>
            </div>

            {/* Relatório Detalhado */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black mono uppercase">Relatório Técnico</h3>
                {report && (
                  <Button variant="outline" size="sm" onClick={onDownload} className="border-2 border-border font-black mono text-[10px] uppercase">
                    <Download className="w-3 h-3 mr-1" /> Baixar JSON
                  </Button>
                )}
              </div>

              {report ? (
                <div className="border-4 border-border bg-card overflow-hidden">
                  <div className="p-4 border-b-2 border-border bg-muted/20 grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <div className="text-[9px] font-black mono text-muted-foreground uppercase">Plataforma</div>
                      <div className="text-xs font-bold uppercase">{report.device?.platform || "N/A"} {report.device?.osVersion}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[9px] font-black mono text-muted-foreground uppercase">Browser</div>
                      <div className="text-xs font-bold uppercase">{report.device?.browser} {report.device?.browserVersion}</div>
                    </div>
                  </div>

                  <div className="p-4 space-y-4">
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-black mono uppercase flex items-center gap-2">
                        <ShieldCheck className="w-3 h-3 text-emerald-400" /> Permissões de Notificação
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="border-2 border-border p-2 bg-background">
                          <div className="text-[8px] font-black mono text-muted-foreground uppercase">Browser</div>
                          <div className={`text-[10px] font-black mono ${report.push?.permission === "granted" ? "text-emerald-400" : "text-red-400"}`}>
                            {String(report.push?.permission || "N/A").toUpperCase()}
                          </div>
                        </div>
                        <div className="border-2 border-border p-2 bg-background">
                          <div className="text-[8px] font-black mono text-muted-foreground uppercase">Service Worker</div>
                          <div className={`text-[10px] font-black mono ${report.push?.registration ? "text-emerald-400" : "text-red-400"}`}>
                            {report.push?.registration ? "ATIVO" : "INATIVO"}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-[10px] font-black mono uppercase flex items-center gap-2">
                        <Clock className="w-3 h-3 text-primary" /> Eventos Recentes
                      </h4>
                      <div className="space-y-1 max-h-[200px] overflow-auto pr-2 custom-scrollbar">
                        {report.events?.map((e: any, idx: number) => (
                          <div key={idx} className="text-[9px] border-l-2 border-primary pl-2 py-1 bg-muted/10">
                            <span className="font-black mono text-muted-foreground mr-2">{formatDateTimeBR(e.timestamp)}</span>
                            <span className="font-bold uppercase">{e.type}: {e.message}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : selectedCaptureId ? (
                <div className="p-12 text-center border-4 border-border bg-card animate-pulse">
                  <Activity className="w-8 h-8 text-primary mx-auto mb-4" />
                  <p className="text-xs font-black mono text-muted-foreground uppercase">Gerando relatório técnico...</p>
                </div>
              ) : (
                <div className="p-12 text-center border-4 border-border bg-card italic">
                  <AlertTriangle className="w-8 h-8 text-amber-300 mx-auto mb-4" />
                  <p className="text-xs font-black mono text-muted-foreground uppercase">Selecione uma sessão para ver o relatório.</p>
                </div>
              )}
            </div>
          </div>
        </DialogBody>
      </DialogContentScrollable>
    </Dialog>
  );
}
