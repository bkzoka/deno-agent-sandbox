export type Permission = "net" | "read" | "write" | "run" | "env";
export type PermissionChecker = (
  permission: Permission,
  resource?: string,
) => Promise<boolean>;

/** Consulta a permissão real do binário, opcionalmente limitada ao recurso. */
export const denoPermissionChecker: PermissionChecker = async (
  permission,
  resource,
) => {
  try {
    let descriptor: Deno.PermissionDescriptor;
    switch (permission) {
      case "net":
        descriptor = resource === undefined
          ? { name: "net" }
          : { name: "net", host: resource };
        break;
      case "read":
      case "write":
        descriptor = resource === undefined
          ? { name: permission }
          : { name: permission, path: resource };
        break;
      case "env":
        descriptor = resource === undefined
          ? { name: "env" }
          : { name: "env", variable: resource };
        break;
      case "run":
        descriptor = resource === undefined
          ? { name: "run" }
          : { name: "run", command: resource };
        break;
    }
    return (await Deno.permissions.query(descriptor)).state === "granted";
  } catch {
    // Entradas inválidas e descritores não suportados falham de forma fechada.
    return false;
  }
};

/** Checker determinístico para testes e simulações. */
export function staticChecker(granted: readonly Permission[]): PermissionChecker {
  const set = new Set(granted);
  return (permission) => Promise.resolve(set.has(permission));
}
