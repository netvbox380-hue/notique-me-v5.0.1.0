import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import MediaViewer from "@/components/MediaViewer";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContentScrollable,
  DialogHeader,
  DialogTitle,
  DialogBody,
} from "@/components/ui/dialog";
import {
  Settings,
  RefreshCcw,
  Wifi,
  UserPlus,
  MessageCircle,
} from "lucide-react";
import InstallAppButton from "@/components/InstallAppButton";
import AnnouncementCard from "@/components/AnnouncementCard";
import { primeNotificationAudio, playNewMessageSound } from "@/lib/notifySound";
import {
  loadPushPreferences,
  savePushPreferences,
  toWhatsAppUrl,
  type PushPreferences,
} from "@/lib/user-notifications";

// Componentes Refatorados
import { UserNotificationCard } from "@/components/user-notifications/UserNotificationCard";
import { UserNotificationSettings } from "@/components/user-notifications/UserNotificationSettings";

const LEGACY_FEEDBACK_OPTIONS = [
  { key: "liked", emoji: "👍", label: "Gostei" },
  { key: "disliked", emoji: "👎", label: "Não gostei" },
  { key: "renew", emoji: "🔁", label: "Vou renovar" },
  { key: "no_renew", emoji: "⛔", label: "Não vou renovar" },
  { key: "problem", emoji: "⚠️", label: "Tive problema" },
];

