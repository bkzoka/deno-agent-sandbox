export type Permission = "net" | "read" | "write" | "run" | "env";
export type PermissionChecker = (permission: Permission) => Promise<boolean>;

/** Consulta o estado real de permissão dos binários Deno. */
export const denoPermissionChecker: PermissionChecker = async (permission) => {
  const descriptor = { name: permission } as Deno.PermissionDescriptor;
  const status = await Deno.permissions.query(descriptor);
  return status.state === "granted";
};

/** Checker determinístico para testes e simulações. */
export function staticChecker(granted: readonly Permission[]): PermissionChecker {
  const set = new Set(granted);
  return (permission) => Promise.resolve(set.has(permission));
}
