import React, { useState } from "react";
import {
  Dialog,
  DialogBody,
  DialogContentScrollable,
  DialogFooterSticky,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDanger } from "@/components/ui/confirm-danger";
import { Trash2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface NotificationCleanupProps {
  tenantId: number | null;
  onSuccess?: () => void;
}

export function NotificationCleanup({ tenantId, onSuccess }: NotificationCleanupProps) {
  const [open, setOpen] = useState(false);
  const [cleanupMode, setCleanupMode] = useState<"all" | "range" | "older_than_days">("all");
  const [cleanupFrom, setCleanupFrom] = useState("");
  const [cleanupTo, setCleanupTo] = useState("");
  const [cleanupDays, setCleanupDays] = useState(30);

  const utils = trpc.useUtils();
  const purgeSent = trpc.notifications.purgeSent.useMutation({
    onSuccess: async () => {
      toast.success("Limpeza executada");
      await utils.notifications.list.invalidate();
      setOpen(false);
      onSuccess?.();
    },
    onError: (err) => toast.error(err.message || "Falha ao limpar"),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-2 border-border font-bold">
          <Trash2 className="w-4 h-4" />
          Apagar enviadas
        </Button>
      </DialogTrigger>

      <DialogContentScrollable className="sm:max-w-lg border-4 border-border shadow-[8px_8px_0_0_oklch(0.2_0_0)]">
        <DialogHeader className="p-6 border-b-4 border-border bg-card">
          <DialogTitle className="text-2xl font-black mono flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-destructive" />
            APAGAR MENSAGENS
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="p-6 space-y-6 bg-background">
          <div className="space-y-2">
            <label className="text-xs font-black mono text-muted-foreground uppercase">Modo de Limpeza</label>
            <Select value={cleanupMode} onValueChange={(v: any) => setCleanupMode(v)}>
              <SelectTrigger className="border-2 border-border font-bold h-12">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">🗑 Apagar todas</SelectItem>
                <SelectItem value="range">🗓 Apagar por período</SelectItem>
                <SelectItem value="older_than_days">🔄 Limpeza automática (cron semanal)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {cleanupMode === "range" && (
            <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
              <div className="space-y-2">
                <label className="text-xs font-black mono text-muted-foreground uppercase">De</label>
                <Input
                  type="date"
                  value={cleanupFrom}
                  onChange={(e) => setCleanupFrom(e.target.value)}
                  className="border-2 border-border font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black mono text-muted-foreground uppercase">Até</label>
                <Input
                  type="date"
                  value={cleanupTo}
                  onChange={(e) => setCleanupTo(e.target.value)}
                  className="border-2 border-border font-bold"
                />
              </div>
            </div>
          )}

          {cleanupMode === "older_than_days" && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
              <label className="text-xs font-black mono text-muted-foreground uppercase">Manter últimos (dias)</label>
              <Input
                type="number"
                min={1}
                max={3650}
                value={cleanupDays}
                onChange={(e) => setCleanupDays(Number(e.target.value || 30))}
                className="border-2 border-border font-bold h-12"
              />
            </div>
          )}
        </DialogBody>

        <DialogFooterSticky className="p-6 border-t-4 border-border bg-card">
          <ConfirmDanger
            title="Confirmar limpeza"
            description={
              cleanupMode === "all"
                ? "Isso vai apagar TODAS as mensagens enviadas. Não há lixeira e não dá para desfazer."
                : cleanupMode === "range"
                ? "Isso vai apagar as mensagens enviadas dentro do período selecionado. Não dá para desfazer."
                : `Isso vai apagar mensagens enviadas mais antigas que ${cleanupDays} dias. Não dá para desfazer.`
            }
            requireText="APAGAR"
            confirmLabel={purgeSent.isPending ? "Aguarde..." : "Confirmar Limpeza"}
            confirming={purgeSent.isPending}
            disabled={purgeSent.isPending || (cleanupMode === "range" && (!cleanupFrom || !cleanupTo))}
            trigger={
              <Button className="w-full gap-2 border-4 border-border font-black mono text-lg h-14 shadow-[4px_4px_0_0_oklch(0.2_0_0)]" variant="destructive">
                <Trash2 className="w-5 h-5" /> EXECUTAR LIMPEZA
              </Button>
            }
            onConfirm={async () => {
              const baseParams = { tenantId, mode: cleanupMode };
              if (cleanupMode === "all") {
                await purgeSent.mutateAsync({ ...baseParams, mode: "all" });
              } else if (cleanupMode === "range") {
                const from = new Date(`${cleanupFrom}T00:00:00`);
                const to = new Date(`${cleanupTo}T23:59:59`);
                await purgeSent.mutateAsync({ ...baseParams, mode: "range", from, to });
              } else {
                await purgeSent.mutateAsync({ ...baseParams, mode: "older_than_days", days: cleanupDays });
              }
            }}
          />
        </DialogFooterSticky>
      </DialogContentScrollable>
    </Dialog>
  );
}
