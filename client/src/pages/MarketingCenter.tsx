import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Copy, Megaphone, Plus, Trash2 } from "lucide-react";

export default function MarketingCenter() {
  const { isOwner } = useAuth();
  const utils = trpc.useUtils();
  const templates = trpc.marketing.list.useQuery();
  const segments = trpc.marketing.segmentsCatalog.useQuery();
  const admins = trpc.marketing.listAdmins.useQuery(undefined, { enabled: isOwner });
  const libraryStatus = trpc.marketing.defaultLibraryStatus.useQuery(undefined, { enabled: isOwner });
  const [scope, setScope] = useState<"global" | "company" | "personal">(isOwner ? "global" : "personal");
  const [segment, setSegment] = useState("generic");
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [selectedAdmin, setSelectedAdmin] = useState<number | null>(null);
  const adminSegments = trpc.marketing.getAdminSegments.useQuery({ userId: selectedAdmin || undefined }, { enabled: Boolean(selectedAdmin) });
  const [segmentDraft, setSegmentDraft] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [filterSegment, setFilterSegment] = useState("all");
  const [feedbackSegment, setFeedbackSegment] = useState("generic");
  const selectedAdminTenantId = isOwner ? Number((admins.data || []).find((a:any) => a.id === selectedAdmin)?.tenantId || 0) || undefined : undefined;
  const feedbackPresetsQuery = trpc.marketing.feedbackPresets.useQuery(
    { segment: feedbackSegment, tenantId: selectedAdminTenantId },
    { enabled: !isOwner || Boolean(selectedAdminTenantId) }
  );
  const [feedbackDraft, setFeedbackDraft] = useState<Array<{key:string;label:string;emoji:string}>>([]);

  const create = trpc.marketing.create.useMutation({ onSuccess: () => { toast.success("Modelo salvo"); setTitle(""); setBody(""); utils.marketing.list.invalidate(); } });
  const duplicate = trpc.marketing.duplicatePersonal.useMutation({ onSuccess: () => { toast.success("Cópia criada em Meus modelos"); utils.marketing.list.invalidate(); } });
  const remove = trpc.marketing.remove.useMutation({ onSuccess: () => utils.marketing.list.invalidate() });
  const saveSegments = trpc.marketing.setAdminSegments.useMutation({ onSuccess: () => { toast.success("Segmentos do administrador atualizados"); adminSegments.refetch(); utils.marketing.list.invalidate(); } });
  const installLibrary = trpc.marketing.installDefaultLibrary.useMutation({ onSuccess: (result) => { toast.success(`${result.inserted} modelos instalados`); libraryStatus.refetch(); utils.marketing.list.invalidate(); } });
  const installFeedback = trpc.marketing.installDefaultFeedbackPresets.useMutation({ onSuccess: (result) => { toast.success(`${result.inserted} respostas padrão instaladas`); feedbackPresetsQuery.refetch(); } });
  const saveFeedback = trpc.marketing.saveFeedbackPresets.useMutation({ onSuccess: () => { toast.success("Reações do segmento atualizadas"); feedbackPresetsQuery.refetch(); } });

  useEffect(() => {
    if (feedbackPresetsQuery.data) {
      setFeedbackDraft(feedbackPresetsQuery.data.map((item:any) => ({ key: item.key, label: item.label, emoji: item.emoji || "💬" })));
    }
  }, [feedbackPresetsQuery.data]);

  const grouped = useMemo(() => {
    const term = search.trim().toLowerCase();
    const visible = (templates.data || []).filter((x: any) => {
      const matchesSegment = filterSegment === "all" || x.segment === filterSegment;
      const matchesSearch = !term || `${x.title} ${x.body} ${x.category || ""} ${x.segment}`.toLowerCase().includes(term);
      return matchesSegment && matchesSearch;
    });
    return {
      global: visible.filter((x: any) => x.scope === "global"),
      company: visible.filter((x: any) => x.scope === "company"),
      personal: visible.filter((x: any) => x.scope === "personal"),
    };
  }, [templates.data, search, filterSegment]);

  const chooseAdmin = (id: string) => { setSelectedAdmin(Number(id)); setSegmentDraft([]); };
  const effectiveDraft = segmentDraft.length ? segmentDraft : (adminSegments.data || []);

  return <DashboardLayout><div className="space-y-6">
    <div><h1 className="text-3xl font-black uppercase flex items-center gap-2"><Megaphone /> Biblioteca de Modelos</h1><p className="text-muted-foreground">Modelos globais, da empresa e pessoais para usar nos envios e agendamentos.</p></div>

    {isOwner ? <Card className="border-4 border-border"><CardHeader><CardTitle>Biblioteca global pronta</CardTitle></CardHeader><CardContent className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><p className="font-bold">{libraryStatus.data?.installed || 0} de {libraryStatus.data?.total || 144} modelos instalados</p><p className="text-sm text-muted-foreground">A instalação é segura e não duplica modelos já existentes.</p></div><Button disabled={installLibrary.isPending || libraryStatus.data?.missing === 0} onClick={()=>installLibrary.mutate()}>{libraryStatus.data?.missing === 0 ? "Biblioteca instalada" : `Instalar ${libraryStatus.data?.missing || 144} modelos`}</Button></CardContent></Card> : null}

    <Card className="border-4 border-border"><CardContent className="grid gap-3 pt-6 md:grid-cols-[1fr_240px]"><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por título, texto ou categoria..."/><Select value={filterSegment} onValueChange={setFilterSegment}><SelectTrigger><SelectValue placeholder="Todos os segmentos"/></SelectTrigger><SelectContent><SelectItem value="all">Todos os segmentos</SelectItem>{(segments.data||[]).map((s:string)=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></CardContent></Card>
    <Card className="border-4 border-border"><CardHeader><CardTitle>Reações por segmento</CardTitle></CardHeader><CardContent className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end"><div className="min-w-[220px]"><Label>Segmento</Label><Select value={feedbackSegment} onValueChange={setFeedbackSegment}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(segments.data||[]).map((s:string)=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>{isOwner?<p className="text-sm text-muted-foreground">Escolha um administrador acima para configurar as reações da empresa dele.</p>:null}</div>
      {(!isOwner || selectedAdminTenantId) ? <><div className="space-y-2">{feedbackDraft.map((item,index)=><div key={`${item.key}-${index}`} className="grid gap-2 md:grid-cols-[80px_1fr_1fr_auto]"><Input value={item.emoji} maxLength={16} onChange={e=>setFeedbackDraft(feedbackDraft.map((x,i)=>i===index?{...x,emoji:e.target.value}:x))} placeholder="Emoji"/><Input value={item.label} onChange={e=>setFeedbackDraft(feedbackDraft.map((x,i)=>i===index?{...x,label:e.target.value}:x))} placeholder="Texto mostrado ao cliente"/><Input value={item.key} onChange={e=>setFeedbackDraft(feedbackDraft.map((x,i)=>i===index?{...x,key:e.target.value.toLowerCase().replace(/[^a-z0-9_]/g,"_")}:x))} placeholder="chave_interna"/><Button type="button" variant="destructive" size="sm" onClick={()=>setFeedbackDraft(feedbackDraft.filter((_,i)=>i!==index))}><Trash2 className="w-4 h-4"/></Button></div>)}</div><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={feedbackDraft.length>=8} onClick={()=>setFeedbackDraft([...feedbackDraft,{key:`opcao_${feedbackDraft.length+1}`,label:"Nova reação",emoji:"💬"}])}>Adicionar reação</Button><Button disabled={!feedbackDraft.length||saveFeedback.isPending} onClick={()=>saveFeedback.mutate({tenantId:selectedAdminTenantId,segment:feedbackSegment,options:feedbackDraft})}>Salvar reações</Button>{isOwner?<Button variant="outline" disabled={installFeedback.isPending} onClick={()=>installFeedback.mutate()}>Instalar padrões globais</Button>:null}</div></> : null}
      <p className="text-xs text-muted-foreground">As opções são copiadas para cada notificação no momento do envio. Alterações futuras não mudam mensagens antigas.</p>
    </CardContent></Card>

    {isOwner ? <Card className="border-4 border-border"><CardHeader><CardTitle>Segmentos por administrador</CardTitle></CardHeader><CardContent className="space-y-3">
      <Select onValueChange={chooseAdmin}><SelectTrigger><SelectValue placeholder="Escolha um administrador" /></SelectTrigger><SelectContent>{(admins.data || []).map((a:any)=><SelectItem key={a.id} value={String(a.id)}>{a.name || a.openId} · tenant {a.tenantId || "-"}</SelectItem>)}</SelectContent></Select>
      {selectedAdmin ? <><div className="flex flex-wrap gap-2">{(segments.data || []).map((s:string)=>{ const active=effectiveDraft.includes(s); return <Button key={s} type="button" size="sm" variant={active?"default":"outline"} onClick={()=>setSegmentDraft(active?effectiveDraft.filter(x=>x!==s):[...effectiveDraft,s])}>{s}</Button>})}</div><Button onClick={()=>saveSegments.mutate({userId:selectedAdmin,segments:effectiveDraft})}>Salvar segmentos</Button></> : null}
    </CardContent></Card> : null}

    <Card className="border-4 border-border"><CardHeader><CardTitle className="flex items-center gap-2"><Plus /> Novo modelo</CardTitle></CardHeader><CardContent className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3"><div><Label>Biblioteca</Label><Select value={scope} onValueChange={(v:any)=>setScope(v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{isOwner?<SelectItem value="global">Global (Owner)</SelectItem>:null}<SelectItem value="company">Empresa</SelectItem><SelectItem value="personal">Meus modelos</SelectItem></SelectContent></Select></div><div><Label>Segmento</Label><Select value={segment} onValueChange={setSegment}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(segments.data||[]).map((s:string)=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div><div><Label>Categoria</Label><Input value={category} onChange={e=>setCategory(e.target.value)} placeholder="Vencimento, promoção..." /></div></div>
      <Input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Título do modelo" />
      <Textarea value={body} onChange={e=>setBody(e.target.value)} rows={5} placeholder="Olá {{cliente}}, seu acesso vence em {{vencimento}}..." />
      <Button disabled={!title.trim()||!body.trim()||create.isPending} onClick={()=>create.mutate({scope,segment,category:category||null,title,body})}>Salvar modelo</Button>
    </CardContent></Card>

    {([['global','Globais do Owner'],['company','Modelos da empresa'],['personal','Meus modelos']] as const).map(([key,label])=><Card key={key} className="border-4 border-border"><CardHeader><CardTitle>{label} <Badge>{grouped[key].length}</Badge></CardTitle></CardHeader><CardContent className="grid gap-3 md:grid-cols-2">{grouped[key].length===0?<p className="text-sm text-muted-foreground">Nenhum modelo disponível.</p>:grouped[key].map((t:any)=><div key={t.id} className="border-2 border-border p-4 space-y-2"><div className="flex justify-between gap-2"><div><div className="font-bold">{t.title}</div><div className="text-xs text-muted-foreground">{t.segment}{t.category?` · ${t.category}`:''}</div></div><Badge variant="outline">{t.scope}</Badge></div><p className="text-sm whitespace-pre-wrap">{t.body}</p><div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>{navigator.clipboard.writeText(t.body);toast.success('Mensagem copiada')}}><Copy className="w-4 h-4 mr-1"/>Copiar</Button>{t.scope!=="personal"?<Button size="sm" variant="outline" onClick={()=>duplicate.mutate({id:t.id})}>Duplicar</Button>:null}<Button size="sm" variant="destructive" onClick={()=>remove.mutate({id:t.id})}><Trash2 className="w-4 h-4"/></Button></div></div>)}</CardContent></Card>)}
  </div></DashboardLayout>;
}
