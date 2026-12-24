import {
  MODULES,
  type CrudAction,
  type ModuleName,
  type PermissionMatrix,
  type Role,
} from "./types";

export function emptyPermissions(): PermissionMatrix {
  return MODULES.reduce((acc, module) => {
    acc[module] = { create: false, read: false, update: false, delete: false };
    return acc;
  }, {} as PermissionMatrix);
}

export function fullPermissions(): PermissionMatrix {
  return MODULES.reduce((acc, module) => {
    acc[module] = { create: true, read: true, update: true, delete: true };
    return acc;
  }, {} as PermissionMatrix);
}

export function readOnlyPermissions(): PermissionMatrix {
  return MODULES.reduce((acc, module) => {
    acc[module] = { create: false, read: true, update: false, delete: false };
    return acc;
  }, {} as PermissionMatrix);
}

export function editorPermissions(): PermissionMatrix {
  const permissions = emptyPermissions();
  permissions.campaigns = { create: true, read: true, update: true, delete: true };
  permissions.media = { create: true, read: true, update: true, delete: true };
  permissions.contacts = { create: false, read: true, update: false, delete: false };
  permissions.segments = { create: false, read: true, update: false, delete: false };
  permissions.branding = { create: false, read: true, update: false, delete: false };
  permissions.logs = { create: false, read: true, update: false, delete: false };
  return permissions;
}

export function contactsManagerPermissions(): PermissionMatrix {
  const permissions = emptyPermissions();
  permissions.contacts = { create: true, read: true, update: true, delete: true };
  permissions.segments = { create: true, read: true, update: true, delete: true };
  permissions.campaigns = { create: false, read: true, update: false, delete: false };
  permissions.logs = { create: false, read: true, update: false, delete: false };
  return permissions;
}

export function can(
  permissions: PermissionMatrix | undefined,
  module: ModuleName,
  action: CrudAction,
): boolean {
  return Boolean(permissions?.[module]?.[action]);
}

export function systemRoles(now: string): Role[] {
  return [
    {
      id: "role_super_admin",
      name: "Super Admin",
      slug: "super-admin",
      description: "Accès complet à tous les modules.",
      isSystem: true,
      permissions: fullPermissions(),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "role_editor",
      name: "Éditeur",
      slug: "editeur",
      description: "Rédige et programme les campagnes, gère les médias.",
      isSystem: true,
      permissions: editorPermissions(),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "role_contacts",
      name: "Gestionnaire Contacts",
      slug: "gestionnaire-contacts",
      description: "Importe, segmente et maintient la base contacts.",
      isSystem: true,
      permissions: contactsManagerPermissions(),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "role_reader",
      name: "Lecteur",
      slug: "lecteur",
      description: "Consultation seule de l'ensemble des modules.",
      isSystem: true,
      permissions: readOnlyPermissions(),
      createdAt: now,
      updatedAt: now,
    },
  ];
}
