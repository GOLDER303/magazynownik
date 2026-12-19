import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { apiFetch } from "../../api/client";
import { describeError } from "../../api/errors";
import { ROLE_LABELS } from "../../auth/roles";
import { Button } from "../../ui/Button";
import { ErrorState } from "../../ui/ErrorState";
import { PageHeader } from "../../ui/PageHeader";
import { Spinner } from "../../ui/Spinner";
import { TextField } from "../../ui/TextField";
import { useToast } from "../../ui/toastContext";
import type { UserResponse } from "../users/api";
import { useMyProfile } from "./api";
import { getPasswordFormErrors, type PasswordFormErrors, type PasswordFormValues } from "./passwordForm";

const EMPTY_PASSWORD_FORM: PasswordFormValues = { currentPassword: "", newPassword: "", repeatedPassword: "" };
const WRONG_CURRENT_PASSWORD_MESSAGE = "Nieprawidłowe obecne hasło";

// Label and value pair of the read-only data list.
function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold text-ink">{value || "—"}</dd>
    </div>
  );
}

// Single line address text.
function getAddressText(address: UserResponse["address"]): string {
  const streetText = [address.street, [address.buildingNumber, address.apartmentNumber].filter(Boolean).join("/")].filter(Boolean).join(" ");
  return streetText;
}

// Form changing the signed in user's password.
function PasswordForm() {
  const { showToast } = useToast();
  const [passwordFormValues, setPasswordFormValues] = useState(EMPTY_PASSWORD_FORM);
  const [passwordFormErrors, setPasswordFormErrors] = useState<PasswordFormErrors>({});
  const changePasswordMutation = useMutation({
    mutationFn: (passwordRequest: { currentPassword: string; newPassword: string }) =>
      apiFetch<void>("/me/password", { method: "POST", body: passwordRequest }),
  });

  // Updates one field and clears its error.
  function setPasswordField(fieldName: keyof PasswordFormValues, fieldValue: string) {
    setPasswordFormValues((previousValues) => ({ ...previousValues, [fieldName]: fieldValue }));
    setPasswordFormErrors((previousErrors) => ({ ...previousErrors, [fieldName]: undefined }));
  }

  // Validates and sends the new password.
  function submitPasswordForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = getPasswordFormErrors(passwordFormValues);
    setPasswordFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    changePasswordMutation.mutate(
      { currentPassword: passwordFormValues.currentPassword, newPassword: passwordFormValues.newPassword },
      {
        onSuccess: () => {
          setPasswordFormValues(EMPTY_PASSWORD_FORM);
          showToast("Hasło zostało zmienione");
        },
        onError: (mutationError) =>
          setPasswordFormErrors({ currentPassword: describeError(mutationError, { 400: WRONG_CURRENT_PASSWORD_MESSAGE }) }),
      },
    );
  }

  return (
    <section aria-label="Zmiana hasła" className="rounded-xl border border-line bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-ink">Zmiana hasła</h2>
      <form onSubmit={submitPasswordForm} noValidate className="flex max-w-sm flex-col gap-4">
        <TextField
          label="Obecne hasło"
          type="password"
          autoComplete="current-password"
          value={passwordFormValues.currentPassword}
          error={passwordFormErrors.currentPassword}
          onChange={(event) => setPasswordField("currentPassword", event.target.value)}
        />
        <TextField
          label="Nowe hasło"
          type="password"
          autoComplete="new-password"
          hint="Co najmniej 8 znaków"
          value={passwordFormValues.newPassword}
          error={passwordFormErrors.newPassword}
          onChange={(event) => setPasswordField("newPassword", event.target.value)}
        />
        <TextField
          label="Powtórz nowe hasło"
          type="password"
          autoComplete="new-password"
          value={passwordFormValues.repeatedPassword}
          error={passwordFormErrors.repeatedPassword}
          onChange={(event) => setPasswordField("repeatedPassword", event.target.value)}
        />
        <Button type="submit" disabled={changePasswordMutation.isPending} className="h-10 self-start">
          Zmień hasło
        </Button>
      </form>
    </section>
  );
}

// Read-only personal data and address plus the change password form.
export function ProfilePage() {
  const profileQuery = useMyProfile();

  return (
    <>
      <PageHeader title="Mój profil" description="Dane konta. Zmiany danych zgłoś administratorowi." />
      {profileQuery.isPending ? (
        <div className="flex justify-center p-8">
          <Spinner />
        </div>
      ) : profileQuery.error ? (
        <ErrorState message={describeError(profileQuery.error)} onRetry={() => profileQuery.refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <section aria-label="Dane osobowe" className="rounded-xl border border-line bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-ink">Dane osobowe</h2>
            <dl className="grid grid-cols-3 gap-4 text-sm">
              <DataRow label="Imię" value={profileQuery.data.firstName} />
              <DataRow label="Drugie imię" value={profileQuery.data.secondName ?? ""} />
              <DataRow label="Nazwisko" value={profileQuery.data.lastName} />
              <DataRow label="Login" value={profileQuery.data.login} />
              <DataRow label="Telefon" value={profileQuery.data.contactNumber ?? ""} />
              <DataRow label="Rola" value={ROLE_LABELS[profileQuery.data.role]} />
              <DataRow label="Adres" value={getAddressText(profileQuery.data.address)} />
              <DataRow label="Kod pocztowy i miasto" value={`${profileQuery.data.address.postalCode} ${profileQuery.data.address.city.name}`} />
              <DataRow label="Kraj" value={profileQuery.data.address.city.country.name} />
            </dl>
          </section>
          <PasswordForm />
        </div>
      )}
    </>
  );
}
