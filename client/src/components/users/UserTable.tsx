import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Edit,
  Trash2,
  KeyRound,
  Users as UsersIcon,
  Activity,
  Shield,
  Crown,
  User as UserIcon,
} from "lucide-react";
import { ConfirmDanger } from "@/components/ui/confirm-danger";

interface UserTableProps {
  users: any[];
  isManager: boolean;
  isOwner: boolean;
  isTenantAdmin: boolean;
  onEdit: (user: any) => void;
  onDelete: (id: number) => void;
  onResetPassword: (user: any) => void;
  onManageGroups?: (user: any) => void;
  onStartDiagnostic?: (user: any) => void;
}

export function UserTable({
  users,
  isManager,
  isOwner,
  isTenantAdmin,
  onEdit,
  onDelete,
  onResetPassword,
  onManageGroups,
  onStartDiagnostic,
}: UserTableProps) {
  return (
    <div className="border-4 border-border bg-card shadow-[8px_8px_0_0_oklch(0.2_0_0)] overflow-hidden">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="bg-muted/30 border-b-4 border-border">
              <th className="p-4 text-[10px] font-black mono uppercase">Usuário</th>
              <th className="p-4 text-[10px] font-black mono uppercase">Papel</th>
              {isManager && <th className="p-4 text-[10px] font-black mono uppercase">Tenant</th>}
              {!isManager && <th className="p-4 text-[10px] font-black mono uppercase">Grupos</th>}
              <th className="p-4 text-[10px] font-black mono uppercase text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-border">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-muted/10 transition-colors">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 border-2 border-border bg-background flex items-center justify-center shrink-0">
                      {user.role === "owner" ? <Crown className="w-5 h-5 text-primary" /> : 
                       user.role === "reseller" ? <Shield className="w-5 h-5 text-emerald-400" /> : 
                       <UserIcon className="w-5 h-5 text-muted-foreground" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-black mono uppercase truncate">{user.name || user.openId}</div>
                      <div className="text-[10px] font-bold text-muted-foreground truncate">{user.email || user.loginId || user.openId}</div>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <Badge variant="outline" className="border-2 border-border font-black mono text-[9px] uppercase px-2 py-0.5">
                    {user.role}
                  </Badge>
                </td>
                {isManager && (
                  <td className="p-4">
                    <div className="text-[10px] font-black mono uppercase text-muted-foreground">
                      {user.tenantName || `ID #${user.tenantId || "SISTEMA"}`}
                    </div>
                  </td>
                )}
                {!isManager && (
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {Array.isArray(user.groupNames) && user.groupNames.length > 0 ? (
                        user.groupNames.map((g: string, idx: number) => (
                          <Badge key={idx} variant="secondary" className="text-[8px] font-bold border border-border uppercase">
                            {g}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-[9px] font-bold text-muted-foreground italic uppercase">Sem grupo</span>
                      )}
                    </div>
                  </td>
                )}
                <td className="p-4">
                  <div className="flex items-center justify-end gap-2">
                    {isTenantAdmin && onStartDiagnostic && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onStartDiagnostic(user)}
                        title="Diagnóstico Técnico"
                        className="border-2 border-border w-8 h-8 p-0 hover:bg-primary/10 hover:text-primary"
                      >
                        <Activity className="w-4 h-4" />
                      </Button>
                    )}
                    {isTenantAdmin && onManageGroups && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onManageGroups(user)}
                        title="Gerenciar Grupos"
                        className="border-2 border-border w-8 h-8 p-0 hover:bg-primary/10 hover:text-primary"
                      >
                        <UsersIcon className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onResetPassword(user)}
                      title="Redefinir Senha"
                      className="border-2 border-border w-8 h-8 p-0 hover:bg-primary/10 hover:text-primary"
                    >
                      <KeyRound className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(user)}
                      title="Editar Usuário"
                      className="border-2 border-border w-8 h-8 p-0 hover:bg-primary/10 hover:text-primary"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <ConfirmDanger
                      title="Excluir Usuário"
                      description={`Tem certeza que deseja remover ${user.name || user.openId}? Esta ação não pode ser desfeita.`}
                      requireText="EXCLUIR"
                      onConfirm={() => onDelete(user.id)}
                      trigger={
                        <Button
                          variant="outline"
                          size="sm"
                          title="Remover Usuário"
                          className="border-2 border-border w-8 h-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      }
                    />
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={isManager ? 5 : 4} className="p-12 text-center text-sm font-black mono text-muted-foreground uppercase italic">
                  Nenhum usuário encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
