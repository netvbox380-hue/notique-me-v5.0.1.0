import React from "react";
import {
  Dialog,
  DialogBody,
  DialogContentScrollable,
  DialogFooterSticky,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Users as UsersIcon, Save, X } from "lucide-react";

interface UserGroupsModalProps {
  user: any;
  onClose: () => void;
  availableGroups: any[];
  selectedGroupIds: number[];
  onToggleGroup: (id: number) => void;
  onSubmit: () => void;
  isLoading: boolean;
}

export function UserGroupsModal({
  user,
  onClose,
  availableGroups,
  selectedGroupIds,
  onToggleGroup,
  onSubmit,
  isLoading,
}: UserGroupsModalProps) {
  if (!user) return null;

  return (
    <Dialog open={Boolean(user)} onOpenChange={(v) => !v && onClose()}>
      <DialogContentScrollable className="max-w-md border-4 border-border shadow-[8px_8px_0_0_oklch(0.2_0_0)] p-0 gap-0">
        <DialogHeader className="p-6 border-b-4 border-border bg-card">
          <DialogTitle className="text-2xl font-black mono flex items-center gap-3 uppercase">
            <UsersIcon className="w-6 h-6 text-primary" />
            GRUPOS: {user.name || user.openId}
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="p-6 bg-background">
          <div className="space-y-4">
            <p className="text-[10px] font-black mono text-muted-foreground uppercase border-b-2 border-border pb-2">
              Selecione os grupos para este usuário
            </p>
            <div className="space-y-2 max-h-[400px] overflow-auto pr-2 custom-scrollbar">
              {availableGroups.map((group) => (
                <label
                  key={group.id}
                  className={`flex items-center gap-3 p-3 border-2 transition-all cursor-pointer ${
                    selectedGroupIds.includes(Number(group.id))
                      ? "border-primary bg-primary/5"
                      : "border-border bg-card hover:bg-muted/30"
                  }`}
                >
                  <Checkbox
                    checked={selectedGroupIds.includes(Number(group.id))}
                    onCheckedChange={() => onToggleGroup(Number(group.id))}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-black mono uppercase truncate">{group.name}</div>
                    {group.description && (
                      <div className="text-[9px] font-bold text-muted-foreground truncate uppercase">{group.description}</div>
                    )}
                  </div>
                </label>
              ))}
              {availableGroups.length === 0 && (
                <div className="p-8 text-center border-2 border-dashed border-border text-[10px] font-bold text-muted-foreground uppercase italic">
                  Nenhum grupo cadastrado.
                </div>
              )}
            </div>
          </div>
        </DialogBody>

        <DialogFooterSticky className="p-6 border-t-4 border-border bg-card">
          <div className="flex w-full gap-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 border-4 border-border font-black mono text-lg h-14 hover:bg-muted"
            >
              CANCELAR
            </Button>
            <Button
              onClick={onSubmit}
              disabled={isLoading}
              className="flex-1 border-4 border-border font-black mono text-lg h-14 shadow-[4px_4px_0_0_oklch(0.2_0_0)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
            >
              {isLoading ? "SALVANDO..." : (
                <>
                  <Save className="w-5 h-5 mr-2" /> SALVAR
                </>
              )}
            </Button>
          </div>
        </DialogFooterSticky>
      </DialogContentScrollable>
    </Dialog>
  );
}
