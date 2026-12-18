import type { Role } from "../../auth/roles";
import {
  getAddressFormValues,
  toAddressRequest,
  validateAddressValues,
  type AddressFieldErrors,
  type AddressFormValues,
} from "../addresses/addressForm";
import type { UserCreateRequest, UserResponse, UserUpdateRequest } from "./api";

export type UserFormValues = {
  firstName: string;
  secondName: string;
  lastName: string;
  login: string;
  password: string;
  contactNumber: string;
  role: Role | "";
  isActive: boolean;
  address: AddressFormValues;
};

export type UserFieldErrors = Partial<Record<Exclude<keyof UserFormValues, "address" | "isActive">, string>>;

// Form values prefilled from a stored user, or empty for a new one.
export function getUserFormValues(user: UserResponse | undefined): UserFormValues {
  return {
    firstName: user?.firstName ?? "",
    secondName: user?.secondName ?? "",
    lastName: user?.lastName ?? "",
    login: user?.login ?? "",
    password: "",
    contactNumber: user?.contactNumber ?? "",
    role: user?.role ?? "",
    isActive: user?.isActive ?? true,
    address: getAddressFormValues(user?.address),
  };
}

// Required-field errors of the user and the address parts; the password is required only for a new user.
export function validateUserValues(
  userValues: UserFormValues,
  isNewUser: boolean,
): { userErrors: UserFieldErrors; addressErrors: AddressFieldErrors } {
  const userErrors: UserFieldErrors = {};
  if (!userValues.firstName.trim()) userErrors.firstName = "Podaj imię";
  if (!userValues.lastName.trim()) userErrors.lastName = "Podaj nazwisko";
  if (!userValues.login.trim()) userErrors.login = "Podaj login";
  if (isNewUser && !userValues.password) userErrors.password = "Podaj hasło";
  if (!userValues.role) userErrors.role = "Wybierz rolę";
  return { userErrors, addressErrors: validateAddressValues(userValues.address) };
}

// Fields shared by the create and update request bodies.
function getUserRequestFields(userValues: UserFormValues) {
  return {
    login: userValues.login.trim(),
    firstName: userValues.firstName.trim(),
    secondName: userValues.secondName.trim() || null,
    lastName: userValues.lastName.trim(),
    contactNumber: userValues.contactNumber.trim() || null,
    role: userValues.role as Role,
    isActive: userValues.isActive,
    address: toAddressRequest(userValues.address),
  };
}

// Create request body from valid form values.
export function toUserCreateRequest(userValues: UserFormValues): UserCreateRequest {
  return { ...getUserRequestFields(userValues), password: userValues.password };
}

// Update request body; the password is sent only when the admin typed a new one.
export function toUserUpdateRequest(userValues: UserFormValues): UserUpdateRequest {
  const userRequestFields = getUserRequestFields(userValues);
  return userValues.password ? { ...userRequestFields, password: userValues.password } : userRequestFields;
}
