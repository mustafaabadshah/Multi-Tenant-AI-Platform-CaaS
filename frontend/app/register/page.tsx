"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Lock, Mail, User, Building2, ShieldCheck, UserCheck } from "lucide-react";
import BowlGlowCanvas from "@/components/landing/BowlGlowCanvas";
import HaldenButton from "@/components/landing/HaldenButton";
import "@/components/landing/landing.css";

export default function RegisterPage() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isOrg, setIsOrg] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register({
        email,
        password,
        full_name: fullName,
        organization_name: isOrg && orgName.trim() ? orgName.trim() : undefined,
      });
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to create account. Please verify your details.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="halden-root ready flex min-h-screen items-center justify-center p-4 pt-28 pb-12">
      <BowlGlowCanvas staticMode />

      {/* Floating Pill Navbar */}
      <header className="halden-nav">
        <Link href="/" className="halden-brand" aria-label="CaaS AI Platform Home">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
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
          <span>CaaS</span>
        </Link>

        <div className="halden-nav-right">
          <Link href="/login" className="halden-login">
            Login
          </Link>
        </div>
      </header>

      <div className="relative z-10 w-full max-w-md">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-7 text-center">
          <h1 className="text-3xl font-normal tracking-tight text-[#0b1d3a]">
            Launch <span className="text-[#5b7cf0] font-medium">Hal</span> for your team
          </h1>
          <p className="text-sm text-[#1d2f4f]/75 mt-1.5">
            Create an Enterprise or Individual AI Workspace
          </p>
        </div>

        {/* Register Card */}
        <div className="bg-white/95 backdrop-blur-sm border border-[#0b1d3a]/10 rounded-3xl p-7 shadow-[0_18px_50px_-24px_rgba(11,29,58,0.22)]">
          <div className="mb-6">
            <h2 className="text-lg font-medium text-[#0b1d3a]">Get started in minutes</h2>
            <p className="text-xs text-[#1d2f4f]/65 mt-1">
              Select your workspace type and configure your primary AI tenant.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0"></span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#1d2f4f] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#1d2f4f]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#0b1d3a]/15 focus:border-[#5b7cf0] focus:ring-2 focus:ring-[#5b7cf0]/20 text-sm text-[#0b1d3a] placeholder:text-[#1d2f4f]/35 transition outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1d2f4f] mb-1.5">
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#1d2f4f]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@enterprise.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#0b1d3a]/15 focus:border-[#5b7cf0] focus:ring-2 focus:ring-[#5b7cf0]/20 text-sm text-[#0b1d3a] placeholder:text-[#1d2f4f]/35 transition outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1d2f4f] mb-1.5">
                Password (min 8 characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#1d2f4f]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#0b1d3a]/15 focus:border-[#5b7cf0] focus:ring-2 focus:ring-[#5b7cf0]/20 text-sm text-[#0b1d3a] placeholder:text-[#1d2f4f]/35 transition outline-none"
                />
              </div>
            </div>

            {/* Workspace Type Selector */}
            <div className="pt-2">
              <label className="block text-xs font-medium text-[#1d2f4f] mb-2">
                Workspace Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsOrg(false)}
                  className={`p-3 rounded-xl border text-left transition flex flex-col gap-1 cursor-pointer ${
                    !isOrg
                      ? "border-[#5b7cf0] bg-[#5b7cf0]/5 text-[#0b1d3a] ring-1 ring-[#5b7cf0]/20"
                      : "border-[#0b1d3a]/15 bg-white text-[#1d2f4f]/70 hover:border-[#0b1d3a]/30 hover:bg-gray-50"
                  }`}
                >
                  <UserCheck className="w-4 h-4 text-[#5b7cf0]" />
                  <span className="text-xs font-semibold">Individual</span>
                  <span className="text-[10px] text-[#1d2f4f]/55">Personal AI sandbox</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsOrg(true)}
                  className={`p-3 rounded-xl border text-left transition flex flex-col gap-1 cursor-pointer ${
                    isOrg
                      ? "border-[#5b7cf0] bg-[#5b7cf0]/5 text-[#0b1d3a] ring-1 ring-[#5b7cf0]/20"
                      : "border-[#0b1d3a]/15 bg-white text-[#1d2f4f]/70 hover:border-[#0b1d3a]/30 hover:bg-gray-50"
                  }`}
                >
                  <Building2 className="w-4 h-4 text-[#5b7cf0]" />
                  <span className="text-xs font-semibold">Organization</span>
                  <span className="text-[10px] text-[#1d2f4f]/55">Team with departments</span>
                </button>
              </div>
            </div>

            {/* Organization Name Field (conditional) */}
            {isOrg && (
              <div className="pt-1">
                <label className="block text-xs font-medium text-[#1d2f4f] mb-1.5">
                  Company / Organization Name
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-[#1d2f4f]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required={isOrg}
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Acme Global Inc"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#0b1d3a]/15 focus:border-[#5b7cf0] focus:ring-2 focus:ring-[#5b7cf0]/20 text-sm text-[#0b1d3a] placeholder:text-[#1d2f4f]/35 transition outline-none"
                  />
                </div>
              </div>
            )}

            <div className="pt-3">
              <HaldenButton
                type="submit"
                disabled={submitting}
                label={submitting ? "Creating workspace..." : "Create Workspace"}
                className="w-full justify-between"
              />
            </div>
          </form>

          {/* Footer link */}
          <div className="mt-6 text-center">
            <p className="text-xs text-[#1d2f4f]/65">
              Already have an account?{" "}
              <Link href="/login" className="text-[#5b7cf0] hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </div>

        {/* Security badge */}
        <div className="flex items-center justify-center gap-2 mt-6 text-xs text-[#1d2f4f]/60">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Zero-Trust Multi-Tenant Isolation &amp; Argon2id Encrypted</span>
        </div>
      </div>
    </div>
  );
}