export default function UserNotifications() {
  const utils = trpc.useUtils();
  const { logout } = useAuth();

  // ===== Estados Principais =====
  const [filter, setFilter] = useState<"unread" | "all">("unread");
  const [pushPrefs, setPushPrefs] = useState<PushPreferences>(() => loadPushPreferences());
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const [attachmentsNotificationId, setAttachmentsNotificationId] = useState<number | null>(null);
  const [attachmentsTitle, setAttachmentsTitle] = useState("Anexos");
  const [isMediaPlaying, setIsMediaPlaying] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastAlertTsRef = useRef<number>(0);
  const pendingRefreshRef = useRef(false);

  // ===== Queries =====
  const subscription = trpc.tenant.getSubscription.useQuery(undefined, { refetchOnWindowFocus: false });
  const myAnnouncement = trpc.tenant.myAnnouncement.useQuery(undefined, { staleTime: 60000, refetchOnWindowFocus: false });
  
  const inbox = trpc.notifications.inboxList.useQuery(
    { limit: 50, offset: 0 },
    {
      refetchInterval: isMediaPlaying || document.visibilityState !== "visible" ? false : 15000,
      staleTime: 2000,
    }
  );

  const inboxCountQuery = trpc.notifications.inboxCount.useQuery(undefined, {
    refetchInterval: isMediaPlaying || document.visibilityState !== "visible" ? false : 15000,
    staleTime: 2000,
  });

  const attachmentsQuery = trpc.files.listByNotificationId.useQuery(
    { notificationId: attachmentsNotificationId ?? 0 },
    { enabled: attachmentsOpen && Boolean(attachmentsNotificationId), refetchOnWindowFocus: false }
  );

  // ===== Mutations =====
  const markAsRead = trpc.notifications.markAsRead.useMutation({
    onSuccess: async () => {
      await utils.notifications.inboxList.invalidate();
      await utils.notifications.inboxCount.invalidate();
    },
  });

  const markAllAsRead = trpc.notifications.markAllAsRead.useMutation({
    onSuccess: async () => {
      await utils.notifications.inboxList.invalidate();
      await utils.notifications.inboxCount.invalidate();
      toast.success("Todas as mensagens marcadas como lidas.");
    },
  });

  const setFeedback = trpc.notifications.setFeedback.useMutation({
    onSuccess: async () => {
      await utils.notifications.inboxList.invalidate();
      toast.success("Resposta enviada.");
    },
  });

  const clearAll = trpc.notifications.clearAll.useMutation({
    onSuccess: async () => {
      await utils.notifications.inboxList.invalidate();
      await utils.notifications.inboxCount.invalidate();
      toast("Histórico limpo ✅");
    },
  });

  const createReferral = trpc.referrals.createInvite.useMutation({
    onSuccess: async (data) => {
      const text = `Acesse o Notifique-me:\n\nAndroid: ${data.playStoreUrl}\niPhone/Web: ${data.inviteUrl}`;
      if (navigator.share) await navigator.share({ title: "Convite", text });
      else { await navigator.clipboard.writeText(text); toast.success("Convite copiado!"); }
    },
  });

  // ===== Lógica de Auto-Read (Intersection Observer) =====
  const observerRef = useRef<IntersectionObserver | null>(null);
  const visibilityTimersRef = useRef<Map<number, any>>(new Map());

  useEffect(() => {
    if (typeof IntersectionObserver !== "undefined") {
      observerRef.current = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const id = Number((entry.target as HTMLElement).dataset.deliveryId);
          if (!id) return;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            if (!visibilityTimersRef.current.has(id)) {
              const timer = setTimeout(() => {
                const item = inbox.data?.data?.find((it: any) => Number(it.deliveryId) === id);
                if (item && !item.isRead) markAsRead.mutate({ deliveryId: id });
                visibilityTimersRef.current.delete(id);
              }, 1000);
              visibilityTimersRef.current.set(id, timer);
            }
          } else {
            const timer = visibilityTimersRef.current.get(id);
            if (timer) { clearTimeout(timer); visibilityTimersRef.current.delete(id); }
          }
        });
      }, { threshold: 0.6 });
    }
    return () => observerRef.current?.disconnect();
  }, [inbox.data]);

  // ===== Memoized Data =====
  const items = useMemo(() => inbox.data?.data || [], [inbox.data]);
  const unreadCount = inboxCountQuery.data?.count ?? items.filter((it: any) => !it.isRead).length;

  const stableUnreadIdsRef = useRef<Set<number>>(new Set());
  const [stableVersion, setStableVersion] = useState(0);

  useEffect(() => {
    if (filter === "unread") {
      stableUnreadIdsRef.current = new Set(items.filter((it: any) => !it.isRead).map((it: any) => Number(it.deliveryId)));
      setStableVersion(v => v + 1);
    }
  }, [filter, items.length === 0]); // Re-sync only when entering tab or list is cleared

  const visibleItems = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((it: any) => !it.isRead || stableUnreadIdsRef.current.has(Number(it.deliveryId)));
  }, [items, filter, stableVersion]);

  const brandName = subscription.data?.branding?.brandName || subscription.data?.name || "Notifique-me";
  const supportUrl = toWhatsAppUrl(subscription.data?.branding?.supportPhone || "", "Olá! Preciso de ajuda.");

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden font-sans">
      {/* Top Bar */}
      <header className="shrink-0 border-b-4 border-border bg-card p-4 sm:p-6 flex items-center justify-between shadow-[0_4px_0_0_oklch(0.2_0_0)] z-20">
        <div className="flex items-center gap-3">
          {subscription.data?.branding?.brandLogoUrl ? (
            <img src={subscription.data.branding.brandLogoUrl} alt="Logo" className="h-10 w-10 border-2 border-border object-contain bg-white" />
          ) : (
            <div className="h-10 w-10 border-4 border-border bg-primary flex items-center justify-center font-black mono text-xl">N</div>
          )}
          <h1 className="text-2xl font-black mono uppercase truncate max-w-[180px] sm:max-w-xs">{brandName}</h1>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setPrefsOpen(true)} className="border-2 border-border h-10 w-10 shadow-[2px_2px_0_0_oklch(0.2_0_0)]">
            <Settings className="w-5 h-5" />
          </Button>
          <InstallAppButton />
        </div>
      </header>

      {/* Main Content Area */}
      <main ref={containerRef} className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 custom-scrollbar bg-background">
        {/* Connectivity Status */}
        {inbox.isError && (
          <div className="border-4 border-destructive bg-destructive/10 p-4 flex items-center gap-3 animate-in fade-in">
            <Wifi className="w-6 h-6 text-destructive animate-pulse" />
            <div className="text-xs font-black mono uppercase text-destructive">Erro de conexão. Tentando reconectar...</div>
          </div>
        )}

        {/* Announcement */}
        {myAnnouncement.data && <AnnouncementCard data={myAnnouncement.data} />}

        {/* Filters */}
        <div className="flex gap-2 sticky top-0 z-10 bg-background/80 backdrop-blur-md py-2">
          <button
            onClick={() => setFilter("unread")}
            className={`flex-1 py-3 border-4 font-black mono text-xs uppercase transition-all ${
              filter === "unread" ? "border-primary bg-primary/10 shadow-[4px_4px_0_0_oklch(0.55_0.22_25)]" : "border-border bg-card"
            }`}
          >
            Não Lidas {unreadCount > 0 && <span className="ml-1 text-primary">({unreadCount})</span>}
          </button>
          <button
            onClick={() => setFilter("all")}
            className={`flex-1 py-3 border-4 font-black mono text-xs uppercase transition-all ${
              filter === "all" ? "border-primary bg-primary/10 shadow-[4px_4px_0_0_oklch(0.55_0.22_25)]" : "border-border bg-card"
            }`}
          >
            Todas
          </button>
        </div>

        {/* Messages List */}
        <div className="space-y-6 pb-24">
          {visibleItems.map((item) => (
            <UserNotificationCard
              key={item.deliveryId}
              item={item}
              feedbackOptions={(() => {
                const opts = Array.isArray(item.feedbackOptions) ? item.feedbackOptions : [];
                return opts.length ? opts : LEGACY_FEEDBACK_OPTIONS;
              })()}
              onSetFeedback={(id, f) => setFeedback.mutate({ deliveryId: id, feedback: f })}
              onOpenAttachments={(id, title) => {
                setAttachmentsNotificationId(id);
                setAttachmentsTitle(title);
                setAttachmentsOpen(true);
              }}
              registerNode={(el) => el && observerRef.current?.observe(el)}
            />
          ))}

          {visibleItems.length === 0 && !inbox.isLoading && (
            <div className="py-20 text-center space-y-4 border-4 border-dashed border-border bg-muted/5">
              <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto opacity-20" />
              <p className="text-sm font-black mono text-muted-foreground uppercase italic">Nenhuma mensagem por aqui.</p>
            </div>
          )}

          {inbox.isLoading && (
            <div className="space-y-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-48 border-4 border-border bg-card animate-pulse" />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Floating Action Bar */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 z-30 w-[90%] max-w-md">
        <Button
          onClick={() => createReferral.mutate()}
          className="flex-1 border-4 border-border font-black mono text-sm h-14 shadow-[4px_4px_0_0_oklch(0.2_0_0)] bg-emerald-500 hover:bg-emerald-600"
        >
          <UserPlus className="w-5 h-5 mr-2" /> CONVIDAR
        </Button>
        <a href={supportUrl} target="_blank" rel="noreferrer" className="flex-1">
          <Button className="w-full border-4 border-border font-black mono text-sm h-14 shadow-[4px_4px_0_0_oklch(0.2_0_0)] bg-sky-500 hover:bg-sky-600">
            SUPORTE
          </Button>
        </a>
      </div>

      {/* Modais */}
      <UserNotificationSettings
        open={prefsOpen}
        onOpenChange={setPrefsOpen}
        prefs={pushPrefs}
        onPrefsChange={(p) => { setPushPrefs(p); savePushPreferences(p); }}
        onLogout={logout}
        onClearAll={() => clearAll.mutate()}
        onMarkAllRead={() => markAllAsRead.mutate()}
      />

      <Dialog open={attachmentsOpen} onOpenChange={setAttachmentsOpen}>
        <DialogContentScrollable className="max-w-2xl border-4 border-border shadow-[8px_8px_0_0_oklch(0.2_0_0)] p-0 gap-0">
          <DialogHeader className="p-6 border-b-4 border-border bg-card">
            <DialogTitle className="text-xl font-black mono uppercase truncate">{attachmentsTitle}</DialogTitle>
          </DialogHeader>
          <DialogBody className="p-6 bg-background grid grid-cols-2 gap-4">
            {attachmentsQuery.isLoading ? (
              <div className="col-span-2 py-10 text-center animate-pulse font-black mono uppercase">Carregando...</div>
            ) : (attachmentsQuery.data || []).map((file: any) => (
              <div key={file.id} className="border-2 border-border p-2 bg-card aspect-square overflow-hidden">
                <MediaViewer url={file.fileKey || file.url} className="w-full h-full object-cover" />
              </div>
            ))}
          </DialogBody>
        </DialogContentScrollable>
      </Dialog>
    </div>
  );
}
