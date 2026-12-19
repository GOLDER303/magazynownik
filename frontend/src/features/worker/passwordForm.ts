export type PasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  repeatedPassword: string;
};

export type PasswordFormErrors = Partial<Record<keyof PasswordFormValues, string>>;

export const MIN_PASSWORD_LENGTH = 8;

// Field errors of the change password form, empty when it is valid.
export function getPasswordFormErrors(passwordFormValues: PasswordFormValues): PasswordFormErrors {
  const passwordFormErrors: PasswordFormErrors = {};
  if (!passwordFormValues.currentPassword) passwordFormErrors.currentPassword = "Podaj obecne hasło";
  if (passwordFormValues.newPassword.length < MIN_PASSWORD_LENGTH) {
    passwordFormErrors.newPassword = `Hasło musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków`;
  }
  if (passwordFormValues.repeatedPassword !== passwordFormValues.newPassword) {
    passwordFormErrors.repeatedPassword = "Hasła nie są takie same";
  }
  return passwordFormErrors;
}
