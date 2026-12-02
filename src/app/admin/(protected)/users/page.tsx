"use client";

import React, { useEffect, useState } from "react";
import { Shield } from "lucide-react";

interface UserRow {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  lastLoginAt: string | null;
  role: { code: string; name: string };
}

interface RoleRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  _count: { users: number };
  permissions: Array<{ permission: { code: string } }>;
}

export default function UsersAndRolesPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [newUser, setNewUser] = useState({ email: "", name: "", password: "", roleCode: "REPORTER" });
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const d = await res.json();
      setUsers(d.users || []);
      setRoles(d.roles || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    const d = await res.json();
    if (res.ok) {
      setNewUser({ email: "", name: "", password: "", roleCode: "REPORTER" });
      setMsg("User created successfully.");
      load();
    } else {
      setMsg(d.error || "Failed to create user");
    }
  };

  const toggleActive = async (u: UserRow) => {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    load();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2">
        <Shield className="h-6 w-6 text-[var(--accent-crimson)]" />
        <h1 className="text-2xl font-extrabold">User Management &amp; RBAC Roles</h1>
      </div>

      {msg && <div className="rounded border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">{msg}</div>}

      <form onSubmit={createUser} className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-xs sm:grid-cols-5">
        <input required placeholder="Full Name *" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
        <input required type="email" placeholder="Email *" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
        <input required type="password" minLength={10} placeholder="Password (min 10 chars) *" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
        <select value={newUser.roleCode} onChange={(e) => setNewUser({ ...newUser, roleCode: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2">
          <option value="REPORTER">REPORTER</option>
          <option value="EDITOR">EDITOR</option>
          <option value="AD_MANAGER">AD_MANAGER</option>
          <option value="MEDIA_MANAGER">MEDIA_MANAGER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
        </select>
        <button type="submit" className="rounded bg-[var(--accent-crimson)] px-4 py-2 font-bold text-white">+ Add User</button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-4 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-bold">{u.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{u.email}</p>
                </td>
                <td className="px-4 py-3 font-bold text-[var(--accent-crimson)]">{u.role.code}</td>
                <td className="px-4 py-3">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "Never"}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleActive(u)}
                    className={`rounded px-3 py-1 font-bold ${u.isActive ? "bg-emerald-600 text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"}`}
                  >
                    {u.isActive ? "Active" : "Suspended"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <h2 className="mb-4 text-base font-bold">Role &amp; Permission Matrix</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roles.map((r) => (
            <div key={r.id} className="rounded-lg border border-[var(--border-hairline)] p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[var(--accent-crimson)]">{r.code}</span>
                <span className="text-[var(--text-muted)]">{r._count.users} users</span>
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">{r.description}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {r.permissions.map((p) => (
                  <span key={p.permission.code} className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px]">
                    {p.permission.code}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
