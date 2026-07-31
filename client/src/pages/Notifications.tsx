import React, { useState, useMemo, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, Search } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// Componentes Refatorados
import { MessageComposer } from "@/components/MessageComposer";
import { NotificationCleanup } from "@/components/notifications/NotificationCleanup";
import { NotificationThreadList } from "@/components/notifications/NotificationThreadList";
import { NotificationThreadDetail } from "@/components/notifications/NotificationThreadDetail";

function asArray<T = any>(val: any): T[] {
  if (!val) return [];
  if (Array.isArray(val)) return val as T[];
  if (typeof val === "object" && Array.isArray((val as any).data))
    return (val as any).data as T[];
  return [];
}

const FEEDBACK_META: Record<string, { label: string; icon: string }> = {
  generic: { label: "Ciente", icon: "✅" },
  confirm: { label: "Confirmar", icon: "👍" },
  cancel: { label: "Cancelar", icon: "👎" },
  help: { label: "Ajuda", icon: "🆘" },
};

export default function Notifications() {
  const { userData, isOwner } = useAuth();
  const utils = trpc.useUtils();

  // Estados principais
  const [composerOpen, setComposerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedThreadKey, setSelectedThreadKey] = useState<string | null>(null);
  const [mobileMode, setMobileMode] = useState<"list" | "detail">("list");
  const [isMobile, setIsMobile] = useState(false);
  const [ownerTenantId, setOwnerTenantId] = useState<string>("");

  const tenantIdNum = isOwner ? (ownerTenantId ? Number(ownerTenantId) : null) : Number(userData?.tenantId);

  // Responsividade
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Queries
  const listQuery = trpc.notifications.list.useQuery(
    { limit: 500, tenantId: isOwner ? (tenantIdNum ?? undefined) : undefined },
    { enabled: Boolean(userData), refetchOnWindowFocus: false }
  );

  const tenantsQuery = trpc.superadmin.listTenants.useQuery(undefined, {
    enabled: isOwner,
  });

  // Agrupamento de threads
  const threads = useMemo(() => {
    const notifications = asArray(listQuery.data?.data);
    const map = new Map<string, any>();

    notifications.forEach((n: any) => {
      const type = n.targetType === "groups" ? "group" : n.targetType === "all" ? "campaign" : "user";
      // Uma thread representa exatamente o mesmo conjunto de destinatários.
      // Ordenar os IDs evita colisões do antigo uso de apenas targetIds[0].
      const targetIds = asArray<number>(n.targetIds)
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id))
        .sort((a, b) => a - b);
      const targetKey = n.targetType === "all"
        ? "global"
        : targetIds.length > 0
          ? targetIds.join(",")
          : `notification-${n.id}`;
      const key = `${type}-${targetKey}`;

      if (!map.has(key)) {
        map.set(key, {
          key,
          type,
          title: n.title || "Sem título",
          subtitle: n.targetType === "all" ? "Todos os usuários" : "",
          items: [],
          read: 0,
          delivered: 0,
          failed: 0,
          images: 0,
          videos: 0,
          files: 0,
          lastAt: n.createdAt,
          lastTitle: n.title,
          lastBody: n.content,
        });
      }

      const thread = map.get(key);
      thread.items.push(n);
      thread.read += Number(n.read || 0);
      thread.delivered += Number(n.delivered || 0);
      thread.failed += Number(n.failed || 0);

      const media = asArray(n.attachments || n.media);
      media.forEach((m: any) => {
        const mime = (m.mimeType || m.mime || "").toLowerCase();
        if (mime.startsWith("image/")) thread.images++;
        else if (mime.startsWith("video/")) thread.videos++;
        else thread.files++;
      });

      if (new Date(n.createdAt) > new Date(thread.lastAt)) {
        thread.lastAt = n.createdAt;
        thread.lastTitle = n.title;
        thread.lastBody = n.content;
      }
    });

    const threadList = Array.from(map.values()).sort(
      (a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime()
    );

    if (!searchTerm.trim()) return threadList;

    const q = searchTerm.toLowerCase();
    return threadList.filter((t) => {
      const hay = [t.title, t.subtitle, t.lastTitle, t.lastBody].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [listQuery.data, searchTerm]);

  const selectedThread = useMemo(() => 
    threads.find((t) => t.key === selectedThreadKey), 
  [threads, selectedThreadKey]);

  // Queries detalhadas para a thread selecionada
  const selectedPrimaryNotificationId = selectedThread?.items[0]?.id;
  const selectedNotificationIds = useMemo(() => 
    selectedThread?.items.map((n: any) => Number(n.id)) || [], 
  [selectedThread]);

  const deliveryMapQuery = trpc.notifications.getDeliveryMap.useQuery(
    { notificationId: selectedPrimaryNotificationId ?? 0 },
    { enabled: Boolean(selectedPrimaryNotificationId), refetchOnWindowFocus: false }
  );

  const feedbackQuery = trpc.notifications.getFeedbackSummaryBatch.useQuery(
    { notificationIds: selectedNotificationIds },
    { enabled: selectedNotificationIds.length > 0, refetchOnWindowFocus: false }
  );

  const respondersQuery = trpc.notifications.getRespondersBatch.useQuery(
    { notificationIds: selectedNotificationIds, limit: 50 },
    { enabled: selectedNotificationIds.length > 0, refetchOnWindowFocus: false }
  );

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-4xl font-black mono text-foreground uppercase">Mensagens</h1>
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
                  {asArray(tenantsQuery.data).map((t: any) => (
                    <option key={t.id} value={String(t.id)}>{t.name}</option>
                  ))}
                </select>
              </div>
            )}
            
            <NotificationCleanup tenantId={tenantIdNum} />

            <Button 
              className="gap-2 border-4 border-border font-black mono text-lg h-12 shadow-[4px_4px_0_0_oklch(0.2_0_0)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all"
              onClick={() => setComposerOpen(true)}
            >
              <Send className="w-5 h-5" /> ENVIAR MENSAGEM
            </Button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Buscar por título, conteúdo ou destinatário..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-12 h-14 border-4 border-border bg-card text-lg font-bold shadow-[4px_4px_0_0_oklch(0.2_0_0)]"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-[380px_1fr] border-4 border-border bg-card shadow-[8px_8px_0_0_oklch(0.2_0_0)] overflow-hidden min-h-[600px]">
          {/* Sidebar: Threads List */}
          <NotificationThreadList
            threads={threads}
            selectedThreadKey={selectedThreadKey}
            onSelect={(key) => {
              setSelectedThreadKey(key);
              if (isMobile) setMobileMode("detail");
            }}
            className={["border-r-4 border-border", isMobile && mobileMode === "detail" ? "hidden" : "block"].join(" ")}
          />

          {/* Main: Thread Detail */}
          <div className={[isMobile && mobileMode === "list" ? "hidden" : "block"].join(" ")}>
            <NotificationThreadDetail
              thread={selectedThread}
              isMobile={isMobile}
              onBack={() => setMobileMode("list")}
              deliveryMapData={deliveryMapQuery.data}
              feedbackData={feedbackQuery.data}
              respondersData={respondersQuery.data}
              feedbackMeta={FEEDBACK_META}
              notificationsList={asArray(listQuery.data?.data)}
            />
          </div>
        </div>
      </div>

      {/* Message Composer Modal */}
      <MessageComposer
        open={composerOpen}
        onOpenChange={setComposerOpen}
        tenantId={tenantIdNum}
        onSuccess={() => utils.notifications.list.invalidate()}
      />
    </DashboardLayout>
  );
}
