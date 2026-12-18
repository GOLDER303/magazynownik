import { UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { describeError } from "../../api/errors";
import { ROLE_LABELS, type Role } from "../../auth/roles";
import { Checkbox } from "../../ui/Checkbox";
import { FormActions } from "../../ui/FormActions";
import { Select } from "../../ui/Select";
import { SidePanel } from "../../ui/SidePanel";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import { AddressFields } from "../addresses/AddressFields";
import type { AddressFieldErrors } from "../addresses/addressForm";
import { usersResource, type UserResponse } from "./api";
import {
  getUserFormValues,
  toUserCreateRequest,
  toUserUpdateRequest,
  validateUserValues,
  type UserFieldErrors,
  type UserFormValues,
} from "./userForm";

const USER_SAVE_ERROR_MESSAGES = {
  404: "Nie znaleziono użytkownika lub wybranego miasta",
};

const LOGIN_TAKEN_MESSAGE = "Login jest już zajęty";

type UserPanelProps = {
  editedUser: UserResponse | undefined;
  isOwnAccount: boolean;
  onClose: () => void;
};

// Side panel form creating a user or editing one, including an admin password reset.
export function UserPanel({ editedUser, isOwnAccount, onClose }: UserPanelProps) {
  const [userValues, setUserValues] = useState<UserFormValues>(() => getUserFormValues(editedUser));
  const [userErrors, setUserErrors] = useState<UserFieldErrors>({});
  const [addressErrors, setAddressErrors] = useState<AddressFieldErrors>({});
  const createMutation = usersResource.useCreate();
  const updateMutation = usersResource.useUpdate();
  const saveMutation = editedUser ? updateMutation : createMutation;
  const { showToast } = useToast();
  const isLoginTaken = saveMutation.error instanceof ApiError && saveMutation.error.status === 409;

  // Updates one user field.
  function setUserField<TFieldName extends keyof UserFormValues>(fieldName: TFieldName, fieldValue: UserFormValues[TFieldName]) {
    setUserValues((previousValues) => ({ ...previousValues, [fieldName]: fieldValue }));
  }

  // Validates and saves the user, then closes the panel.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateUserValues(userValues, !editedUser);
    setUserErrors(validationErrors.userErrors);
    setAddressErrors(validationErrors.addressErrors);
    const hasErrors =
      Object.keys(validationErrors.userErrors).length > 0 || Object.keys(validationErrors.addressErrors).length > 0;
    if (hasErrors) return;

    const userLogin = userValues.login.trim();
    try {
      if (editedUser) {
        await updateMutation.mutateAsync({ id: editedUser.id, body: toUserUpdateRequest(userValues, editedUser) });
        showToast(`Zapisano zmiany konta ${userLogin}`);
      } else {
        await createMutation.mutateAsync(toUserCreateRequest(userValues));
        showToast(`Dodano użytkownika ${userLogin}`);
      }
      onClose();
    } catch {
      // The mutation error is shown inside the form.
    }
  }

  const formErrorMessage =
    saveMutation.error && !isLoginTaken ? describeError(saveMutation.error, USER_SAVE_ERROR_MESSAGES) : undefined;

  return (
    <SidePanel title={editedUser ? "Edycja użytkownika" : "Nowy użytkownik"} icon={UserRound} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Imię"
            isRequired
            value={userValues.firstName}
            onChange={(event) => setUserField("firstName", event.target.value)}
            error={userErrors.firstName}
            maxLength={80}
          />
          <TextField
            label="Drugie imię"
            value={userValues.secondName}
            onChange={(event) => setUserField("secondName", event.target.value)}
            maxLength={80}
          />
        </div>
        <TextField
          label="Nazwisko"
          isRequired
          value={userValues.lastName}
          onChange={(event) => setUserField("lastName", event.target.value)}
          error={userErrors.lastName}
          maxLength={80}
        />
        <TextField
          label="Login"
          isRequired
          autoComplete="off"
          value={userValues.login}
          onChange={(event) => {
            setUserField("login", event.target.value);
            if (isLoginTaken) saveMutation.reset();
          }}
          error={userErrors.login ?? (isLoginTaken ? LOGIN_TAKEN_MESSAGE : undefined)}
          maxLength={50}
        />
        <TextField
          label={editedUser ? "Nowe hasło" : "Hasło początkowe"}
          isRequired={!editedUser}
          type="password"
          autoComplete="new-password"
          value={userValues.password}
          onChange={(event) => setUserField("password", event.target.value)}
          error={userErrors.password}
          hint={editedUser ? "Pozostaw puste, aby nie zmieniać hasła" : undefined}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Telefon"
            type="tel"
            value={userValues.contactNumber}
            onChange={(event) => setUserField("contactNumber", event.target.value)}
            maxLength={20}
          />
          <Select
            label="Rola"
            isRequired
            value={userValues.role}
            onChange={(event) => setUserField("role", event.target.value as Role | "")}
            disabled={isOwnAccount}
            error={userErrors.role}
          >
            <option value="">Wybierz rolę</option>
            {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </Select>
        </div>
        <AddressFields
          addressValues={userValues.address}
          onChange={(addressValues) => setUserField("address", addressValues)}
          fieldErrors={addressErrors}
        />
        <Checkbox
          label="Konto aktywne"
          checked={userValues.isActive}
          disabled={isOwnAccount}
          onChange={(event) => setUserField("isActive", event.target.checked)}
        />
        <FormActions
          submitLabel="Zapisz konto"
          onCancel={onClose}
          isPending={saveMutation.isPending}
          errorMessage={formErrorMessage}
        />
      </form>
    </SidePanel>
  );
}
