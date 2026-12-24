"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Input, Label, Modal } from "@/components/ui";
import { MODULES, type PermissionMatrix, type PublicUser, type Role } from "@/lib/types";

export default function UsersPage() {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("");
  const [pending, setPending] = useState<PublicUser | null>(null);
  const [roleName, setRoleName] = useState("");
  const [matrix, setMatrix] = useState<PermissionMatrix | null>(null);

  async function load() {
    const response = await fetch("/api/users");
    const data = await response.json();
    setUsers(data.users || []);
    setRoles(data.roles || []);
    if (!roleId && data.roles?.[0]) setRoleId(data.roles[0].id);
    if (!matrix && data.roles?.[0]) setMatrix(data.roles[0].permissions);
  }

  useEffect(() => {
    fetch("/api/users")
      .then((response) => response.json())
      .then((data) => {
        setUsers(data.users || []);
        setRoles(data.roles || []);
        if (data.roles?.[0]) {
          setRoleId(data.roles[0].id);
          setMatrix(data.roles[0].permissions);
        }
      });
  }, []);

  async function createUser() {
    await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name, password, roleId }),
    });
    setEmail("");
    setName("");
    setPassword("");
    load();
  }

  async function createRole() {
    if (!matrix) return;
    await fetch("/api/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: roleName, description: "Rôle personnalisé", permissions: matrix }),
    });
    setRoleName("");
    load();
  }

  async function saveRole(role: Role) {
    await fetch(`/api/roles/${role.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permissions: role.permissions }),
    });
    load();
  }

  async function remove() {
    if (!pending) return;
    await fetch(`/api/users/${pending.id}`, { method: "DELETE" });
    setPending(null);
    load();
  }

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold">Utilisateurs et droits</h1>
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <Label>Nom</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div>
            <Label>Email</Label>
            <Input value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div>
            <Label>Mot de passe</Label>
            <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          <div>
            <Label>Rôle</Label>
            <select className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm" value={roleId} onChange={(event) => setRoleId(event.target.value)}>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <Button className="mt-3" onClick={createUser}>
          Ajouter
        </Button>
      </Card>
      <Card className="mb-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-[#5F6368]">
              <tr>
                <th className="pb-2 font-medium">Utilisateur</th>
                <th className="pb-2 font-medium">Rôle</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-[#E5E7EB]">
                  <td className="py-3">
                    <p className="font-medium">{user.name}</p>
                    <p className="text-xs text-[#5F6368]">{user.email}</p>
                  </td>
                  <td className="py-3">{user.roleName}</td>
                  <td className="py-3">
                    <Button variant="ghost" onClick={() => setPending(user)}>
                      Supprimer
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <h2 className="text-lg font-semibold">Matrice CRUD</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {roles.map((role) => (
            <Button
              key={role.id}
              variant="secondary"
              onClick={() => {
                setRoleId(role.id);
                setMatrix(role.permissions);
              }}
            >
              {role.name}
            </Button>
          ))}
        </div>
        {matrix ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="pb-2">Module</th>
                  <th>Créer</th>
                  <th>Lire</th>
                  <th>Modifier</th>
                  <th>Supprimer</th>
                </tr>
              </thead>
              <tbody>
                {MODULES.map((module) => (
                  <tr key={module} className="border-t border-[#E5E7EB]">
                    <td className="py-2">{module}</td>
                    {(["create", "read", "update", "delete"] as const).map((action) => (
                      <td key={action}>
                        <input
                          type="checkbox"
                          checked={matrix[module][action]}
                          onChange={(event) =>
                            setMatrix({
                              ...matrix,
                              [module]: { ...matrix[module], [action]: event.target.checked },
                            })
                          }
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  const role = roles.find((item) => item.id === roleId);
                  if (role && matrix) saveRole({ ...role, permissions: matrix });
                }}
              >
                Enregistrer la matrice
              </Button>
              <Input value={roleName} onChange={(event) => setRoleName(event.target.value)} placeholder="Nouveau rôle" className="max-w-xs" />
              <Button onClick={createRole}>Créer un rôle</Button>
            </div>
          </div>
        ) : null}
      </Card>
      <Modal open={Boolean(pending)} title="Supprimer l'utilisateur" onClose={() => setPending(null)}>
        <p className="text-sm text-[#4B4F54]">Confirmer la suppression de {pending?.email} ?</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setPending(null)}>
            Annuler
          </Button>
          <Button variant="danger" onClick={remove}>
            Confirmer
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
