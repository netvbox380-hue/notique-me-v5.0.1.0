import React from "react";

interface DeliveryItem {
  deliveryId: number;
  name: string;
  groupNames?: string[];
  isRead: boolean;
  status: string;
  errorMessage?: string;
}

interface NotificationDeliveryMapProps {
  data: {
    summary: {
      sent: number;
      read: number;
      failed: number;
      total: number;
    };
    items: DeliveryItem[];
  };
  notificationId: number;
}

export function NotificationDeliveryMap({ data, notificationId }: NotificationDeliveryMapProps) {
  return (
    <div className="mt-4 border-4 border-border p-4 bg-card shadow-[4px_4px_0_0_oklch(0.2_0_0)]">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="text-sm font-black mono uppercase">Mapa de Envios</div>
        <div className="text-[10px] font-bold text-muted-foreground bg-background px-2 py-0.5 border-2 border-border">
          ID #{notificationId}
        </div>
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        {[
          { label: "Enviado", val: data.summary.sent, color: "text-foreground" },
          { label: "Lido", val: data.summary.read, color: "text-emerald-400" },
          { label: "Falhou", val: data.summary.failed, color: "text-red-400" },
          { label: "Total", val: data.summary.total, color: "text-primary" },
        ].map((s) => (
          <div key={s.label} className="border-2 border-border p-2 bg-background">
            <div className="text-[9px] font-black mono text-muted-foreground uppercase">{s.label}</div>
            <div className={`text-lg font-black mono ${s.color}`}>{Number(s.val ?? 0)}</div>
          </div>
        ))}
      </div>

      <div className="max-h-[300px] overflow-auto space-y-2 pr-1 custom-scrollbar">
        {data.items.slice(0, 50).map((item) => (
          <div key={item.deliveryId} className="border-2 border-border p-2 bg-background hover:bg-muted/30 transition-colors">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-black mono whitespace-normal break-words [overflow-wrap:anywhere] uppercase">{item.name}</div>
                <div className="text-[9px] font-bold text-muted-foreground whitespace-normal break-words [overflow-wrap:anywhere] uppercase">
                  {item.groupNames?.length ? item.groupNames.join(", ") : "Sem grupo"}
                </div>
              </div>
              <div className="text-right">
                <div className={`text-[10px] font-black mono ${item.isRead ? "text-emerald-400" : item.status === "failed" ? "text-red-400" : "text-muted-foreground"}`}>
                  {item.isRead ? "LIDO" : String(item.status || "sent").toUpperCase()}
                </div>
                {item.errorMessage && (
                  <div className="text-[9px] text-red-400 max-w-[180px] whitespace-normal break-words [overflow-wrap:anywhere] font-bold uppercase">
                    {item.errorMessage}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {data.items.length > 50 && (
          <div className="text-center p-2 text-[10px] font-black mono text-muted-foreground">
            + {data.items.length - 50} DESTINATÁRIOS
          </div>
        )}
      </div>
    </div>
  );
}
