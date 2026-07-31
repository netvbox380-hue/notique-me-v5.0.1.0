import React, { useState, useMemo, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Clock, RefreshCw, Pencil, Pause, Play, Trash2, Users, Calendar, Search } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { MessageComposer } from "@/components/MessageComposer";
import { ScheduleTimeline } from "@/components/notifications/ScheduleTimeline";
import { formatDateTimeBR } from "@/components/notifications/utils";

export default function SchedulePage() {
  const { isOwner, userData } = useAuth();
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<any>(null);
  const [timelineScheduleId, setTimelineScheduleId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [ownerTenantId, setOwnerTenantId] = useState<string>("");

  const utils = trpc.useUtils();
  const tenantIdNum = isOwner ? (ownerTenantId ? Number(ownerTenantId) : null) : null;

  const tenantsQuery = trpc.superadmin.listTenants.useQuery(undefined, {
    enabled: isOwner,
  });

  const listSchedules = trpc.schedules.list.useQuery(
    isOwner ? { limit: 100, tenantId: tenantIdNum ?? undefined } : { limit: 100 },
    { refetchInterval: 30000 }
  );

  const deleteSchedule = trpc.schedules.delete.useMutation({
    onSuccess: () => {
      toast.success("Agendamento removido");
      listSchedules.refetch();
    },
    onError: () => toast.error("Erro ao remover"),
  });

  const toggleSchedule = trpc.schedules.toggle.useMutation({
    onSuccess: () => listSchedules.refetch(),
    onError: () => toast.error("Erro ao alterar status"),
  });

  const timelineQuery = trpc.schedules.timeline.useQuery(
    timelineScheduleId ? (isOwner ? { id: timelineScheduleId, tenantId: tenantIdNum ?? undefined } : { id: timelineScheduleId }) : undefined as any,
    { enabled: Boolean(timelineScheduleId) }
  );

  const schedules = useMemo(() => {
    const raw = (listSchedules.data?.data || []) as any[];
    if (!searchTerm.trim()) return raw;
    const q = searchTerm.toLowerCase();
    return raw.filter(s => 
      [s.title, s.content].join(" ").toLowerCase().includes(q)
    );
  }, [listSchedules.data, searchTerm]);

  const stats = useMemo(() => ({
    total: schedules.length,
    active: schedules.filter(s => s.isActive).length,
    waiting: schedules.filter(s => s.isActive && !s.lastRunStatus).length,
    success: schedules.filter(s => s.lastRunStatus === "sent").length,
    failed: schedules.filter(s => ["failed", "partial"].includes(s.lastRunStatus)).length,
  }), [schedules]);

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-4xl font-black mono text-foreground uppercase">Agendamentos</h1>
            <div className="h-1.5 w-24 bg-primary"></div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isOwner && (
              <div className="w-full sm:w-64">
                <select
                  value={ownerTenantId}
                  onChange={(e) => setOwnerTenantId(e.target.value)}
                  className="w-full h-10 border-4 border-border bg-card px-3 font-bold mono text-xs uppercase focus:ring-0"
                >
                  <option value="">Selecionar Cliente (Tenant)</option>
                  {Array.isArray(tenantsQuery.data) && tenantsQuery.data.map((t: any) => (
                    <option key={t.id} value={String(t.id)}>{t.name}</option>
                  ))}
                </select>
              </div>
            )}
            
            <Button 
              className="gap-2 border-4 border-border font-black mono text-lg h-12 shadow-[4px_4px_0_0_oklch(0.2_0_0)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all"
              onClick={() => {
                setEditingSchedule(null);
                setComposerOpen(true);
              }}
            >
              <Plus className="w-5 h-5" /> NOVO AGENDAMENTO
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: "Total", val: stats.total, color: "text-foreground" },
            { label: "Ativos", val: stats.active, color: "text-emerald-400" },
            { label: "Aguardando", val: stats.waiting, color: "text-amber-300" },
            { label: "Concluídos", val: stats.success, color: "text-primary" },
            { label: "Com Alerta", val: stats.failed, color: "text-red-400" },
          ].map(s => (
            <div key={s.label} className="border-4 border-border p-4 bg-card shadow-[4px_4px_0_0_oklch(0.2_0_0)]">
              <div className="text-[10px] font-black mono text-muted-foreground uppercase">{s.label}</div>
              <div className={`text-2xl font-black mono mt-1 ${s.color}`}>{s.val}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Buscar agendamento por título ou conteúdo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-12 h-14 border-4 border-border bg-card text-lg font-bold shadow-[4px_4px_0_0_oklch(0.2_0_0)]"
          />
        </div>

        {/* List */}
        <div className="space-y-4">
          {schedules.length === 0 ? (
            <div className="border-4 border-dashed border-border p-12 text-center text-muted-foreground font-black mono uppercase">
              Nenhum agendamento encontrado.
            </div>
          ) : (
            schedules.map((s) => (
              <div key={s.id} className="border-4 border-border bg-card p-6 shadow-[8px_8px_0_0_oklch(0.2_0_0)] flex flex-col md:flex-row gap-6">
                <div className="flex-1 min-w-0 space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-secondary border-4 border-border shrink-0">
                      <Clock className="w-8 h-8" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xl font-black mono uppercase truncate">{s.title}</h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                        <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                          <Calendar className="w-3 h-3"/> {formatDateTimeBR(s.scheduledFor)}
                        </span>
                        {s.recurrence !== 'none' && (
                          <span className="flex items-center gap-1 text-xs font-black mono text-primary uppercase">
                            <RefreshCw className="w-3 h-3"/> {s.recurrence}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border-2 border-border p-3 bg-muted/20 space-y-2">
                      <div className="text-[10px] font-black mono text-muted-foreground uppercase">Destinatários</div>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary" />
                        <span className="text-xs font-bold uppercase">
                          {s.targetType === 'all' ? 'Todos os usuários' : 
                           s.targetType === 'groups' ? `${s.targetIds?.length || 0} Grupos` : 
                           `${s.targetIds?.length || 0} Usuários específicos`}
                        </span>
                      </div>
                    </div>

                    <div className="border-2 border-border p-3 bg-muted/20 space-y-2">
                      <div className="text-[10px] font-black mono text-muted-foreground uppercase">Última Execução</div>
                      <div className="text-xs font-bold uppercase">
                        {s.lastRunAt ? formatDateTimeBR(s.lastRunAt) : 'Ainda não executado'}
                      </div>
                      {s.lastRunStatus && (
                        <div className="flex gap-2 mt-1">
                          <span className="text-[9px] font-black mono text-emerald-400">OK: {Number(s.lastSuccessCount || 0)}</span>
                          <span className="text-[9px] font-black mono text-red-400">ERRO: {Number(s.lastFailureCount || 0)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-row md:flex-col gap-2 shrink-0 justify-end md:justify-start">
                  <div className="flex gap-2">
                    <Button
                      variant={s.isActive ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleSchedule.mutate({ id: s.id, isActive: !s.isActive, tenantId: tenantIdNum ?? undefined })}
                      className="border-2 border-border font-black mono text-[10px] uppercase h-9 px-4"
                    >
                      {s.isActive ? <Pause className="w-3 h-3 mr-1" /> : <Play className="w-3 h-3 mr-1" />}
                      {s.isActive ? "PAUSAR" : "ATIVAR"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setTimelineScheduleId(s.id)}
                      className="border-2 border-border font-black mono text-[10px] uppercase h-9 px-4"
                    >
                      Histórico
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingSchedule(s);
                        setComposerOpen(true);
                      }}
                      className="border-2 border-border font-black mono text-[10px] uppercase h-9 px-4 flex-1"
                    >
                      <Pencil className="w-3 h-3 mr-1" /> Editar
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => deleteSchedule.mutate({ id: s.id, tenantId: tenantIdNum ?? undefined })}
                      className="border-2 border-border font-black mono text-[10px] uppercase h-9 w-9 p-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <MessageComposer
        open={composerOpen}
        onOpenChange={setComposerOpen}
        initialData={editingSchedule}
        mode="schedule"
        tenantId={tenantIdNum}
        onSuccess={() => listSchedules.refetch()}
      />

      <ScheduleTimeline
        scheduleId={timelineScheduleId}
        onClose={() => setTimelineScheduleId(null)}
        timelineData={asArray(timelineQuery.data)}
        isLoading={timelineQuery.isLoading}
      />
    </DashboardLayout>
  );
}

function asArray(val: any): any[] {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (val.data && Array.isArray(val.data)) return val.data;
  return [];
}
