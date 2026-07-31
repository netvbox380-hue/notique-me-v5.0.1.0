import React from "react";
import { Button } from "@/components/ui/button";
import { MessageCircle, ThumbsUp, ThumbsDown, RefreshCcw, Ban, AlertTriangle } from "lucide-react";
import { linkifyText } from "@/lib/linkify";
import { formatDateTimeBR } from "@/components/notifications/utils";

interface FeedbackOption {
  key: string;
  label: string;
  emoji: string;
}

interface UserNotificationCardProps {
  item: any;
  feedbackOptions: FeedbackOption[];
  onSetFeedback: (deliveryId: number, feedback: string) => void;
  onOpenAttachments: (notificationId: number, title: string) => void;
  registerNode: (el: HTMLDivElement | null, deliveryId: number) => void;
}

export function UserNotificationCard({
  item,
  feedbackOptions,
  onSetFeedback,
  onOpenAttachments,
  registerNode,
}: UserNotificationCardProps) {
  const isRead = !!item.isRead;
  const hasAttachments = Number(item.imageCount || 0) + Number(item.videoCount || 0) + Number(item.fileCount || 0) > 0;

  return (
    <div
      ref={(el) => registerNode(el, Number(item.deliveryId))}
      data-delivery-id={item.deliveryId}
      className={`border-4 border-border bg-card p-4 sm:p-6 shadow-[8px_8px_0_0_oklch(0.2_0_0)] transition-all relative ${
        !isRead ? "ring-2 ring-primary ring-offset-4 ring-offset-background" : ""
      }`}
    >
      {!isRead && (
        <div className="absolute -top-2 -left-2 bg-primary text-primary-foreground text-[10px] font-black mono px-2 py-0.5 border-2 border-border shadow-[2px_2px_0_0_oklch(0.2_0_0)] uppercase">
          Nova
        </div>
      )}

      <div className="flex justify-between items-start gap-4 mb-4">
        <div className="min-w-0">
          <h3 className="text-xl font-black mono uppercase truncate">{item.title}</h3>
          <p className="text-[10px] font-bold text-muted-foreground uppercase">{formatDateTimeBR(item.createdAt)}</p>
        </div>
        {hasAttachments && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenAttachments(item.notificationId, item.title)}
            className="border-2 border-border font-black mono text-[10px] uppercase h-8"
          >
            Ver Anexos
          </Button>
        )}
      </div>

      <div className="text-sm font-medium leading-relaxed whitespace-pre-wrap border-2 border-border bg-background p-4 mb-6 text-foreground/90">
        {linkifyText(item.content)}
      </div>

      <div className="space-y-3">
        <p className="text-[9px] font-black mono text-muted-foreground uppercase">Responder esta mensagem:</p>
        <div className="flex flex-wrap gap-2">
          {feedbackOptions.map((opt) => {
            const active = item.feedback === opt.key;
            return (
              <button
                key={opt.key}
                onClick={() => onSetFeedback(Number(item.deliveryId), opt.key)}
                className={`flex items-center gap-2 px-3 py-2 border-2 transition-all ${
                  active
                    ? "border-primary bg-primary/10 shadow-[2px_2px_0_0_oklch(0.55_0.22_25)]"
                    : "border-border bg-background hover:bg-muted/30"
                }`}
              >
                <span className="text-sm">{opt.emoji}</span>
                <span className="text-[10px] font-black mono uppercase">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
