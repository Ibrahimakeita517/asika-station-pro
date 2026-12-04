export type TenantRole =
  | "ADMIN"
  | "SUPERADMIN"
  | "PDG"
  | "CONTROLEUR"
  | "GERANT"
  | "POMPISTE";

export type TenantPrincipal = {
  role: string;
  companyId: string | null;
  stationId: string | null;
};

export type TenantStation = {
  id: string;
  companyId: string;
};

export function isCompanyStatusAccessible(status: string) {
  return status === "ACTIVE" || status === "TRIAL";
}

export function canControllerCreateCompanyRole(role: string) {
  return role === "GERANT" || role === "POMPISTE";
}

export function canAccessTenantStation(
  user: TenantPrincipal,
  station: TenantStation,
) {
  if (!user.companyId || user.companyId !== station.companyId) return false;

  if (["ADMIN", "SUPERADMIN", "PDG", "CONTROLEUR"].includes(user.role)) {
    return true;
  }

  return ["GERANT", "POMPISTE"].includes(user.role) &&
    user.stationId === station.id;
}
