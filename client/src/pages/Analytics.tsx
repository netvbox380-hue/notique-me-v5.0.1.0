import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Activity, CheckCheck, Eye, MailCheck, MessageCircle, MousePointerClick, Send, UserPlus, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const percent = (value: number) => `${Number(value || 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const number = (value: number) => Number(value || 0).toLocaleString("pt-BR");

function MetricCard({ title, value, detail, icon: Icon }: any) {
  return <Card className="min-w-0"><CardContent className="p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p><p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>{detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}</div><div className="rounded-lg border bg-muted/40 p-2"><Icon className="h-5 w-5" /></div></div></CardContent></Card>;
}

export default function Analytics() {
  const [period, setPeriod] = useState<"7" | "30" | "90" | "all">("30");
  const query = trpc.analytics.overview.useQuery({ period });
  const data = query.data;
  const summary = data?.summary ?? { campaigns: 0, sent: 0, delivered: 0, read: 0, unread: 0, failed: 0, reactions: 0, openRate: 0, reactionRate: 0 };

  return <DashboardLayout><div className="space-y-5 p-4 sm:p-6 lg:p-8">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="text-2xl font-bold">Centro de Analytics</h1><p className="text-sm text-muted-foreground">Leituras, reações, campanhas e indicações do seu ambiente administrativo.</p></div><Select value={period} onValueChange={(value: any) => setPeriod(value)}><SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="7">Últimos 7 dias</SelectItem><SelectItem value="30">Últimos 30 dias</SelectItem><SelectItem value="90">Últimos 90 dias</SelectItem><SelectItem value="all">Todo o período</SelectItem></SelectContent></Select></div>

    {query.isLoading ? <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Calculando indicadores...</CardContent></Card> : null}
    {query.error ? <Card><CardContent className="p-8 text-center text-sm text-destructive">Não foi possível carregar os indicadores: {query.error.message}</CardContent></Card> : null}

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard title="Campanhas" value={number(summary.campaigns)} detail={`${number(summary.sent)} entregas geradas`} icon={Send} />
      <MetricCard title="Entregues" value={number(summary.delivered)} detail={`${number(summary.failed)} falhas`} icon={MailCheck} />
      <MetricCard title="Taxa de leitura" value={percent(summary.openRate)} detail={`${number(summary.read)} lidas · ${number(summary.unread)} não lidas`} icon={Eye} />
      <MetricCard title="Taxa de reação" value={percent(summary.reactionRate)} detail={`${number(summary.reactions)} respostas`} icon={MessageCircle} />
    </div>

    <div className="grid gap-4 xl:grid-cols-[1.25fr_.75fr]">
      <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Activity className="h-4 w-4" /> Funil de engajamento</CardTitle></CardHeader><CardContent><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={data?.funnel ?? []} margin={{ left: -16, right: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip formatter={(value: any) => number(Number(value))} /><Bar dataKey="value" fill="currentColor" radius={[6,6,0,0]} /></BarChart></ResponsiveContainer></div></CardContent></Card>
      <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><UserPlus className="h-4 w-4" /> Indicações</CardTitle></CardHeader><CardContent className="space-y-4"><div className="grid grid-cols-2 gap-3"><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Convites</p><p className="text-xl font-bold">{number(data?.referrals.total ?? 0)}</p></div><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Convertidos</p><p className="text-xl font-bold">{number(data?.referrals.accepted ?? 0)}</p></div><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Abertos</p><p className="text-xl font-bold">{number(data?.referrals.opened ?? 0)}</p></div><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Pendentes</p><p className="text-xl font-bold">{number(data?.referrals.pending ?? 0)}</p></div></div><div><div className="mb-2 flex justify-between text-sm"><span>Conversão</span><strong>{percent(data?.referrals.conversionRate ?? 0)}</strong></div><Progress value={data?.referrals.conversionRate ?? 0} /></div></CardContent></Card>
    </div>

    <div className="grid gap-4 xl:grid-cols-2">
      <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><CheckCheck className="h-4 w-4" /> Campanhas com mais leituras</CardTitle></CardHeader><CardContent className="space-y-3">{!data?.campaigns.length ? <p className="text-sm text-muted-foreground">Nenhuma campanha no período.</p> : data.campaigns.map((campaign: any) => <div key={campaign.id} className="rounded-lg border p-3"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate font-medium">{campaign.title}</p><p className="text-xs text-muted-foreground">{new Date(campaign.createdAt).toLocaleString("pt-BR")}</p></div><Badge variant="outline">{percent(campaign.openRate)} lidas</Badge></div><div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs"><div><strong className="block text-sm">{number(campaign.total)}</strong>envios</div><div><strong className="block text-sm">{number(campaign.read)}</strong>lidas</div><div><strong className="block text-sm">{number(campaign.reactions)}</strong>reações</div><div><strong className="block text-sm">{number(campaign.failed)}</strong>falhas</div></div></div>)}</CardContent></Card>
      <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><MousePointerClick className="h-4 w-4" /> Reações</CardTitle></CardHeader><CardContent className="space-y-3">{!data?.reactions.length ? <p className="text-sm text-muted-foreground">Nenhuma reação no período.</p> : data.reactions.map((reaction: any) => { const max = data.reactions[0]?.count || 1; return <div key={reaction.key}><div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="truncate">{reaction.emoji} {reaction.label}</span><strong>{number(reaction.count)}</strong></div><Progress value={(reaction.count / max) * 100} /></div>; })}</CardContent></Card>
    </div>

    <div className="grid gap-4 xl:grid-cols-2">
      <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Users className="h-4 w-4" /> Usuários mais engajados</CardTitle></CardHeader><CardContent className="space-y-2">{!data?.engagedUsers.length ? <p className="text-sm text-muted-foreground">Nenhuma leitura registrada.</p> : data.engagedUsers.map((user: any, index: number) => <div key={user.userId} className="flex items-center justify-between gap-3 rounded-lg border p-3"><div className="min-w-0"><p className="truncate font-medium">{index + 1}. {user.name}</p><p className="truncate text-xs text-muted-foreground">{user.email || "Sem e-mail"}</p></div><div className="shrink-0 text-right text-xs"><strong className="block text-sm">{number(user.read)} leituras</strong><span className="text-muted-foreground">{number(user.reactions)} reações</span></div></div>)}</CardContent></Card>
      <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Eye className="h-4 w-4" /> Leituras recentes</CardTitle></CardHeader><CardContent className="space-y-2">{!data?.recentReads.length ? <p className="text-sm text-muted-foreground">Nenhuma leitura registrada.</p> : data.recentReads.map((item: any, index: number) => <div key={`${item.userId}-${item.notificationId}-${index}`} className="rounded-lg border p-3"><p className="text-sm"><strong>{item.userName}</strong> leu <span className="font-medium">{item.notificationTitle}</span></p><p className="mt-1 text-xs text-muted-foreground">{new Date(item.readAt).toLocaleString("pt-BR")}</p></div>)}</CardContent></Card>
    </div>
  </div></DashboardLayout>;
}
