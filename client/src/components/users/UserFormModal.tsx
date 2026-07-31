import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogBody,
  DialogContentScrollable,
  DialogFooterSticky,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SimpleRichTextEditor from "@/components/SimpleRichTextEditor";
import { User, Shield, Crown, KeyRound, Plus, Save } from "lucide-react";

interface UserFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingUser?: any;
  isManager: boolean;
  isOwner: boolean;
  isReseller: boolean;
  tenants?: any[];
  groups?: any[];
  onSubmit: (data: any) => void;
  isLoading: boolean;
}

export function UserFormModal({
  open,
  onOpenChange,
  editingUser,
  isManager,
  isOwner,
  isReseller,
  tenants = [],
  groups = [],
  onSubmit,
  isLoading,
}: UserFormModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    loginId: "",
    password: "",
    email: "",
    role: "user",
    tenantId: 0,
    groupId: 0,
    announcementEnabled: false,
    announcementBody: "",
  });

  useEffect(() => {
    if (open && editingUser) {
      setFormData({
        name: editingUser.name || "",
        loginId: editingUser.loginId || editingUser.openId || "",
        password: "", // Não editamos senha aqui
        email: editingUser.email || "",
        role: editingUser.role || "user",
        tenantId: Number(editingUser.tenantId || 0),
        groupId: 0,
        announcementEnabled: !!editingUser.announcementEnabled,
        announcementBody: editingUser.announcementBody || "",
      });
    } else if (open && !editingUser) {
      setFormData({
        name: "",
        loginId: "",
        password: genPassword(),
        email: "",
        role: isManager ? "admin" : "user",
        tenantId: tenants[0]?.id || 0,
        groupId: 0,
        announcementEnabled: false,
        announcementBody: "",
      });
    }
  }, [open, editingUser, isManager, tenants]);

  function genPassword(len = 10) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789;._-";
    let out = "";
    for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
    return out;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  // Mantém o campo ativo visível quando o teclado virtual abre/redimensiona a tela.
  React.useEffect(() => {
    if (!open || typeof window === "undefined") return;

    const bringFocusedFieldIntoView = () => {
      const active = document.activeElement as HTMLElement | null;
      if (!active || !active.closest('[data-slot="dialog-content"]')) return;
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) && !active.isContentEditable) return;

      window.requestAnimationFrame(() => {
        active.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
      });
    };

    const viewport = window.visualViewport;
    const onFocusIn = () => bringFocusedFieldIntoView();
    document.addEventListener("focusin", onFocusIn);
    viewport?.addEventListener("resize", bringFocusedFieldIntoView);
    viewport?.addEventListener("scroll", bringFocusedFieldIntoView);

    return () => {
      document.removeEventListener("focusin", onFocusIn);
      viewport?.removeEventListener("resize", bringFocusedFieldIntoView);
      viewport?.removeEventListener("scroll", bringFocusedFieldIntoView);
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContentScrollable className="max-w-2xl border-4 border-border shadow-[8px_8px_0_0_oklch(0.2_0_0)] p-0 gap-0">
        <DialogHeader className="p-6 border-b-4 border-border bg-card">
          <DialogTitle className="text-3xl font-black mono flex items-center gap-3">
            {editingUser ? <KeyRound className="w-8 h-8 text-primary" /> : <Plus className="w-8 h-8 text-primary" />}
            {editingUser ? "EDITAR USUÁRIO" : "NOVO USUÁRIO"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <DialogBody className="p-6 space-y-6 bg-background scroll-pb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="font-black mono text-xs text-muted-foreground uppercase">Nome Completo</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="border-2 border-border font-bold"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-black mono text-xs text-muted-foreground uppercase">ID de Login / OpenID</Label>
                <Input
                  value={formData.loginId}
                  onChange={(e) => setFormData({ ...formData, loginId: e.target.value })}
                  required
                  disabled={!!editingUser}
                  className="border-2 border-border font-bold"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-black mono text-xs text-muted-foreground uppercase">E-mail</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="border-2 border-border font-bold"
                />
              </div>
              {!editingUser && (
                <div className="space-y-2">
                  <Label className="font-black mono text-xs text-muted-foreground uppercase">Senha Inicial</Label>
                  <Input
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    className="border-2 border-border font-bold"
                  />
                </div>
              )}
            </div>

            {isManager && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t-2 border-border pt-4">
                <div className="space-y-2">
                  <Label className="font-black mono text-xs text-muted-foreground uppercase">Papel (Role)</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(v) => setFormData({ ...formData, role: v, tenantId: v === "reseller" ? 0 : formData.tenantId })}
                  >
                    <SelectTrigger className="border-2 border-border font-bold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Administrador</SelectItem>
                      {isOwner && <SelectItem value="reseller">Revendedor</SelectItem>}
                    </SelectContent>
                  </Select>
                </div>
                {formData.role !== "reseller" && (
                  <div className="space-y-2">
                    <Label className="font-black mono text-xs text-muted-foreground uppercase">Cliente (Tenant)</Label>
                    <Select
                      value={String(formData.tenantId)}
                      onValueChange={(v) => setFormData({ ...formData, tenantId: Number(v) })}
                    >
                      <SelectTrigger className="border-2 border-border font-bold">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {tenants.map((t) => (
                          <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            {!isManager && !editingUser && groups.length > 0 && (
              <div className="space-y-2 border-t-2 border-border pt-4">
                <Label className="font-black mono text-xs text-muted-foreground uppercase">Grupo Inicial (Opcional)</Label>
                <Select
                  value={String(formData.groupId)}
                  onValueChange={(v) => setFormData({ ...formData, groupId: Number(v) })}
                >
                  <SelectTrigger className="border-2 border-border font-bold">
                    <SelectValue placeholder="Selecione um grupo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Nenhum</SelectItem>
                    {groups.map((g) => (
                      <SelectItem key={g.id} value={String(g.id)}>{g.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {!isManager && editingUser && (
              <div className="border-4 border-border p-4 bg-card space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <Label className="font-black mono text-sm uppercase whitespace-normal break-words">Comunicado Persistente</Label>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase whitespace-normal break-words">Exibir aviso fixo no app deste usuário</p>
                  </div>
                  <Switch
                    className="shrink-0"
                    checked={formData.announcementEnabled}
                    onCheckedChange={(v) => setFormData({ ...formData, announcementEnabled: v })}
                  />
                </div>
                {formData.announcementEnabled && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                    <SimpleRichTextEditor
                      value={formData.announcementBody}
                      onChange={(v) => setFormData({ ...formData, announcementBody: v })}
                      placeholder="Escreva o comunicado aqui..."
                    />
                  </div>
                )}
              </div>
            )}
          </DialogBody>

          <DialogFooterSticky className="p-6 border-t-4 border-border bg-card">
            <div className="flex w-full flex-col sm:flex-row gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="w-full sm:flex-1 border-4 border-border font-black mono text-base sm:text-lg min-h-14 h-auto py-3 whitespace-normal break-words hover:bg-muted"
              >
                CANCELAR
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full sm:flex-1 border-4 border-border font-black mono text-base sm:text-lg min-h-14 h-auto py-3 whitespace-normal break-words shadow-[4px_4px_0_0_oklch(0.2_0_0)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
              >
                {isLoading ? "PROCESSANDO..." : editingUser ? "SALVAR ALTERAÇÕES" : "CRIAR USUÁRIO"}
              </Button>
            </div>
          </DialogFooterSticky>
        </form>
      </DialogContentScrollable>
    </Dialog>
  );
}
