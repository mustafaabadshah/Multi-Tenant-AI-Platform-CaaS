"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  LayoutDashboard,
  Building2,
  Users,
  Bot,
  Database,
  History,
  Key,
  Settings,
  ChevronDown,
  PlusCircle,
  LogOut,
  ExternalLink,
  Activity,
  MessageSquare,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Network,
  FlaskConical,
  UserCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import Spinner from "@/components/ui/Spinner";

function BrandMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 22 22" fill="none" className="shrink-0" aria-hidden="true">
      <circle cx="11" cy="11" r="11" fill="#5b7cf0" />
      <path
        d="M5 10.2c2.3-1.6 4.7-1.6 7 0s4.7 1.6 7 0"
        stroke="#ffffff"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <path
        d="M5 14.2c2.3-1.6 4.7-1.6 7 0s4.7 1.6 7 0"
        stroke="#ffffff"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, activeWorkspace, workspaces, switchWorkspace, refreshWorkspaces, logout, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [showCreateWorkspaceModal, setShowCreateWorkspaceModal] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [newWsType, setNewWsType] = useState<"INDIVIDUAL" | "ORGANIZATION">("ORGANIZATION");
  const [creatingWs, setCreatingWs] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [isLoading, user, router]);

  const isAdvancedRoute = [
    "/dashboard/integrations",
    "/dashboard/evaluations",
    "/dashboard/beta",
    "/dashboard/observability",
    "/dashboard/providers",
    "/dashboard/audit",
  ].some((route) => pathname.startsWith(route));

  const [advancedOpen, setAdvancedOpen] = useState(isAdvancedRoute);

  useEffect(() => {
    if (isAdvancedRoute) {
      setAdvancedOpen(true);
    }
  }, [isAdvancedRoute]);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center caas-atmo-bg">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" />
          <p className="text-[#1d2f4f]/70 text-sm">
            {isLoading ? "Loading workspace..." : "Redirecting to sign in..."}
          </p>
        </div>
      </div>
    );
  }

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setCreatingWs(true);
    try {
      const created = await api.createWorkspace({
        name: newWsName.trim(),
        type: newWsType,
      });
      await refreshWorkspaces();
      await switchWorkspace(created.id);
      setShowCreateWorkspaceModal(false);
      setNewWsName("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to create workspace");
    } finally {
      setCreatingWs(false);
    }
  };

  const mainNavItems = [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "Chat", href: "/dashboard/conversations", icon: MessageSquare },
    { label: "Assistants", href: "/dashboard/assistants", icon: Bot },
    { label: "Knowledge", href: "/dashboard/knowledge", icon: Database },
  ];

  const managementNavItems = [
    { label: "Team", href: "/dashboard/employees", icon: Users },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  const advancedNavItems = [
    { label: "Tools & MCP", href: "/dashboard/integrations", icon: Network },
    { label: "Evaluations", href: "/dashboard/evaluations", icon: FlaskConical },
    { label: "Beta Quality", href: "/dashboard/beta", icon: UserCheck },
    { label: "Observability", href: "/dashboard/observability", icon: Activity },
    { label: "Providers & Keys", href: "/dashboard/providers", icon: Key },
    { label: "Audit Logs", href: "/dashboard/audit", icon: History },
  ];

  const renderNavList = (items: typeof mainNavItems, collapsed = false) => {
    return items.map((item) => {
      const Icon = item.icon;
      const isActive =
        item.href === "/dashboard"
          ? pathname === "/dashboard"
          : pathname.startsWith(item.href);

      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMobileMenuOpen(false)}
          title={collapsed ? item.label : undefined}
          className={`flex items-center justify-between gap-3 px-3 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
            collapsed ? "justify-center px-2" : ""
          } ${
            isActive
              ? "bg-white/14 text-white font-semibold shadow-xs"
              : "text-white/70 hover:bg-white/8 hover:text-white"
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <Icon size={17} className={`shrink-0 ${isActive ? "text-[#8fe6f4]" : "text-white/55"}`} />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </span>
          {!collapsed && isActive && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-[#2fe0d0] shadow-[0_0_8px_rgba(47,224,208,0.85)] shrink-0"
              aria-hidden="true"
            />
          )}
        </Link>
      );
    });
  };

  const renderNavItems = (collapsed = false) => {
    return (
      <nav className="space-y-4 px-2.5">
        {/* Workspace Core */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-3 text-[10px] font-semibold uppercase tracking-widest text-white/40">
              Workspace
            </div>
          )}
          {renderNavList(mainNavItems, collapsed)}
        </div>

        {/* Management */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-3 text-[10px] font-semibold uppercase tracking-widest text-white/40">
              Management
            </div>
          )}
          {renderNavList(managementNavItems, collapsed)}
        </div>

        {/* Advanced (Collapsible) */}
        <div className="space-y-1">
          {!collapsed ? (
            <button
              type="button"
              onClick={() => setAdvancedOpen(!advancedOpen)}
              className="w-full px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-white/40 hover:text-white/75 flex items-center justify-between cursor-pointer"
            >
              <span>Advanced</span>
              <ChevronDown
                size={12}
                className={`transition-transform duration-150 ${advancedOpen ? "rotate-0" : "-rotate-90"}`}
              />
            </button>
          ) : (
            <div className="border-t border-white/10 my-2 pt-2" />
          )}

          {(!collapsed ? advancedOpen : true) && (
            <div className="space-y-0.5">
              {renderNavList(advancedNavItems, collapsed)}
            </div>
          )}
        </div>
      </nav>
    );
  };

  return (
    <div className="min-h-screen caas-atmo-bg flex text-[#0b1d3a]">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0b1d3a]/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#0e1f3d] text-white border-r border-white/12 transform transition-transform duration-200 ease-in-out lg:hidden flex flex-col justify-between ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Mobile Header */}
          <div className="h-16 px-4 border-b border-white/12 flex items-center justify-between">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5"
              onClick={() => setMobileMenuOpen(false)}
            >
              <BrandMark />
              <div className="truncate">
                <span className="font-semibold text-white text-sm tracking-tight block">CaaS</span>
                <span className="text-[10px] text-[#8fe6f4]/80 block">Multi-Tenant AI</span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10"
            >
              <X size={18} />
            </button>
          </div>

          {/* Mobile Nav */}
          <div className="p-3 overflow-y-auto max-h-[calc(100vh-140px)]">
            {renderNavItems(false)}
          </div>
        </div>

        {/* Mobile User Footer */}
        <div className="p-3 border-t border-white/12 bg-[#0b1830]">
          <div className="flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <span className="text-xs font-semibold text-white truncate block">{user.full_name}</span>
              <span className="text-[11px] text-white/60 truncate block">{user.email}</span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="p-1.5 rounded-full text-white/60 hover:text-red-300 hover:bg-white/10 transition-colors"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden lg:flex flex-col justify-between shrink-0 bg-[#0e1f3d] text-white border-r border-white/12 transition-all duration-200 sticky top-0 h-screen ${
          isCollapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="flex flex-col min-h-0">
          {/* Sidebar Header */}
          <div className="h-16 px-3.5 border-b border-white/12 flex items-center justify-between">
            {!isCollapsed ? (
              <Link href="/" className="flex items-center gap-2.5 min-w-0 px-1" title="Back to Home">
                <BrandMark />
                <div className="truncate">
                  <span className="font-semibold text-white text-sm block tracking-tight truncate">
                    CaaS
                  </span>
                  <span className="text-[10px] text-[#8fe6f4]/80 block truncate">
                    Multi-Tenant AI
                  </span>
                </div>
              </Link>
            ) : (
              <Link href="/" className="mx-auto" title="CaaS Home">
                <BrandMark />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1.5 rounded-full text-white/55 hover:text-white hover:bg-white/10 transition-colors"
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>

          {/* Workspace Switcher */}
          {!isCollapsed ? (
            <div className="p-3 border-b border-white/10 relative">
              <button
                type="button"
                onClick={() => setWorkspaceMenuOpen(!workspaceMenuOpen)}
                className="w-full p-2.5 rounded-2xl bg-white/8 border border-white/12 hover:border-white/25 transition-colors flex items-center justify-between text-left cursor-pointer group"
              >
                <div className="min-w-0 pr-2">
                  <span className="text-[10px] uppercase font-semibold text-white/45 block tracking-wider">
                    Workspace
                  </span>
                  <span className="text-xs font-semibold text-white truncate block">
                    {activeWorkspace?.tenant_name || "Select Workspace"}
                  </span>
                  <span className="text-[10px] text-[#8fe6f4] font-mono block">
                    {activeWorkspace?.tenant_type || "ORGANIZATION"}
                  </span>
                </div>
                <ChevronDown size={14} className="text-white/50 group-hover:text-white shrink-0" />
              </button>

              {/* Workspace Dropdown */}
              {workspaceMenuOpen && (
                <div className="absolute top-full left-3 right-3 mt-1.5 p-1.5 rounded-2xl bg-white text-[#0b1d3a] border border-[#0b1d3a]/10 shadow-xl z-50 animate-fadeIn">
                  <div className="text-[10px] font-semibold text-[#1d2f4f]/55 px-2.5 py-1 uppercase tracking-wider">
                    Available Workspaces
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {workspaces.map((ws) => (
                      <button
                        key={ws.tenant_id}
                        type="button"
                        onClick={() => {
                          switchWorkspace(ws.tenant_id);
                          setWorkspaceMenuOpen(false);
                        }}
                        className={`w-full p-2 rounded-xl text-left text-xs transition-colors flex items-center justify-between cursor-pointer ${
                          ws.tenant_id === activeWorkspace?.tenant_id
                            ? "bg-[#5b7cf0]/12 text-[#0b1d3a] font-semibold"
                            : "text-[#1d2f4f] hover:bg-[#0b1d3a]/5"
                        }`}
                      >
                        <div className="truncate">
                          <span className="block truncate">{ws.tenant_name}</span>
                          <span className="text-[10px] text-[#1d2f4f]/50 block font-mono">
                            {ws.tenant_type}
                          </span>
                        </div>
                        {ws.tenant_id === activeWorkspace?.tenant_id && (
                          <span className="w-2 h-2 rounded-full bg-[#2fe0d0] shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1.5 mt-1 border-t border-[#0b1d3a]/8">
                    <button
                      type="button"
                      onClick={() => {
                        setWorkspaceMenuOpen(false);
                        setShowCreateWorkspaceModal(true);
                      }}
                      className="w-full p-2 rounded-xl text-xs text-[#5b7cf0] hover:bg-[#5b7cf0]/10 flex items-center gap-1.5 font-medium cursor-pointer"
                    >
                      <PlusCircle size={14} />
                      <span>New Workspace</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-2 flex justify-center border-b border-white/10">
              <button
                type="button"
                onClick={() => setIsCollapsed(false)}
                title={`Active: ${activeWorkspace?.tenant_name || "Workspace"}`}
                className="w-10 h-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white hover:bg-white/15"
              >
                <Building2 size={18} />
              </button>
            </div>
          )}

          {/* Nav List */}
          <div className="py-3 overflow-y-auto flex-1">{renderNavItems(isCollapsed)}</div>
        </div>

        {/* Desktop Footer */}
        <div className="p-3 border-t border-white/12 bg-[#0b1830]">
          {!isCollapsed ? (
            <div className="flex items-center justify-between">
              <div className="min-w-0 pr-2">
                <span className="text-xs font-semibold text-white truncate block">{user.full_name}</span>
                <span className="text-[11px] text-white/55 truncate block">{user.email}</span>
                <span className="inline-block mt-1 text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-white/10 text-[#8fe6f4] border border-white/15">
                  {activeWorkspace?.role || "Member"}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Logout"
                className="p-1.5 rounded-full text-white/55 hover:text-red-300 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={logout}
                title="Logout"
                className="p-2 rounded-full text-white/55 hover:text-red-300 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <LogOut size={18} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Frosted Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-md border-b border-[#0b1d3a]/8 px-4 sm:px-6 lg:px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-full text-[#1d2f4f] hover:text-[#0b1d3a] hover:bg-[#0b1d3a]/5 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold text-[#0b1d3a]">
                {activeWorkspace?.tenant_name || "Workspace"}
              </h2>
              <span className="hidden sm:inline-flex text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#0b1d3a]/5 text-[#1d2f4f] border border-[#0b1d3a]/10">
                {activeWorkspace?.tenant_slug}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#2fe0d0]/15 text-[#0b5c55] border border-[#2fe0d0]/40">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2fe0d0] shadow-[0_0_6px_rgba(47,224,208,0.9)]"></span>
                <span>Tenant Isolated</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#1d2f4f]/75">
            <Link
              href="/"
              className="hidden sm:flex items-center gap-1 hover:text-[#5b7cf0] transition-colors font-medium"
            >
              <span>Home</span>
            </Link>
            <div className="hidden sm:block w-px h-4 bg-[#0b1d3a]/10" />
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:flex items-center gap-1 hover:text-[#5b7cf0] transition-colors"
            >
              <span>API Reference</span>
              <ExternalLink size={12} />
            </a>
            <div className="hidden sm:block w-px h-4 bg-[#0b1d3a]/10" />
            <div className="flex items-center gap-1.5 text-[#5b7cf0] font-medium">
              <ShieldCheck size={14} />
              <span className="hidden md:inline">RBAC &amp; BYOK Active</span>
            </div>
          </div>
        </header>

        {/* Page Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">{children}</main>
      </div>

      {/* Create Workspace Modal */}
      {showCreateWorkspaceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1d3a]/45 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white border border-[#0b1d3a]/10 rounded-3xl p-6 max-w-md w-full shadow-[0_24px_60px_-20px_rgba(11,29,58,0.35)]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-[#5b7cf0]/12 text-[#5b7cf0] flex items-center justify-center">
                <Building2 size={20} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#0b1d3a]">Create New Workspace</h3>
                <p className="text-xs text-[#1d2f4f]/65">Add an individual sandbox or organizational tenant</p>
              </div>
            </div>

            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#1d2f4f] mb-1">
                  Workspace Name
                </label>
                <input
                  type="text"
                  required
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="e.g. Apex AI Research or Marketing Team"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#0b1d3a]/15 text-sm text-[#0b1d3a] focus:border-[#5b7cf0] focus:ring-2 focus:ring-[#5b7cf0]/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1d2f4f] mb-1">
                  Workspace Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewWsType("ORGANIZATION")}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      newWsType === "ORGANIZATION"
                        ? "border-[#5b7cf0] bg-[#5b7cf0]/8 text-[#0b1d3a]"
                        : "border-[#0b1d3a]/15 bg-white text-[#1d2f4f]/70 hover:border-[#0b1d3a]/30"
                    }`}
                  >
                    <span className="font-semibold text-xs block">Organization</span>
                    <span className="text-[10px] text-[#1d2f4f]/55">Multi-department &amp; team</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewWsType("INDIVIDUAL")}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      newWsType === "INDIVIDUAL"
                        ? "border-[#5b7cf0] bg-[#5b7cf0]/8 text-[#0b1d3a]"
                        : "border-[#0b1d3a]/15 bg-white text-[#1d2f4f]/70 hover:border-[#0b1d3a]/30"
                    }`}
                  >
                    <span className="font-semibold text-xs block">Individual</span>
                    <span className="text-[10px] text-[#1d2f4f]/55">Solo workspace</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#0b1d3a]/8">
                <button
                  type="button"
                  onClick={() => setShowCreateWorkspaceModal(false)}
                  className="px-4 py-2 rounded-full text-xs font-medium text-[#1d2f4f] hover:bg-[#0b1d3a]/5 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingWs}
                  className="px-5 py-2 rounded-full bg-[#0b1d3a] hover:bg-[#1d2f4f] text-white font-medium text-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {creatingWs ? "Creating..." : "Create Workspace"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
