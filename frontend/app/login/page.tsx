"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Lock, Mail, ShieldCheck } from "lucide-react";
import BowlGlowCanvas from "@/components/landing/BowlGlowCanvas";
import HaldenButton from "@/components/landing/HaldenButton";
import "@/components/landing/landing.css";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to sign in. Please check your credentials.");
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
          <Link href="/register" className="halden-login">
            Create workspace
          </Link>
        </div>
      </header>

      <div className="relative z-10 w-full max-w-md">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-7 text-center">
          <h1 className="text-3xl font-normal tracking-tight text-[#0b1d3a]">
            Welcome back to <span className="text-[#5b7cf0] font-medium">Hal</span>
          </h1>
          <p className="text-sm text-[#1d2f4f]/75 mt-1.5">
            Enterprise Multi-Tenant AI Knowledge &amp; Chatbot SaaS
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white/95 backdrop-blur-sm border border-[#0b1d3a]/10 rounded-3xl p-7 shadow-[0_18px_50px_-24px_rgba(11,29,58,0.22)]">
          <div className="mb-6">
            <h2 className="text-lg font-medium text-[#0b1d3a]">Sign in to your workspace</h2>
            <p className="text-xs text-[#1d2f4f]/65 mt-1">
              Enter your email and password to access your AI assistants and knowledge bases.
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
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#1d2f4f]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#0b1d3a]/15 focus:border-[#5b7cf0] focus:ring-2 focus:ring-[#5b7cf0]/20 text-sm text-[#0b1d3a] placeholder:text-[#1d2f4f]/35 transition outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1d2f4f] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#1d2f4f]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#0b1d3a]/15 focus:border-[#5b7cf0] focus:ring-2 focus:ring-[#5b7cf0]/20 text-sm text-[#0b1d3a] placeholder:text-[#1d2f4f]/35 transition outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <HaldenButton
                type="submit"
                disabled={submitting}
                label={submitting ? "Signing in..." : "Sign In"}
                className="w-full justify-between"
              />
            </div>
          </form>

          {/* Footer link */}
          <div className="mt-6 text-center">
            <p className="text-xs text-[#1d2f4f]/65">
              Don&apos;t have an account yet?{" "}
              <Link href="/register" className="text-[#5b7cf0] hover:underline font-medium">
                Create a workspace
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
