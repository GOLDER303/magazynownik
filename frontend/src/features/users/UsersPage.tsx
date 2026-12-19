import { Pencil, Plus, Power, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { describeError } from "../../api/errors";
import { useAuth } from "../../auth/authContext";
import { ROLE_LABELS, type Role } from "../../auth/roles";
import { Button } from "../../ui/Button";
import { DataTable, type DataTableColumn } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { ErrorState } from "../../ui/ErrorState";
import { IconButton } from "../../ui/IconButton";
import { PageHeader } from "../../ui/PageHeader";
import { Select } from "../../ui/Select";
import { Spinner } from "../../ui/Spinner";
import { StatCard } from "../../ui/StatCard";
import { StatusPill, type StatusTone } from "../../ui/StatusPill";
import { useToast } from "../../ui/toastContext";
import { DeleteRecordDialog } from "../shared/DeleteRecordDialog";
import { useEditingState } from "../shared/useEditingState";
import { usersResource, type UserResponse } from "./api";
import { filterUsers, getUserStats, type UserFilters } from "./userList";
import { UserPanel } from "./UserPanel";

const ROLE_PILLS: Record<Role, { label: string; tone: StatusTone }> = {
  admin: { label: "Administrator", tone: "warning" },
  warehouseman: { label: "Magazynier", tone: "info" },
  worker: { label: "Pracownik", tone: "neutral" },
};

const USER_DELETE_ERROR_MESSAGES = {
  404: "Nie znaleziono użytkownika",
  409: "Użytkownik ma historię wypożyczeń — dezaktywuj konto zamiast usuwać",
};

const EMPTY_FILTERS: UserFilters = { searchText: "", role: "", status: "" };

// Admin list of accounts with stats, filters, side panel form and row actions.
export function UsersPage() {
  const { user: signedInUser } = useAuth();
  const usersQuery = usersResource.useList();
  const updateMutation = usersResource.useUpdate();
  const deleteMutation = usersResource.useDelete();
  const editingState = useEditingState<UserResponse>();
  const [userFilters, setUserFilters] = useState<UserFilters>(EMPTY_FILTERS);
  const { showToast } = useToast();

  const allUsers = usersQuery.data ?? [];
  const userStats = getUserStats(allUsers);
  const shownUsers = filterUsers(allUsers, userFilters);

  // Flips the account's active flag.
  function toggleUserActive(targetUser: UserResponse) {
    updateMutation.mutate(
      { id: targetUser.id, body: { isActive: !targetUser.isActive } },
      {
        onSuccess: () =>
          showToast(`${targetUser.isActive ? "Dezaktywowano" : "Aktywowano"} konto ${targetUser.login}`),
        onError: (toggleError) => showToast(describeError(toggleError), "danger"),
      },
    );
  }

  const userColumns: DataTableColumn<UserResponse>[] = [
    { key: "login", header: "Login", render: (user) => user.login, getSortValue: (user) => user.login, className: "font-semibold" },
    {
      key: "name",
      header: "Imię i nazwisko",
      render: (user) => `${user.firstName} ${user.lastName}`,
      getSortValue: (user) => `${user.lastName} ${user.firstName}`,
    },
    {
      key: "role",
      header: "Rola",
      render: (user) => <StatusPill tone={ROLE_PILLS[user.role].tone}>{ROLE_PILLS[user.role].label}</StatusPill>,
      getSortValue: (user) => ROLE_PILLS[user.role].label,
    },
    {
      key: "status",
      header: "Status konta",
      render: (user) =>
        user.isActive ? <StatusPill tone="success">Aktywne</StatusPill> : <StatusPill tone="danger">Nieaktywne</StatusPill>,
      getSortValue: (user) => (user.isActive ? 0 : 1),
    },
    {
      key: "actions",
      header: "Akcje",
      className: "w-36",
      render: (user) => {
        const isOwnAccount = user.id === signedInUser?.id;
        return (
          <div className="flex gap-1.5">
            <IconButton icon={Pencil} label="Edytuj" onClick={() => editingState.openEditPanel(user)} />
            <IconButton
              icon={Power}
              label={user.isActive ? "Dezaktywuj" : "Aktywuj"}
              title={isOwnAccount ? "Nie możesz dezaktywować własnego konta" : undefined}
              disabled={isOwnAccount}
              onClick={() => toggleUserActive(user)}
            />
            <IconButton
              icon={Trash2}
              label="Usuń"
              title={isOwnAccount ? "Nie możesz usunąć własnego konta" : undefined}
              disabled={isOwnAccount}
              onClick={() => editingState.setDeleteTarget(user)}
            />
          </div>
        );
      },
    },
  ];

  const editedUser = allUsers.find((user) => user.id === editingState.editedRecord?.id) ?? editingState.editedRecord;

  return (
    <>
      <PageHeader
        title="Użytkownicy"
        actions={
          <Button onClick={editingState.openCreatePanel}>
            <Plus aria-hidden="true" className="size-4" />
            Dodaj użytkownika
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-4 gap-4">
        <StatCard label="Konta w systemie" value={userStats.totalCount} />
        <StatCard label="Magazynierzy" value={userStats.warehousemanCount} />
        <StatCard label="Pracownicy budowlani" value={userStats.workerCount} />
        <StatCard label="Nieaktywne" value={userStats.inactiveCount} isHighlighted={userStats.inactiveCount > 0} />
      </div>
      <div className={`grid gap-5 ${editingState.panelState ? "grid-cols-[minmax(0,1fr)_400px]" : "grid-cols-1"}`}>
        <div className="self-start rounded-xl border border-line bg-white">
          <div className="flex gap-3 border-b border-line p-4">
            <label className="relative flex-1">
              <Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
              <input
                type="search"
                aria-label="Szukaj użytkowników"
                placeholder="Szukaj po loginie lub nazwisku…"
                value={userFilters.searchText}
                onChange={(event) => setUserFilters({ ...userFilters, searchText: event.target.value })}
                className="h-11 w-full rounded-lg border border-field-line bg-white pr-3 pl-9 text-sm text-ink outline-none focus:border-accent"
              />
            </label>
            <Select
              label="Filtr roli"
              isLabelHidden
              value={userFilters.role}
              onChange={(event) => setUserFilters({ ...userFilters, role: event.target.value as UserFilters["role"] })}
              className="w-56"
            >
              <option value="">Rola: wszystkie</option>
              {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
            <Select
              label="Filtr statusu"
              isLabelHidden
              value={userFilters.status}
              onChange={(event) => setUserFilters({ ...userFilters, status: event.target.value as UserFilters["status"] })}
              className="w-48"
            >
              <option value="">Status: wszystkie</option>
              <option value="active">Aktywne</option>
              <option value="inactive">Nieaktywne</option>
            </Select>
          </div>
          {usersQuery.isPending ? (
            <div className="flex justify-center p-8">
              <Spinner />
            </div>
          ) : usersQuery.error ? (
            <ErrorState message={describeError(usersQuery.error)} onRetry={() => usersQuery.refetch()} />
          ) : (
            <DataTable
              ariaLabel="Użytkownicy"
              columns={userColumns}
              rows={shownUsers}
              getRowKey={(user) => user.id}
              emptyContent={<EmptyState title="Brak użytkowników spełniających kryteria" />}
            />
          )}
        </div>
        {editingState.panelState && (
          <UserPanel
            key={editedUser ? JSON.stringify(editedUser) : "new"}
            editedUser={editedUser}
            isOwnAccount={editedUser !== undefined && editedUser.id === signedInUser?.id}
            onClose={editingState.closePanel}
          />
        )}
      </div>
      {editingState.deleteTarget && (
        <DeleteRecordDialog
          title="Usunąć użytkownika?"
          recordLabel={editingState.deleteTarget.login}
          recordId={editingState.deleteTarget.id}
          deleteMutation={deleteMutation}
          errorOverrides={USER_DELETE_ERROR_MESSAGES}
          successMessage={`Usunięto użytkownika ${editingState.deleteTarget.login}`}
          onClose={() => editingState.setDeleteTarget(null)}
        />
      )}
    </>
  );
}
