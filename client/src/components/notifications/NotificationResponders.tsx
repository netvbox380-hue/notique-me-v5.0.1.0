import React from "react";
import { formatDateTimeBR } from "./utils";

interface Responder {
  deliveryId: number;
  userId: number;
  name?: string;
  email?: string;
  openId?: string;
  feedback?: string;
  feedbackAt?: string | Date;
  _nid: number;
}

interface NotificationRespondersProps {
  items: Responder[];
  feedbackMeta: Record<string, { label: string; icon: string }>;
  notificationOptions?: any[];
}

export function NotificationResponders({ items, feedbackMeta, notificationOptions }: NotificationRespondersProps) {
  if (items.length === 0) {
    return (
      <div className="border-2 border-border p-6 bg-muted/10 text-center italic text-xs font-bold text-muted-foreground">
        Ainda sem feedback dos clientes.
      </div>
    );
  }

  return (
    <div className="max-h-[300px] overflow-auto space-y-2 pr-1 custom-scrollbar">
      {items.slice(0, 50).map((r) => {
        const dynamicOption = (Array.isArray(notificationOptions) ? notificationOptions : [])
          .find((option: any) => String(option?.key) === String(r.feedback || ""));
        
        const fallback = feedbackMeta[String(r.feedback || "")];
        const meta = {
          label: String(dynamicOption?.label || fallback?.label || r.feedback || "feedback"),
          icon: String(dynamicOption?.emoji || fallback?.icon || "💬"),
        };

        const display = (r.name || r.email || r.openId || `User #${r.userId}`) as string;

        return (
          <div key={`${r.deliveryId}-${r._nid}`} className="border-2 border-border p-3 bg-background hover:bg-muted/30 transition-colors">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-black mono whitespace-normal break-words [overflow-wrap:anywhere] uppercase">{display}</div>
                <div className="text-[10px] text-muted-foreground whitespace-normal break-words [overflow-wrap:anywhere] font-bold">
                  {r.email ? r.email : r.openId ? `@${r.openId}` : ""}
                </div>
              </div>
              <div className="shrink-0 text-[10px] font-black mono flex items-center gap-1 bg-muted/50 px-2 py-1 border border-border">
                <span>{meta.icon}</span>
                <span className="text-muted-foreground uppercase">{meta.label}</span>
              </div>
            </div>
            <div className="mt-2 text-[9px] font-bold text-muted-foreground/60 uppercase">
              {formatDateTimeBR(r.feedbackAt)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
