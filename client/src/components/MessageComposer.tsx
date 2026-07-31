import React, { useState, useMemo, useRef, useEffect } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FileUploader } from "@/components/FileUploader";
import MediaViewer from "@/components/MediaViewer";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  Send,
  Calendar,
  X,
  Search,
  BookOpen,
  CalendarClock,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";

interface MessageComposerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: any;
  onSuccess?: () => void;
  tenantId?: number | null;
  mode?: "send" | "schedule" | "both";
}

function asArray<T = any>(val: any): T[] {
  if (!val) return [];
  if (Array.isArray(val)) return val as T[];
  if (typeof val === "object" && Array.isArray((val as any).data))
    return (val as any).data as T[];
  return [];
}

export function MessageComposer({
  open,
  onOpenChange,
  initialData,
  onSuccess,
  tenantId: propTenantId,
  mode = "both",
}: MessageComposerProps) {
  const { isOwner, userData } = useAuth();
  const utils = trpc.useUtils();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [targetType, setTargetType] = useState<"all" | "users" | "groups">("all");
  const [targetIds, setTargetIds] = useState<number[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [sendMode, setSendMode] = useState<"now" | "schedule">("now");
  const [scheduledFor, setScheduledFor] = useState("");
  const [recurrence, setRecurrence] = useState<string>("none");
  const [priority, setPriority] = useState<string>("normal");
  const [messageFeedbackSegment, setMessageFeedbackSegment] = useState<string | undefined>(undefined);

  // UI state
  const [recipientPickerOpen, setRecipientPickerOpen] = useState(false);
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [schedulePanelOpen, setSchedulePanelOpen] = useState(false);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const recipientPickerRef = useRef<HTMLDivElement>(null);
  const templatePickerRef = useRef<HTMLDivElement>(null);
  const schedulePanelRef = useRef<HTMLElement>(null);
  const [targetSearch, setTargetSearch] = useState("");
  const [templateSearch, setTemplateSearch] = useState("");
  const [templateScope, setTemplateScope] = useState<"all" | "global" | "company" | "personal">("all");

  const tenantId = isOwner ? propTenantId : null;
  const ownerHasTenant = !isOwner || Boolean(tenantId);

  // Queries
  const marketingTemplatesQuery = trpc.marketing.list.useQuery(undefined, {
    enabled: open,
    refetchOnWindowFocus: false,
  });

  const usersQuery = trpc.tenant.listMyUsers.useQuery(undefined, {
    enabled: open && targetType === "users" && !isOwner,
  });

  const ownerUsersQuery = trpc.superadmin.listAdmins.useQuery(undefined, {
    enabled: open && targetType === "users" && isOwner && ownerHasTenant,
  });

  const groupsQuery = trpc.groups.list.useQuery(
    { limit: 200 },
    { enabled: open && targetType === "groups" && !isOwner }
  );

  const ownerGroupsQuery = trpc.superadmin.listGroupsByTenant.useQuery(
    { tenantId: tenantId ?? 0 },
    { enabled: open && targetType === "groups" && isOwner && ownerHasTenant }
  );

  const availableTargets = useMemo(() => {
    if (targetType === "users") {
      const arr = asArray(isOwner ? ownerUsersQuery.data : usersQuery.data);
      return isOwner && tenantId ? arr.filter((u: any) => Number(u.tenantId) === Number(tenantId)) : arr;
    }
    if (targetType === "groups") {
      const data = isOwner ? ownerGroupsQuery.data : groupsQuery.data;
      return asArray(isOwner ? data : (data as any)?.data);
    }
    return [];
  }, [targetType, usersQuery.data, ownerUsersQuery.data, groupsQuery.data, ownerGroupsQuery.data, isOwner, tenantId]);

  const filteredAvailableTargets = useMemo(() => {
    const q = targetSearch.trim().toLowerCase();
    if (!q) return availableTargets;
    return availableTargets.filter((t: any) => {
      const hay = [t?.name, t?.loginId, t?.email, t?.openId, t?.description, String(t?.id ?? "")].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [availableTargets, targetSearch]);

  const filteredMarketingTemplates = useMemo(() => {
    const term = templateSearch.trim().toLowerCase();
    return asArray(marketingTemplatesQuery.data).filter((template) => {
      const matchesScope = templateScope === "all" || template.scope === templateScope;
      const haystack = [template.title, template.body, template.category, template.segment]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return matchesScope && (!term || haystack.includes(term));
    });
  }, [marketingTemplatesQuery.data, templateScope, templateSearch]);

  const selectedTargetLabels = useMemo(() => {
    const selected = new Set(targetIds);
    return availableTargets
      .filter((item: any) => selected.has(Number(item.id)))
      .map((item: any) => ({
        id: Number(item.id),
        label: targetType === "groups"
          ? item.name || `Grupo #${item.id}`
          : item.name || item.loginId || `Usuário #${item.id}`,
      }));
  }, [availableTargets, targetIds, targetType]);

  // Mutations
  const sendMutation = trpc.notifications.send.useMutation({
    onSuccess: () => {
      toast.success("Mensagem enviada");
      resetAndClose();
      onSuccess?.();
    },
    onError: (err) => toast.error(err.message || "Falha ao enviar"),
  });

  const scheduleMutation = trpc.schedules.create.useMutation({
    onSuccess: () => {
      toast.success("Agendamento criado");
      resetAndClose();
      onSuccess?.();
    },
    onError: (err) => toast.error(err.message || "Falha ao agendar"),
  });

  const updateScheduleMutation = trpc.schedules.update.useMutation({
    onSuccess: () => {
      toast.success("Agendamento atualizado");
      resetAndClose();
      onSuccess?.();
    },
    onError: (err) => toast.error(err.message || "Falha ao atualizar"),
  });

  useEffect(() => {
    if (open && initialData) {
      setTitle(initialData.title || "");
      setContent(initialData.content || "");
      setTargetType(initialData.targetType || "all");
      setTargetIds(initialData.targetIds || []);
      setAttachments(initialData.attachments || []);
      setSendMode(initialData.scheduledFor ? "schedule" : "now");
      setScheduledFor(initialData.scheduledFor ? new Date(initialData.scheduledFor).toISOString().slice(0, 16) : "");
      setRecurrence(initialData.recurrence || "none");
      setPriority(initialData.priority || "normal");
      setMessageFeedbackSegment(initialData.feedbackSegment);
    } else if (open && !initialData) {
      resetFields();
    }
  }, [open, initialData]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (recipientPickerOpen && !recipientPickerRef.current?.contains(target)) {
        setRecipientPickerOpen(false);
      }
      if (templatePickerOpen && !templatePickerRef.current?.contains(target)) {
        setTemplatePickerOpen(false);
      }
      if (schedulePanelOpen && !schedulePanelRef.current?.contains(target)) {
        setSchedulePanelOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, recipientPickerOpen, templatePickerOpen, schedulePanelOpen]);

  function closeExpandablePanels() {
    setRecipientPickerOpen(false);
    setTemplatePickerOpen(false);
    setSchedulePanelOpen(false);
  }

  function resetFields() {
    setTitle("");
    setContent("");
    setTargetType("all");
    setTargetIds([]);
    setAttachments([]);
    setSendMode(mode === "schedule" ? "schedule" : "now");
    setScheduledFor("");
    setRecurrence("none");
    setPriority("normal");
    setMessageFeedbackSegment(undefined);
    setRecipientPickerOpen(false);
    setTemplatePickerOpen(false);
    setSchedulePanelOpen(false);
    setConfirmSendOpen(false);
  }

  function resetAndClose() {
    resetFields();
    onOpenChange(false);
  }

  function toggleId(id: number) {
    setTargetIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const canSubmit = title.trim() && content.trim() && (targetType === "all" || targetIds.length > 0) && (sendMode === "now" || scheduledFor);

  function handleSubmit() {
    if (!canSubmit) {
      if (!title.trim() || !content.trim()) toast.error("Preencha título e mensagem");
      else if (targetType !== "all" && targetIds.length === 0) toast.error("Selecione pelo menos um destino");
      else if (sendMode === "schedule" && !scheduledFor) toast.error("Escolha a data e a hora");
      return;
    }

    closeExpandablePanels();
    setConfirmSendOpen(true);
  }

  function confirmSubmit() {
    const payload: any = {
      tenantId: isOwner ? (tenantId ?? undefined) : undefined,
      title: title.trim(),
      content: content.trim(),
      targetType,
      targetIds: targetType === "all" ? [] : targetIds,
      attachmentFileKeys: attachments.map((a) => a.fileKey).filter(Boolean),
      feedbackSegment: messageFeedbackSegment,
    };

    setConfirmSendOpen(false);

    if (sendMode === "schedule") {
      payload.scheduledFor = new Date(scheduledFor);
      payload.recurrence = recurrence;
      payload.priority = priority;

      if (initialData?.id) {
        updateScheduleMutation.mutate({ id: initialData.id, ...payload });
      } else {
        scheduleMutation.mutate(payload);
      }
    } else {
      payload.audience = isOwner ? "admins" : "users";
      payload.imageUrl = attachments[0]?.fileKey || attachments[0]?.url || undefined;
      sendMutation.mutate(payload);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContentScrollable className="max-w-3xl p-0 gap-0 border-4 border-border shadow-[8px_8px_0_0_oklch(0.2_0_0)]">
        <DialogHeader className="p-6 border-b-4 border-border bg-card">
          <DialogTitle className="text-3xl font-black mono flex items-center gap-3">
            <Send className="w-8 h-8 text-primary" />
            {initialData ? "EDITAR MENSAGEM" : "NOVA MENSAGEM"}
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="p-6 space-y-8 bg-background">
          {/* Destinatários */}
          <section ref={recipientPickerRef} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <Label className="text-lg font-bold mono whitespace-normal break-words">1. PARA QUEM?</Label>
              {targetType !== "all" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="border-2 border-border font-bold"
                  onClick={() => {
                    setRecipientPickerOpen(!recipientPickerOpen);
                    setTemplatePickerOpen(false);
                    setSchedulePanelOpen(false);
                  }}
                >
                  {recipientPickerOpen ? "Fechar seleção" : "Selecionar destinos"}
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: "all", label: "Todos", sub: "Toda a base" },
                { id: "groups", label: "Grupos", sub: "Segmentos" },
                { id: "users", label: "Usuários", sub: "Pessoas" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTargetType(t.id as any);
                    setTemplatePickerOpen(false);
                    setSchedulePanelOpen(false);
                    setRecipientPickerOpen(t.id !== "all");
                  }}
                  className={`p-4 text-left border-4 transition-all ${
                    targetType === t.id
                      ? "border-primary bg-primary/10 shadow-[4px_4px_0_0_oklch(0.55_0.22_25)]"
                      : "border-border bg-card hover:bg-muted/50"
                  }`}
                >
                  <div className="font-black mono text-lg">{t.label.toUpperCase()}</div>
                  <div className="text-xs text-muted-foreground font-bold">{t.sub}</div>
                </button>
              ))}
            </div>

            {recipientPickerOpen && targetType !== "all" && (
              <div className="border-4 border-border p-4 bg-card space-y-4 animate-in fade-in slide-in-from-top-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder={`Buscar ${targetType === "groups" ? "grupos" : "usuários"}...`}
                    value={targetSearch}
                    onChange={(e) => setTargetSearch(e.target.value)}
                    className="pl-10 border-2 border-border font-bold"
                  />
                </div>
                <div className="max-h-60 overflow-y-auto border-2 border-border p-2 space-y-1 bg-background">
                  {filteredAvailableTargets.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground font-bold">Nenhum resultado encontrado.</div>
                  ) : (
                    filteredAvailableTargets.map((item: any) => (
                      <label
                        key={item.id}
                        className="flex items-center gap-3 p-2 hover:bg-muted/50 cursor-pointer rounded-sm"
                      >
                        <Checkbox
                          checked={targetIds.includes(Number(item.id))}
                          onCheckedChange={() => toggleId(Number(item.id))}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold whitespace-normal break-words [overflow-wrap:anywhere]">{item.name || item.loginId || item.openId}</div>
                          {item.email && <div className="text-xs text-muted-foreground whitespace-normal break-all">{item.email}</div>}
                        </div>
                      </label>
                    ))
                  )}
                </div>
                <div className="text-xs font-black mono text-primary">
                  {targetIds.length} SELECIONADO(S)
                </div>
              </div>
            )}

            {targetIds.length > 0 && !recipientPickerOpen && (
              <div className="flex flex-wrap gap-2">
                {selectedTargetLabels.slice(0, 10).map((t) => (
                  <Badge key={t.id} variant="secondary" className="border-2 border-border font-bold px-3 py-1">
                    {t.label}
                    <X className="w-3 h-3 ml-2 cursor-pointer hover:text-primary" onClick={() => toggleId(t.id)} />
                  </Badge>
                ))}
                {selectedTargetLabels.length > 10 && (
                  <Badge variant="outline" className="border-2 border-border font-bold">
                    +{selectedTargetLabels.length - 10} mais
                  </Badge>
                )}
              </div>
            )}
          </section>

          {/* Conteúdo */}
          <section ref={templatePickerRef} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <Label className="text-lg font-bold mono whitespace-normal break-words">2. O QUE ENVIAR?</Label>
              <Button
                variant="outline"
                size="sm"
                className="border-2 border-border font-bold gap-2"
                onClick={() => {
                  setTemplatePickerOpen(!templatePickerOpen);
                  setRecipientPickerOpen(false);
                  setSchedulePanelOpen(false);
                }}
              >
                <BookOpen className="w-4 h-4" />
                {templatePickerOpen ? "Fechar biblioteca" : "Usar modelo"}
              </Button>
            </div>

            {templatePickerOpen && (
              <div className="border-4 border-border p-4 bg-card space-y-4 animate-in fade-in slide-in-from-top-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Buscar modelos..."
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    className="border-2 border-border font-bold"
                  />
                  <Select value={templateScope} onValueChange={(v: any) => setTemplateScope(v)}>
                    <SelectTrigger className="w-[140px] border-2 border-border font-bold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="global">Globais</SelectItem>
                      <SelectItem value="company">Empresa</SelectItem>
                      <SelectItem value="personal">Pessoais</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1">
                  {filteredMarketingTemplates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => {
                        setTitle(template.title || "");
                        setContent(template.body || "");
                        setMessageFeedbackSegment(template.segment);
                        setTemplatePickerOpen(false);
                        toast.success("Modelo aplicado");
                      }}
                      className="p-3 text-left border-2 border-border bg-background hover:border-primary transition-colors"
                    >
                      <div className="text-sm font-black whitespace-normal break-words [overflow-wrap:anywhere]">{template.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1 mt-1">{template.body}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="font-bold mono text-xs text-muted-foreground uppercase">Título da Mensagem</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onFocus={closeExpandablePanels}
                  placeholder="Ex: Comunicado Importante"
                  className="border-2 border-border font-bold text-lg"
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <Label className="font-bold mono text-xs text-muted-foreground uppercase">Mensagem Principal</Label>
                  <span className="text-[10px] font-black mono text-muted-foreground">{content.length}/2000</span>
                </div>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onFocus={closeExpandablePanels}
                  placeholder="Escreva sua mensagem aqui..."
                  className="min-h-[160px] border-2 border-border font-medium leading-relaxed"
                  maxLength={2000}
                />
              </div>
            </div>
          </section>

          {/* Anexos */}
          <section className="space-y-4" onPointerDown={closeExpandablePanels}>
            <Label className="text-lg font-bold mono whitespace-normal break-words">3. ANEXOS (OPCIONAL)</Label>
            <FileUploader
              tenantId={tenantId ?? undefined}
              maxFiles={20}
              autoUpload
              onUploadComplete={(fileId, url, fileKey) => {
                setAttachments((prev) => [...prev, { fileId, url, fileKey }]);
                toast.success("Arquivo anexado");
              }}
            />
            {attachments.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {attachments.map((file, idx) => (
                  <div key={idx} className="relative group border-2 border-border p-2 bg-card">
                    <MediaViewer url={file.fileKey || file.url} className="aspect-square object-cover" />
                    <button
                      onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 border-2 border-border shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Quando Enviar */}
          {(mode === "schedule" || mode === "both") && (
            <section ref={schedulePanelRef} className="space-y-4 border-t-4 border-border pt-6">
              <button
                type="button"
                className="w-full flex items-center justify-between gap-3 text-left"
                onClick={() => {
                  setSchedulePanelOpen((current) => !current);
                  setRecipientPickerOpen(false);
                  setTemplatePickerOpen(false);
                }}
              >
                <Label className="text-lg font-bold mono whitespace-normal break-words cursor-pointer">4. QUANDO ENVIAR?</Label>
                <ChevronRight className={`w-5 h-5 shrink-0 transition-transform ${schedulePanelOpen ? "rotate-90" : ""}`} />
              </button>
              
              {schedulePanelOpen && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {mode === "both" && (
                  <div className="space-y-2">
                    <Label className="font-bold mono text-xs text-muted-foreground uppercase">Modo de Envio</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant={sendMode === "now" ? "default" : "outline"}
                        className={`border-2 border-border font-bold ${sendMode === "now" ? "shadow-[2px_2px_0_0_oklch(0.2_0_0)]" : ""}`}
                        onClick={() => setSendMode("now")}
                      >
                        Agora
                      </Button>
                      <Button
                        variant={sendMode === "schedule" ? "default" : "outline"}
                        className={`border-2 border-border font-bold ${sendMode === "schedule" ? "shadow-[2px_2px_0_0_oklch(0.2_0_0)]" : ""}`}
                        onClick={() => setSendMode("schedule")}
                      >
                        Agendar
                      </Button>
                    </div>
                  </div>
                )}

                {(sendMode === "schedule" || mode === "schedule") && (
                  <>
                    <div className="space-y-2">
                      <Label className="font-bold mono text-xs text-muted-foreground uppercase">Data e Hora</Label>
                      <Input
                        type="datetime-local"
                        value={scheduledFor}
                        onChange={(e) => setScheduledFor(e.target.value)}
                        className="border-2 border-border font-bold"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold mono text-xs text-muted-foreground uppercase">Repetição</Label>
                      <Select value={recurrence} onValueChange={setRecurrence}>
                        <SelectTrigger className="border-2 border-border font-bold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Uma vez</SelectItem>
                          <SelectItem value="hourly">A cada hora</SelectItem>
                          <SelectItem value="daily">Diariamente</SelectItem>
                          <SelectItem value="weekly">Semanalmente</SelectItem>
                          <SelectItem value="monthly">Mensalmente</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold mono text-xs text-muted-foreground uppercase">Prioridade</Label>
                      <Select value={priority} onValueChange={setPriority}>
                        <SelectTrigger className="border-2 border-border font-bold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="important">Importante</SelectItem>
                          <SelectItem value="urgent">Urgente</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}
              </div>
              )}
            </section>
          )}
        </DialogBody>

        <DialogFooterSticky className="p-6 border-t-4 border-border bg-card">
          <div className="flex w-full gap-4">
            <Button
              variant="outline"
              onClick={resetAndClose}
              className="flex-1 border-4 border-border font-black mono text-lg h-14 hover:bg-muted"
            >
              CANCELAR
            </Button>
            <Button
              disabled={!canSubmit || sendMutation.isPending || scheduleMutation.isPending || updateScheduleMutation.isPending}
              onClick={handleSubmit}
              className="flex-1 border-4 border-border font-black mono text-lg h-14 shadow-[4px_4px_0_0_oklch(0.2_0_0)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
            >
              {sendMutation.isPending || scheduleMutation.isPending || updateScheduleMutation.isPending ? (
                "PROCESSANDO..."
              ) : sendMode === "schedule" ? (
                <>
                  <CalendarClock className="w-6 h-6 mr-2" />
                  {initialData ? "ATUALIZAR" : "AGENDAR"}
                </>
              ) : (
                <>
                  <Send className="w-6 h-6 mr-2" />
                  ENVIAR AGORA
                </>
              )}
            </Button>
          </div>
        </DialogFooterSticky>
      </DialogContentScrollable>

      <AlertDialog open={confirmSendOpen} onOpenChange={setConfirmSendOpen}>
        <AlertDialogContent className="border-4 border-border shadow-[8px_8px_0_0_oklch(0.2_0_0)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-black mono text-xl uppercase break-words">
              {sendMode === "schedule" ? "Confirmar agendamento" : "Confirmar envio"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-left">
                <div className="border-2 border-border bg-card p-3 space-y-1">
                  <p className="font-black break-words [overflow-wrap:anywhere]">{title}</p>
                  <p className="text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{content}</p>
                </div>
                <p><strong>Destinatários:</strong> {targetType === "all" ? "Todos" : `${targetIds.length} selecionado(s)`}</p>
                <p><strong>Anexos:</strong> {attachments.length}</p>
                {sendMode === "schedule" && scheduledFor && (
                  <p><strong>Data:</strong> {new Date(scheduledFor).toLocaleString("pt-BR")}</p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-2 border-border font-black mono">VOLTAR</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmSubmit}
              className="border-2 border-border font-black mono shadow-[3px_3px_0_0_oklch(0.2_0_0)]"
            >
              {sendMode === "schedule" ? "CONFIRMAR AGENDAMENTO" : "CONFIRMAR ENVIO"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
