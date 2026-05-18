"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AuthUser } from "@/lib/auth/types";
import { AssetRecord, PaginatedResponse } from "@/lib/console-types";
import { AssetFormModal } from "@/components/console/asset-form-modal";
import { DeleteConfirmModal } from "@/components/console/delete-confirm-modal";

const navItems = [
  "Dashboard",
  "Assets",
  "Work Orders",
  "Tickets",
  "Schedules",
  "Parts",
  "Reports",
  "Audit Logs",
];

const kpis = [
  { label: "Total Assets", field: "assets" },
  { label: "Active Assets", field: "activeAssets" },
  { label: "Maintenance Assets", field: "maintenanceAssets" },
  { label: "High Criticality", field: "criticalAssets" },
] as const;

export function ConsoleShell() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeNav, setActiveNav] = useState("Assets");
  const [formOpen, setFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<AssetRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssetRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadAssets = async (authToken: string) => {
    setTableLoading(true);

    try {
      const result = await apiRequest<PaginatedResponse<AssetRecord>>("/assets?limit=100", {
        token: authToken,
      });
      setAssets(result.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load assets");
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    const authToken = authStorage.getToken();

    if (!authToken) {
      router.replace("/login");
      return;
    }

    setToken(authToken);

    apiRequest<AuthUser>("/auth/me", { token: authToken })
      .then(async (result) => {
        setUser(result);
        await loadAssets(authToken);
        setLoading(false);
      })
      .catch((requestError) => {
        authStorage.clearToken();
        setError(requestError instanceof Error ? requestError.message : "Failed to load session");
        setLoading(false);
        router.replace("/login");
      });
  }, [router]);

  const summary = useMemo(() => {
    const activeAssets = assets.filter((asset) => asset.status === "ACTIVE").length;
    const maintenanceAssets = assets.filter((asset) => asset.status === "IN_MAINTENANCE").length;
    const criticalAssets = assets.filter((asset) => Number(asset.criticalityScore) >= 4).length;

    return {
      assets: assets.length,
      activeAssets,
      maintenanceAssets,
      criticalAssets,
    };
  }, [assets]);

  const handleLogout = () => {
    authStorage.clearToken();
    router.push("/login");
  };

  const handleCreate = () => {
    setEditingAsset(null);
    setFormOpen(true);
  };

  const handleEdit = (asset: AssetRecord) => {
    setEditingAsset(asset);
    setFormOpen(true);
  };

  const handleSubmitAsset = async (payload: Record<string, unknown>) => {
    if (!token) return;

    setActionLoading(true);

    try {
      if (editingAsset) {
        await apiRequest<AssetRecord>(`/assets/${editingAsset.id}`, {
          method: "PATCH",
          token,
          body: payload,
        });
      } else {
        await apiRequest<AssetRecord>("/assets", {
          method: "POST",
          token,
          body: payload,
        });
      }

      await loadAssets(token);
      setFormOpen(false);
      setEditingAsset(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to save asset");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!token || !deleteTarget) return;

    setActionLoading(true);

    try {
      await apiRequest<void>(`/assets/${deleteTarget.id}`, {
        method: "DELETE",
        token,
      });
      await loadAssets(token);
      setDeleteTarget(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to delete asset");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08111f] p-6 text-[#c5d9f7]">
        <div className="rounded-[2rem] border border-[#17304e] bg-[#0d1829] px-8 py-6 shadow-[0_30px_100px_rgba(0,0,0,0.35)]">
          Loading console session...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08111f] p-6 text-[#fca5a5]">
        <div className="rounded-[2rem] border border-[#4b1d2a] bg-[#22111a] px-8 py-6 shadow-[0_30px_100px_rgba(0,0,0,0.35)]">
          {error || "Session not found"}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#08111f] text-[#e8f1ff]">
      <aside className="hidden w-72 border-r border-[#17304e] bg-[#091525] xl:flex xl:flex-col">
        <div className="border-b border-[#17304e] px-8 py-7">
          <p className="text-lg font-black tracking-[0.24em] text-[#60a5fa]">CMMS</p>
          <p className="mt-3 text-sm text-[#88a3c8]">Operations Console</p>
        </div>
        <nav className="flex-1 space-y-2 px-5 py-6">
          {navItems.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setActiveNav(item)}
              className={`flex w-full items-center rounded-[1.2rem] px-4 py-3 text-left text-sm font-semibold transition ${
                activeNav === item
                  ? "bg-[#102746] text-white shadow-[0_18px_40px_rgba(0,0,0,0.24)]"
                  : "text-[#9bb3d6] hover:bg-[#0d1f36]"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>
        <div className="border-t border-[#17304e] px-6 py-5">
          <div className="rounded-[1.4rem] bg-[#0d1f36] p-4">
            <p className="text-sm font-semibold text-[#9bb3d6]">{user.name}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.16em] text-[#60a5fa]">{user.role}</p>
          </div>
        </div>
      </aside>

      <div className="flex-1">
        <header className="border-b border-[#17304e] bg-[#0a1628]">
          <div className="flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <div>
              <p className="font-mono text-sm uppercase tracking-[0.24em] text-[#7db6ff]">Admin Workspace</p>
              <h1 className="mt-2 text-3xl font-black text-white">Asset Management Console</h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-full border border-[#27456b] bg-[#0d1f36] px-4 py-2 text-sm text-[#b7ccec]">
                {user.email}
              </div>
              <button
                type="button"
                onClick={handleCreate}
                className="rounded-full bg-[#2563eb] px-5 py-3 text-sm font-bold text-white"
              >
                Add Asset
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full border border-[#27456b] px-5 py-3 text-sm font-semibold text-[#d9e8ff]"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        <main className="px-6 py-8 lg:px-8">
          {error ? (
            <div className="mb-6 rounded-[1.4rem] border border-[#5c2433] bg-[#26121a] px-5 py-4 text-sm text-[#ffb8c2]">
              {error}
            </div>
          ) : null}

          <section className="grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
            {kpis.map((item) => (
              <div
                key={item.label}
                className="rounded-[1.8rem] border border-[#17304e] bg-[#0d1829] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.28)]"
              >
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#84a2ca]">{item.label}</p>
                <p className="mt-4 text-5xl font-black text-white">{summary[item.field]}</p>
              </div>
            ))}
          </section>

          <section className="mt-8 grid gap-8 2xl:grid-cols-[1.3fr_0.7fr]">
            <div className="rounded-[2rem] border border-[#17304e] bg-[#0d1829] shadow-[0_24px_80px_rgba(0,0,0,0.28)]">
              <div className="flex flex-col gap-4 border-b border-[#17304e] px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="font-mono text-sm uppercase tracking-[0.18em] text-[#7db6ff]">Assets</p>
                  <h2 className="mt-2 text-2xl font-black text-white">Asset register management</h2>
                </div>
                <button
                  type="button"
                  onClick={handleCreate}
                  className="rounded-full border border-[#3566a5] bg-[#0e2a4f] px-4 py-2 text-sm font-semibold text-white"
                >
                  New Asset
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-0">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-[0.18em] text-[#84a2ca]">
                      {["Code", "Name", "Type", "Location", "Status", "Run Hours", "Actions"].map((head) => (
                        <th key={head} className="border-b border-[#17304e] px-6 py-4 font-semibold">
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tableLoading ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-[#9bb3d6]">
                          Loading assets...
                        </td>
                      </tr>
                    ) : assets.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-[#9bb3d6]">
                          No assets available.
                        </td>
                      </tr>
                    ) : (
                      assets.map((asset) => (
                        <tr key={asset.id} className="text-sm text-[#d9e8ff]">
                          <td className="border-b border-[#13263f] px-6 py-5 font-mono text-[#7db6ff]">{asset.assetCode}</td>
                          <td className="border-b border-[#13263f] px-6 py-5">
                            <p className="font-semibold text-white">{asset.name}</p>
                            <p className="mt-1 text-xs text-[#84a2ca]">{asset.serialNumber || "No serial"}</p>
                          </td>
                          <td className="border-b border-[#13263f] px-6 py-5">{asset.equipmentType}</td>
                          <td className="border-b border-[#13263f] px-6 py-5">{asset.location}</td>
                          <td className="border-b border-[#13263f] px-6 py-5">
                            <span className="rounded-full bg-[#102746] px-3 py-2 text-xs font-semibold text-[#93c5fd]">
                              {asset.status}
                            </span>
                          </td>
                          <td className="border-b border-[#13263f] px-6 py-5">{asset.runHours}</td>
                          <td className="border-b border-[#13263f] px-6 py-5">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => handleEdit(asset)}
                                className="rounded-full border border-[#27456b] px-3 py-2 text-xs font-semibold text-[#d9e8ff]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(asset)}
                                className="rounded-full border border-[#5a2535] px-3 py-2 text-xs font-semibold text-[#ffb8c2]"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-6">
              <section className="rounded-[2rem] border border-[#17304e] bg-[#0d1829] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.28)]">
                <p className="font-mono text-sm uppercase tracking-[0.18em] text-[#7db6ff]">Current Module</p>
                <h2 className="mt-3 text-2xl font-black text-white">{activeNav}</h2>
                <p className="mt-4 leading-7 text-[#9bb3d6]">
                  This console is isolated from the landing site and styled as an internal management workspace. The first connected management module is asset CRUD with modal create, edit and delete actions.
                </p>
              </section>

              <section className="rounded-[2rem] border border-[#17304e] bg-[#0d1829] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.28)]">
                <p className="font-mono text-sm uppercase tracking-[0.18em] text-[#7db6ff]">Management Actions</p>
                <div className="mt-5 grid gap-3">
                  {[
                    "Add asset from modal form",
                    "Edit asset details in place",
                    "Delete asset with confirmation",
                    "Load data from CMMS backend API",
                  ].map((item) => (
                    <div key={item} className="rounded-[1.2rem] border border-[#17304e] bg-[#0f2038] px-4 py-4 text-sm text-[#d9e8ff]">
                      {item}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </section>
        </main>
      </div>

      <AssetFormModal
        key={editingAsset?.id ?? "new-asset"}
        open={formOpen}
        asset={editingAsset}
        loading={actionLoading}
        onClose={() => {
          if (actionLoading) return;
          setFormOpen(false);
          setEditingAsset(null);
        }}
        onSubmit={handleSubmitAsset}
      />

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete ${deleteTarget.name}?` : "Delete asset?"}
        description="This action removes the selected asset from the register. Use with caution because asset history references can be affected."
        loading={actionLoading}
        onCancel={() => {
          if (actionLoading) return;
          setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
