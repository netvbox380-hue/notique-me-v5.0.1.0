import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft } from "lucide-react";
import { NotificationDeliveryMap } from "./NotificationDeliveryMap";
import { NotificationResponders } from "./NotificationResponders";
import { formatDateTimeBR, initialsFromTitle, threadAvatarBg } from "./utils";
import MediaViewer from "@/components/MediaViewer";

interface NotificationThreadDetailProps {
  thread: any;
  isMobile: boolean;
  onBack: () => void;
  deliveryMapData?: any;
  feedbackData?: any;
  respondersData?: any;
  feedbackMeta: any;
  notificationsList: any[];
}

export function NotificationThreadDetail({
  thread,
  isMobile,
  onBack,
  deliveryMapData,
  feedbackData,
  respondersData,
  feedbackMeta,
  notificationsList,
}: NotificationThreadDetailProps) {
  if (!thread) {
    return (
      <div className="flex-1 flex items-center justify-center p-12 text-center bg-muted/5">
        <div className="max-w-xs space-y-4">
          <div className="w-16 h-16 border-4 border-border bg-card mx-auto flex items-center justify-center">
            <ChevronLeft className="w-8 h-8 text-muted-foreground rotate-180" />
          </div>
          <p className="text-sm font-black mono text-muted-foreground uppercase">
            Selecione uma conversa para ver os detalhes.
          </p>
        </div>
      </div>
    );
  }

  const selectedPrimaryNotificationId = thread.items[0]?.id;
  const selectedNotificationIds = thread.items.map((n: any) => Number(n.id));

  // Cálculo de métricas agregadas de feedback
  const optionMap = new Map<string, { key: string; label: string; emoji: string }>();
  selectedNotificationIds.forEach((id: number) => {
    const notification = notificationsList.find((n: any) => Number(n.id) === id);
    const options = Array.isArray(notification?.feedbackOptions) ? notification.feedbackOptions : [];
    options.forEach((option: any) => {
      if (option?.key && !optionMap.has(String(option.key))) {
        optionMap.set(String(option.key), {
          key: String(option.key),
          label: String(option.label || option.key),
          emoji: String(option.emoji || "💬"),
        });
      }
    });
    
    const summary = feedbackData?.[id] || {};
    Object.keys(summary).forEach((key) => {
      if (key !== "total" && !optionMap.has(key)) {
        const fallback = feedbackMeta[key];
        optionMap.set(key, { key, label: fallback?.label || key, emoji: fallback?.icon || "💬" });
      }
    });
  });

  const feedbackOptions = Array.from(optionMap.values());
  const getFeedbackSum = (key: string) => selectedNotificationIds.reduce((acc: number, id: number) => acc + Number(feedbackData?.[id]?.[key] ?? 0), 0);
  const totalFeedback = selectedNotificationIds.reduce((acc: number, id: number) => acc + Number(feedbackData?.[id]?.total ?? 0), 0);

  const respondersItems: any[] = [];
  selectedNotificationIds.forEach((id: number) => {
    const block = respondersData?.[id];
    if (block?.items?.length) {
      respondersItems.push(...block.items.map((x: any) => ({ ...x, _nid: id })));
    }
  });
  respondersItems.sort((a, b) => new Date(b.feedbackAt || 0).getTime() - new Date(a.feedbackAt || 0).getTime());

  return (
    <div className="flex-1 flex flex-col min-h-[520px] bg-background">
      {/* Header */}
      <div className="p-4 border-b-4 border-border bg-card space-y-4">
        {isMobile && (
          <Button variant="ghost" className="px-0 h-auto font-black mono text-xs uppercase hover:bg-transparent hover:text-primary" onClick={onBack}>
            <ChevronLeft className="w-4 h-4 mr-1" />
            Voltar
          </Button>
        )}
        
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className={`h-12 w-12 border-4 border-border flex items-center justify-center text-sm font-black shrink-0 ${threadAvatarBg(thread.type)}`}>
              {initialsFromTitle(thread.title)}
            </div>
            <div className="min-w-0">
              <h2 className="text-xl font-black mono uppercase whitespace-normal break-words [overflow-wrap:anywhere]">{thread.title}</h2>
              {thread.subtitle && <p className="text-xs font-bold text-muted-foreground uppercase whitespace-normal break-words [overflow-wrap:anywhere]">{thread.subtitle}</p>}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] font-black mono text-muted-foreground uppercase">Taxa de Leitura</div>
            <div className="text-lg font-black mono text-primary">
              {thread.read}/{thread.delivered}
            </div>
            {thread.failed > 0 && <div className="text-[10px] font-black mono text-destructive uppercase">{thread.failed} falhas</div>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="border-2 border-border font-bold uppercase">{thread.items.length} MENSAGENS</Badge>
          {(thread.images + thread.videos + thread.files > 0) && (
            <Badge variant="secondary" className="border-2 border-border font-bold uppercase">
              {thread.images > 0 && `${thread.images} IMAGENS `}
              {thread.videos > 0 && `${thread.videos} VÍDEOS `}
              {thread.files > 0 && `${thread.files} ARQUIVOS`}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-6 custom-scrollbar">
        {/* Mapa de Envios (Last Message) */}
        {deliveryMapData && (
          <NotificationDeliveryMap data={deliveryMapData} notificationId={selectedPrimaryNotificationId} />
        )}

        {/* Interações e Feedback */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="border-4 border-border p-4 bg-card space-y-4 shadow-[4px_4px_0_0_oklch(0.2_0_0)]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black mono uppercase">Interações Totais</h3>
              <div className="text-[10px] font-bold text-muted-foreground uppercase">Total: {totalFeedback}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              {feedbackOptions.map((option) => (
                <div key={option.key} className="flex items-center gap-2 border-2 border-border bg-background px-3 py-1.5 rounded-sm shadow-[2px_2px_0_0_oklch(0.2_0_0)]">
                  <span className="text-sm">{option.emoji}</span>
                  <span className="text-[10px] font-black mono uppercase">{option.label}</span>
                  <span className="text-xs font-black mono text-primary ml-1">{getFeedbackSum(option.key)}</span>
                </div>
              ))}
              {feedbackOptions.length === 0 && (
                <p className="text-[10px] font-bold text-muted-foreground italic uppercase">Nenhuma reação configurada.</p>
              )}
            </div>
          </div>

          <div className="border-4 border-border p-4 bg-card space-y-4 shadow-[4px_4px_0_0_oklch(0.2_0_0)]">
            <h3 className="text-sm font-black mono uppercase">Clientes que responderam</h3>
            <NotificationResponders 
              items={respondersItems} 
              feedbackMeta={feedbackMeta} 
              notificationOptions={notificationsList.find(n => Number(n.id) === selectedPrimaryNotificationId)?.feedbackOptions}
            />
          </div>
        </div>

        {/* Histórico de Mensagens na Thread */}
        <div className="space-y-4 pt-4 border-t-4 border-border">
          <h3 className="text-sm font-black mono uppercase">Histórico da Conversa</h3>
          {[...thread.items]
            .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .map((n: any) => {
              const media = Array.isArray(n.attachments || n.media) ? (n.attachments || n.media) : [];
              return (
                <div key={n.id} className="border-4 border-border bg-card p-4 shadow-[4px_4px_0_0_oklch(0.2_0_0)] relative overflow-hidden">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="min-w-0">
                      <h4 className="text-base font-black mono uppercase whitespace-normal break-words [overflow-wrap:anywhere]">{n.title}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{formatDateTimeBR(n.createdAt)}</p>
                    </div>
                    <Badge variant="outline" className="border-2 border-border font-bold shrink-0">#{n.id}</Badge>
                  </div>
                  
                  <div className="text-sm font-medium leading-relaxed whitespace-pre-wrap border-2 border-border bg-background p-3 mb-4">
                    {n.content}
                  </div>

                  {media.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4">
                      {media.map((m: any, idx: number) => (
                        <div key={idx} className="border-2 border-border p-1 bg-background aspect-square overflow-hidden">
                          <MediaViewer url={m.fileKey || m.url} className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
