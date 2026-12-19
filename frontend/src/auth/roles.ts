export type Role = "admin" | "warehouseman" | "worker";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator techniczny",
  warehouseman: "Magazynier",
  worker: "Pracownik budowlany",
};
