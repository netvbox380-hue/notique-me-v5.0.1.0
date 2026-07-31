import React, { useState, useMemo, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Users as UsersIcon, UserCheck, UserX, Clock, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// Componentes Refatorados
import { UserTable } from "@/components/users/UserTable";
import { UserFormModal } from "@/components/users/UserFormModal";
import { UserDiagnosticModal } from "@/components/users/UserDiagnosticModal";
import { UserGroupsModal } from "@/components/users/UserGroupsModal";

export default function Users() {
  const { isOwner, isReseller, userData } = useAuth();
  const utils = trpc.useUtils();

  const isManager = isOwner || isReseller;
  const isTenantAdmin = !isManager;

  // ===== Estados de UI =====
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [diagnosticUser, setDiagnosticUser] = useState<any | null>(null);
  const [selectedCaptureId, setSelectedCaptureId] = useState<number | null>(null);
  const [groupsUser, setGroupsUser] = useState<any | null>(null);
  const [selectedGroupIds, setSelectedGroupIds] = useState<number[]>([]);

  // ===== Queries =====
  const ownerUsersQuery = trpc.superadmin.listAdmins.useQuery(undefined, { enabled: isOwner });
  const resellerUsersQuery = trpc.reseller.listAdmins.useQuery(undefined, { enabled: isReseller });
  const tenantUsersQuery = trpc.tenant.listMyUsers.useQuery(undefined, { enabled: isTenantAdmin });
  
  const users = isOwner ? ownerUsersQuery.data : isReseller ? resellerUsersQuery.data : tenantUsersQuery.data;
  const usersList = Array.isArray(users) ? users : [];

  const tenantOverviewQuery = trpc.tenant.adminOverview.useQuery(undefined, { enabled: isTenantAdmin });
  const ownerTenantsQuery = trpc.superadmin.listTenants.useQuery(undefined, { enabled: isOwner });
  const resellerTenantsQuery = trpc.reseller.listTenants.useQuery(undefined, { enabled: isReseller });
  const tenants = isOwner ? ownerTenantsQuery.data : resellerTenantsQuery.data;

  const { data: groupsList } = trpc.groups.list.useQuery({ limit: 200 }, { enabled: isTenantAdmin });
  const getUserGroups = trpc.tenant.getUserGroups.useQuery(
    { id: groupsUser?.id ?? 0 },
    { enabled: !!groupsUser }
  );

  const diagnosticCapturesQuery = trpc.diagnosticCaptures.list.useQuery(
    { userId: diagnosticUser?.id ?? 0 },
    { enabled: isTenantAdmin && Boolean(diagnosticUser?.id), refetchInterval: diagnosticUser ? 5000 : false }
  );
  const diagnosticReportQuery = trpc.diagnosticCaptures.report.useQuery(
    { captureId: selectedCaptureId ?? 0 },
    { enabled: isTenantAdmin && Boolean(selectedCaptureId) }
  );

  // ===== Mutations =====
  // Owner e revenda possuem escopos/endpoints diferentes.
  // Manter as mutações separadas evita chamar rotas de owner a partir de uma conta reseller.
  const ownerCreateAdmin = trpc.superadmin.createAdmin.useMutation();
  const resellerCreateAdmin = trpc.reseller.createAdmin.useMutation();
  const ownerUpdateAdmin = trpc.superadmin.updateAdmin.useMutation();
  const resellerUpdateAdmin = trpc.reseller.updateAdmin.useMutation();
  const ownerDeleteAdmin = trpc.superadmin.deleteAdmin.useMutation();
  const resellerDeleteAdmin = trpc.reseller.deleteAdmin.useMutation();
  const ownerResetAdminPassword = trpc.superadmin.resetAdminPassword.useMutation();
  const resellerResetAdminPassword = trpc.reseller.resetAdminPassword.useMutation();

  const createUser = trpc.tenant.createUser.useMutation();
  const updateUser = trpc.tenant.updateUser.useMutation();
  const deleteUser = trpc.tenant.deleteUser.useMutation();
  const resetUserPassword = trpc.tenant.resetUserPassword.useMutation();
  const setUserGroups = trpc.tenant.setUserGroups.useMutation();

  const startDiagnostic = trpc.diagnosticCaptures.start.useMutation();
  const stopDiagnostic = trpc.diagnosticCaptures.stop.useMutation();

  // ===== Handlers =====
  useEffect(() => {
    if (!groupsUser) return;
    if (Array.isArray(getUserGroups.data?.groupIds)) {
      setSelectedGroupIds(getUserGroups.data.groupIds.map(Number));
    }
  }, [groupsUser, getUserGroups.data]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter((user: any) => {
      const hay = [user?.name, user?.email, user?.openId, user?.loginId, user?.role].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [usersList, search]);

  const shareCredentials = async (loginId: string, password: string) => {
    const msg = `Acesso Notifique-me\nUsuário: ${loginId}\nSenha: ${password}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(msg);
        toast.success("Credenciais copiadas para a área de transferência!");
      } else {
        window.prompt("Copie as credenciais:", msg);
      }
    } catch {
      toast.error("Falha ao copiar credenciais");
    }
  };

  const invalidateCurrentUserList = async () => {
    if (isOwner) {
      await utils.superadmin.listAdmins.invalidate();
      return;
    }
    if (isReseller) {
      await utils.reseller.listAdmins.invalidate();
      return;
    }
    await utils.tenant.listMyUsers.invalidate();
  };

  const normalizeOptionalEmail = (value: unknown) => {
    const email = String(value ?? "").trim();
    return email ? email : undefined;
  };

  const handleSubmit = async (formData: any) => {
    const name = String(formData?.name ?? "").trim();
    const loginId = String(formData?.loginId ?? "").trim();
    const password = String(formData?.password ?? "");
    const email = normalizeOptionalEmail(formData?.email);
    const tenantId = Number(formData?.tenantId || 0);
    const groupId = Number(formData?.groupId || 0);

    if (!name) {
      toast.error("Informe o nome do usuário");
      return;
    }

    if (!editingUser && !loginId) {
      toast.error("Informe o ID de login");
      return;
    }

    if (!editingUser && !password) {
      toast.error("Informe a senha inicial");
      return;
    }

    try {
      if (editingUser) {
        if (isOwner) {
          const role = formData.role === "reseller" ? "reseller" : "admin";
          if (role === "admin" && !tenantId) {
            toast.error("Selecione um cliente (tenant) para o administrador");
            return;
          }
          await ownerUpdateAdmin.mutateAsync({
            id: Number(editingUser.id),
            name,
            email,
            tenantId: role === "reseller" ? null : tenantId,
            role,
          });
        } else if (isReseller) {
          if (!tenantId) {
            toast.error("Selecione um cliente (tenant) para o administrador");
            return;
          }
          await resellerUpdateAdmin.mutateAsync({
            id: Number(editingUser.id),
            name,
            email,
            tenantId,
            role: "admin",
          });
        } else {
          await updateUser.mutateAsync({
            id: Number(editingUser.id),
            name,
            email,
            announcementEnabled: Boolean(formData.announcementEnabled),
            announcementBody: formData.announcementBody ? String(formData.announcementBody) : null,
          });
        }
        toast.success("Usuário atualizado");
      } else if (isOwner) {
        const role = formData.role === "reseller" ? "reseller" : "admin";
        if (role === "admin" && !tenantId) {
          toast.error("Selecione um cliente (tenant) para o administrador");
          return;
        }
        await ownerCreateAdmin.mutateAsync({
          name,
          loginId,
          password,
          email,
          tenantId: role === "reseller" ? undefined : tenantId,
          role,
        });
        toast.success(role === "reseller" ? "Revendedor criado" : "Administrador criado");
        await shareCredentials(loginId, password);
      } else if (isReseller) {
        if (!tenantId) {
          toast.error("Selecione um cliente (tenant) para o administrador");
          return;
        }
        await resellerCreateAdmin.mutateAsync({
          name,
          loginId,
          password,
          email,
          tenantId,
          role: "admin",
        });
        toast.success("Administrador criado");
        await shareCredentials(loginId, password);
      } else {
        // Usuário comum: campos opcionais vazios devem ser omitidos,
        // exatamente como a implementação estável anterior fazia.
        await createUser.mutateAsync({
          name,
          loginId,
          password,
          email,
          groupId: groupId > 0 ? groupId : undefined,
        });
        toast.success("Usuário criado");
        await shareCredentials(loginId, password);
      }

      setIsCreateOpen(false);
      setEditingUser(null);
      await invalidateCurrentUserList();
    } catch (err: any) {
      toast.error(err?.message || "Erro ao salvar usuário");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      if (isOwner) await ownerDeleteAdmin.mutateAsync(id);
      else if (isReseller) await resellerDeleteAdmin.mutateAsync(id);
      else await deleteUser.mutateAsync({ id });

      toast.success("Usuário removido");
      await invalidateCurrentUserList();
    } catch (err: any) {
      toast.error(err?.message || "Erro ao remover");
    }
  };

  const handleResetPassword = async (user: any) => {
    const newPassword = genPassword();
    try {
      if (isOwner) {
        await ownerResetAdminPassword.mutateAsync({ id: Number(user.id), password: newPassword });
      } else if (isReseller) {
        await resellerResetAdminPassword.mutateAsync({ id: Number(user.id), password: newPassword });
      } else {
        await resetUserPassword.mutateAsync({ id: Number(user.id), password: newPassword });
      }
      toast.success("Senha redefinida");
      await shareCredentials(user.loginId || user.openId, newPassword);
    } catch (err: any) {
      toast.error(err?.message || "Erro ao redefinir senha");
    }
  };

  function genPassword(len = 10) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789;._-";
    let out = "";
    for (let i = 0; i < len; i += 1) {
      out += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return out;
  }

  const handleUpdateGroups = async () => {
    try {
      await setUserGroups.mutateAsync({ userId: Number(groupsUser.id), groupIds: selectedGroupIds });
      toast.success("Grupos atualizados");
      setGroupsUser(null);
      utils.tenant.listMyUsers.invalidate();
    } catch (err: any) {
      toast.error(err.message || "Erro ao atualizar grupos");
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-4xl font-black mono text-foreground uppercase">Usuários</h1>
            <div className="h-1.5 w-24 bg-primary"></div>
          </div>

          <Button 
            className="gap-2 border-4 border-border font-black mono text-lg h-12 shadow-[4px_4px_0_0_oklch(0.2_0_0)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all"
            onClick={() => {
              setEditingUser(null);
              setIsCreateOpen(true);
            }}
          >
            <Plus className="w-5 h-5" /> NOVO USUÁRIO
          </Button>
        </div>

        {/* Stats Grid */}
        {isTenantAdmin && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total", val: tenantOverviewQuery.data?.totalUsers || 0, icon: UsersIcon, color: "text-primary" },
              { label: "Com Grupo", val: tenantOverviewQuery.data?.totalUsers - tenantOverviewQuery.data?.usersWithoutGroup || 0, icon: UserCheck, color: "text-emerald-400" },
              { label: "Sem Grupo", val: tenantOverviewQuery.data?.usersWithoutGroup || 0, icon: UserX, color: "text-amber-300" },
              { label: "Inativos 30d", val: tenantOverviewQuery.data?.inactiveUsers30Days || 0, icon: Clock, color: "text-red-400" },
            ].map(s => (
              <div key={s.label} className="border-4 border-border p-4 bg-card shadow-[4px_4px_0_0_oklch(0.2_0_0)]">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[10px] font-black mono text-muted-foreground uppercase">{s.label}</div>
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                </div>
                <div className={`text-2xl font-black mono ${s.color}`}>{s.val}</div>
              </div>
            ))}
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, e-mail ou identificador..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-12 h-14 border-4 border-border bg-card text-lg font-bold shadow-[4px_4px_0_0_oklch(0.2_0_0)]"
          />
        </div>

        {/* Table */}
        <UserTable
          users={filteredUsers}
          isManager={isManager}
          isOwner={isOwner}
          isTenantAdmin={isTenantAdmin}
          onEdit={(u) => { setEditingUser(u); setIsCreateOpen(true); }}
          onDelete={handleDelete}
          onResetPassword={handleResetPassword}
          onManageGroups={(u) => { setGroupsUser(u); setSelectedGroupIds(u.groupIds || []); }}
          onStartDiagnostic={(u) => setDiagnosticUser(u)}
        />
      </div>

      {/* Modais */}
      <UserFormModal
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        editingUser={editingUser}
        isManager={isManager}
        isOwner={isOwner}
        isReseller={isReseller}
        tenants={asArray(tenants)}
        groups={asArray(groupsList?.data)}
        onSubmit={handleSubmit}
        isLoading={
          ownerCreateAdmin.isPending || resellerCreateAdmin.isPending ||
          ownerUpdateAdmin.isPending || resellerUpdateAdmin.isPending ||
          createUser.isPending || updateUser.isPending
        }
      />

      <UserGroupsModal
        user={groupsUser}
        onClose={() => { setGroupsUser(null); setSelectedGroupIds([]); }}
        availableGroups={asArray(groupsList?.data)}
        selectedGroupIds={selectedGroupIds}
        onToggleGroup={(id) => setSelectedGroupIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])}
        onSubmit={handleUpdateGroups}
        isLoading={setUserGroups.isPending}
      />

      <UserDiagnosticModal
        user={diagnosticUser}
        onClose={() => { setDiagnosticUser(null); setSelectedCaptureId(null); }}
        captures={asArray(diagnosticCapturesQuery.data)}
        activeCapture={asArray(diagnosticCapturesQuery.data).find(c => c.status === "recording")}
        report={diagnosticReportQuery.data}
        selectedCaptureId={selectedCaptureId}
        onSelectCapture={setSelectedCaptureId}
        onStart={() => startDiagnostic.mutate({ userId: diagnosticUser.id })}
        onStop={() => stopDiagnostic.mutate({ captureId: asArray(diagnosticCapturesQuery.data).find(c => c.status === "recording")?.id })}
        onDownload={() => {
          const blob = new Blob([JSON.stringify(diagnosticReportQuery.data, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `diagnostico-${diagnosticUser.openId}-${selectedCaptureId}.json`;
          a.click();
        }}
        isStarting={startDiagnostic.isPending}
        isStopping={stopDiagnostic.isPending}
      />
    </DashboardLayout>
  );
}

function asArray(val: any): any[] {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (val.data && Array.isArray(val.data)) return val.data;
  return [];
}
