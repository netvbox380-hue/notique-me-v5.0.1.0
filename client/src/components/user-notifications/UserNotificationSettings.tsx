import React from "react";
import {
  Dialog,
  DialogBody,
  DialogContentScrollable,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Settings, LogOut, Trash2 } from "lucide-react";
import { ConfirmDanger } from "@/components/ui/confirm-danger";

interface UserNotificationSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefs: any;
  onPrefsChange: (prefs: any) => void;
  onLogout: () => void;
  onClearAll: () => void;
  onMarkAllRead: () => void;
}

export function UserNotificationSettings({
  open,
  onOpenChange,
  prefs,
  onPrefsChange,
  onLogout,
  onClearAll,
  onMarkAllRead,
}: UserNotificationSettingsProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContentScrollable className="max-w-md border-4 border-border shadow-[8px_8px_0_0_oklch(0.2_0_0)] p-0 gap-0">
        <DialogHeader className="p-6 border-b-4 border-border bg-card">
          <DialogTitle className="text-2xl font-black mono flex items-center gap-3 uppercase">
            <Settings className="w-6 h-6 text-primary" />
            Configurações
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="p-6 space-y-8 bg-background">
          <section className="space-y-4">
            <h3 className="text-[10px] font-black mono text-muted-foreground uppercase border-b-2 border-border pb-2">Preferências de Alerta</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between border-2 border-border p-3 bg-card">
                <Label className="font-bold mono text-xs uppercase cursor-pointer" htmlFor="sound-pref">Aviso Sonoro</Label>
                <Switch
                  id="sound-pref"
                  checked={prefs.sound}
                  onCheckedChange={(v) => onPrefsChange({ ...prefs, sound: v })}
                />
              </div>
              <div className="flex items-center justify-between border-2 border-border p-3 bg-card">
                <Label className="font-bold mono text-xs uppercase cursor-pointer" htmlFor="vibrate-pref">Vibração</Label>
                <Switch
                  id="vibrate-pref"
                  checked={prefs.vibrate}
                  onCheckedChange={(v) => onPrefsChange({ ...prefs, vibrate: v })}
                />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-[10px] font-black mono text-muted-foreground uppercase border-b-2 border-border pb-2">Gerenciar Mensagens</h3>
            <div className="grid grid-cols-1 gap-2">
              <Button
                variant="outline"
                onClick={() => { onMarkAllRead(); onOpenChange(false); }}
                className="border-2 border-border font-black mono text-[10px] uppercase h-10"
              >
                Marcar todas como lidas
              </Button>
              <ConfirmDanger
                title="Limpar Histórico"
                description="Isso vai apagar permanentemente todas as suas mensagens recebidas. Não é possível desfazer."
                requireText="APAGAR"
                onConfirm={() => { onClearAll(); onOpenChange(false); }}
                trigger={
                  <Button
                    variant="outline"
                    className="border-2 border-border font-black mono text-[10px] uppercase h-10 w-full text-destructive"
                  >
                    <Trash2 className="w-3 h-3 mr-2" /> Apagar todas as mensagens
                  </Button>
                }
              />
            </div>
          </section>

          <section className="pt-4 border-t-4 border-border">
            <Button
              variant="destructive"
              onClick={onLogout}
              className="w-full border-4 border-border font-black mono text-lg h-14 shadow-[4px_4px_0_0_oklch(0.2_0_0)]"
            >
              <LogOut className="w-5 h-5 mr-2" /> SAIR DA CONTA
            </Button>
          </section>
        </DialogBody>
      </DialogContentScrollable>
    </Dialog>
  );
}
