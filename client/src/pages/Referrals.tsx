import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const labels: Record<string,string>={pending:"Pendente",opened:"Aberto",accepted:"Convertido",expired:"Expirado",revoked:"Cancelado"};
export default function Referrals(){
 const q=trpc.referrals.adminList.useQuery(); const rows=q.data||[];
 const accepted=rows.filter((x:any)=>x.status==="accepted").length;
 return <DashboardLayout><div className="p-4 sm:p-8 space-y-5"><div><h1 className="text-2xl font-bold">Indicações</h1><p className="text-muted-foreground">Acompanhe quem indicou, quem criou acesso e quando.</p></div>
 <div className="grid gap-3 sm:grid-cols-3"><Card><CardContent className="p-4"><div className="text-sm text-muted-foreground">Convites</div><div className="text-2xl font-bold">{rows.length}</div></CardContent></Card><Card><CardContent className="p-4"><div className="text-sm text-muted-foreground">Convertidos</div><div className="text-2xl font-bold">{accepted}</div></CardContent></Card><Card><CardContent className="p-4"><div className="text-sm text-muted-foreground">Pendentes</div><div className="text-2xl font-bold">{rows.length-accepted}</div></CardContent></Card></div>
 <Card><CardHeader><CardTitle>Histórico</CardTitle></CardHeader><CardContent className="space-y-3">{rows.length===0?<p className="text-sm text-muted-foreground">Nenhuma indicação ainda.</p>:rows.map((r:any)=><div key={r.id} className="rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"><div><div className="font-medium">{r.inviterName||"Usuário"} indicou {r.recipientName||r.recipientEmail||"uma pessoa"}</div><div className="text-xs text-muted-foreground">Criado em {new Date(r.createdAt).toLocaleString("pt-BR")}{r.acceptedAt?` · acesso criado em ${new Date(r.acceptedAt).toLocaleString("pt-BR")}`:""}</div></div><Badge variant={r.status==="accepted"?"default":"outline"}>{labels[r.status]||r.status}</Badge></div>)}</CardContent></Card></div></DashboardLayout>
}
