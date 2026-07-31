// Main dashboard page with statistics
// Design: Brutalismo Digital - grid 3-colunas com cards de estatísticas

import DashboardLayout from "@/components/DashboardLayout";
import { Bell, CheckCircle2, Clock, Users, Building2, ShieldCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "wouter";

export default function Dashboard() {
  const { userData, isOwner } = useAuth();

  // Buscar estatísticas do servidor
  const { data: tenantStats } = trpc.tenant.getStats.useQuery();
  const { data: subscription } = trpc.tenant.getSubscription.useQuery();
  const displayBrandName = subscription?.branding?.brandName || subscription?.name || "N/A";
  const displaySupportPhone = subscription?.branding?.supportPhone || "";

  // Se for owner, buscar estatísticas globais
  const { data: superAdminStats } = trpc.superadmin.getStats.useQuery(undefined, {
    enabled: isOwner,
  });

  // Estatísticas para exibir
  const stats = isOwner
    ? {
        totalUsers: superAdminStats?.totalUsers || 0,
        totalTenants: superAdminStats?.totalTenants || 0,
        totalNotifications: superAdminStats?.totalNotifications || 0,
      }
    : {
        totalUsers: tenantStats?.users || 0,
        totalTenants: 1,
        totalNotifications: tenantStats?.notifications || 0,
      };

  const statCards = isOwner
    ? [
        {
          title: "Total de Clientes",
          value: stats.totalTenants,
          subtitle: "Tenants ativos",
          icon: Building2,
          color: "text-chart-1",
        },
        {
          title: "Total de Usuários",
          value: stats.totalUsers,
          subtitle: "Em todos os tenants",
          icon: Users,
          color: "text-chart-2",
        },
        {
          title: "Notificações Enviadas",
          value: stats.totalNotifications,
          subtitle: "Total no sistema",
          icon: Bell,
          color: "text-primary",
        },
        {
          title: "Seu Papel",
          value: "OWNER",
          subtitle: "Super Administrador",
          icon: ShieldCheck,
          color: "text-chart-3",
        },
      ]
    : [
        {
          title: "Usuários do Tenant",
          value: stats.totalUsers,
          subtitle: "Usuários ativos",
          icon: Users,
          color: "text-chart-2",
        },
        {
          title: "Notificações Enviadas",
          value: stats.totalNotifications,
          subtitle: "Total enviadas",
          icon: Bell,
          color: "text-primary",
        },
        {
          title: "Agendamentos",
          value: tenantStats?.pendingSchedules || 0,
          subtitle: "Pendentes de envio",
          icon: Clock,
          color: "text-chart-3",
        },
        {
          title: "Taxa de Leitura",
          value: `${tenantStats?.readRate || 0}%`,
          subtitle: "Mensagens lidas",
          icon: CheckCircle2,
          color: "text-chart-2",
        },
      ];

  return (
    <DashboardLayout>
      <div className="p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mono mb-2">DASHBOARD</h1>
          <div className="h-1 w-32 bg-primary"></div>
          <p className="text-muted-foreground mt-4">
            {isOwner ? (
              <>
                Bem-vindo, <span className="text-primary font-bold">Super Admin</span>! Você
                tem acesso total ao sistema.
              </>
            ) : (
              <>
                Bem-vindo,{" "}
                <span className="text-primary font-bold">{userData?.name || "Admin"}</span>!
                Marca/Tenant: {displayBrandName}
              </>
            )}
          </p>
        </div>

        {/* Info Banner para Owner */}
        {isOwner && (
          <div className="mb-6 p-4 bg-primary/10 border-4 border-primary shadow-[4px_4px_0_0_oklch(0.55_0.22_25)]">
            <p className="text-sm font-black mono uppercase">
              <span className="text-primary">👑 Modo Super Admin:</span> Você pode gerenciar
              todos os tenants, criar novos clientes e administradores.
            </p>
          </div>
        )}

        {/* Subscription Info para Admin */}
        {!isOwner && subscription && (
          <div className="mb-6 p-4 bg-card border-4 border-border shadow-[4px_4px_0_0_oklch(0.2_0_0)]">
            <div className="flex justify-between items-center">
              <div className="space-y-1">
                <p className="text-sm font-black mono uppercase">
                  Plano: <span className="text-primary">{subscription.plan}</span>
                </p>
                <div className="flex gap-4">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Status: {subscription.status}</p>
                  {displaySupportPhone ? <p className="text-[10px] font-bold text-muted-foreground uppercase">Suporte: {displaySupportPhone}</p> : null}
                </div>
              </div>
              {subscription.daysRemaining !== undefined && subscription.daysRemaining < 30 && (
                <p className="text-sm text-destructive font-black mono uppercase animate-pulse">
                  ⚠️ {subscription.daysRemaining} dias restantes
                </p>
              )}
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <div
                key={index}
                className="border-4 border-border bg-card p-6 shadow-[8px_8px_0_0_oklch(0.2_0_0)] hover:translate-x-1 hover:translate-y-1 transition-all duration-150"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 bg-background border-2 border-border ${card.color} shadow-[2px_2px_0_0_oklch(0.2_0_0)]`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-black mono text-muted-foreground uppercase mb-1">{card.title}</p>
                  <p className="text-3xl font-black text-foreground mono">{card.value}</p>
                  <p className="text-[10px] font-bold text-muted-foreground mt-2 uppercase">{card.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-foreground mono mb-4">AÇÕES RÁPIDAS</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {isOwner ? (
              <>
                <Link
                  href="/superadmin"
                  className="brutalist-card p-4 hover:bg-secondary transition-colors cursor-pointer"
                >
                  <Building2 className="w-6 h-6 mb-2 text-primary" />
                  <p className="font-bold">Gerenciar Clientes</p>
                  <p className="text-xs text-muted-foreground">
                    Criar e administrar tenants
                  </p>
                </Link>

                <Link
                  href="/subscription"
                  className="brutalist-card p-4 hover:bg-secondary transition-colors cursor-pointer"
                >
                  <Clock className="w-6 h-6 mb-2 text-primary" />
                  <p className="font-bold">Assinaturas</p>
                  <p className="text-xs text-muted-foreground">
                    Renovar e gerenciar planos
                  </p>
                </Link>

                <Link
                  href="/users"
                  className="brutalist-card p-4 hover:bg-secondary transition-colors cursor-pointer"
                >
                  <Users className="w-6 h-6 mb-2 text-primary" />
                  <p className="font-bold">Usuários</p>
                  <p className="text-xs text-muted-foreground">Ver todos os usuários</p>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/notifications"
                  className="border-4 border-border bg-card p-4 hover:bg-muted/50 transition-all cursor-pointer shadow-[4px_4px_0_0_oklch(0.2_0_0)] active:shadow-none active:translate-x-0.5 active:translate-y-0.5"
                >
                  <Bell className="w-6 h-6 mb-2 text-primary" />
                  <p className="font-black mono text-sm uppercase">Nova Notificação</p>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Enviar para seus usuários</p>
                </Link>

                <Link
                  href="/users"
                  className="border-4 border-border bg-card p-4 hover:bg-muted/50 transition-all cursor-pointer shadow-[4px_4px_0_0_oklch(0.2_0_0)] active:shadow-none active:translate-x-0.5 active:translate-y-0.5"
                >
                  <Users className="w-6 h-6 mb-2 text-primary" />
                  <p className="font-black mono text-sm uppercase">Gerenciar Usuários</p>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Adicionar e remover</p>
                </Link>

                <Link
                  href="/schedule"
                  className="border-4 border-border bg-card p-4 hover:bg-muted/50 transition-all cursor-pointer shadow-[4px_4px_0_0_oklch(0.2_0_0)] active:shadow-none active:translate-x-0.5 active:translate-y-0.5"
                >
                  <Clock className="w-6 h-6 mb-2 text-primary" />
                  <p className="font-black mono text-sm uppercase">Agendar Envio</p>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Programar notificações</p>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* User Info */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-foreground mono mb-4">
            INFORMAÇÕES DA CONTA
          </h2>
          <div className="border-4 border-border bg-card p-6 shadow-[8px_8px_0_0_oklch(0.2_0_0)]">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <p className="text-[10px] font-black mono text-muted-foreground uppercase mb-1">Nome</p>
                <p className="text-sm font-black mono uppercase truncate">{userData?.name || "N/A"}</p>
              </div>
              <div>
                <p className="text-[10px] font-black mono text-muted-foreground uppercase mb-1">Email</p>
                <p className="text-sm font-black mono truncate">{userData?.email || "N/A"}</p>
              </div>
              <div>
                <p className="text-[10px] font-black mono text-muted-foreground uppercase mb-1">Papel</p>
                <p className="text-sm font-black mono uppercase text-primary">{userData?.role || "N/A"}</p>
              </div>
              <div>
                <p className="text-[10px] font-black mono text-muted-foreground uppercase mb-1">Tenant ID</p>
                <p className="text-sm font-black mono uppercase">{userData?.tenantId || "Sistema"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
