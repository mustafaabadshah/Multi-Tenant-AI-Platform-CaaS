"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import BowlGlowCanvas from "@/components/landing/BowlGlowCanvas";
import HaldenButton from "@/components/landing/HaldenButton";
import LogoGrid from "@/components/landing/LogoGrid";
import { paintChars, RevealChar, RGB, splitElementChars } from "@/components/landing/letterReveal";
import "@/components/landing/landing.css";

const NAVY_RGB: RGB = [11, 29, 58]; // #0b1d3a
const LIGHT_ACCENT_RGB: RGB = [63, 124, 255]; // #3f7cff
const WHITE_RGB: RGB = [255, 255, 255]; // #ffffff
const DARK_GHOST_RGB: RGB = [92, 111, 146]; // #5c6f92
const DARK_ACCENT_RGB: RGB = [143, 230, 244]; // #8fe6f4

const SHIP_IMAGE_URL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261029_050506_a830ff21-4c71-4272-bc39-b61cacb54463.png&w=1400&q=85";

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export default function Home() {
  const { user, isLoading } = useAuth();
  const [ready, setReady] = useState(false);

  const navRef = useRef<HTMLElement | null>(null);
  const h1Ref = useRef<HTMLHeadingElement | null>(null);
  const stmtRef = useRef<HTMLParagraphElement | null>(null);
  const splitRef = useRef<HTMLElement | null>(null);
  const h2Ref = useRef<HTMLHeadingElement | null>(null);
  const rowRef = useRef<HTMLDivElement | null>(null);
  const shipRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const h1El = h1Ref.current;
    const stmtEl = stmtRef.current;
    const h2El = h2Ref.current;
    if (!h1El || !stmtEl || !h2El) return;

    const h1Chars: RevealChar[] = splitElementChars(h1El);
    const stmtChars: RevealChar[] = splitElementChars(stmtEl);
    const h2Chars: RevealChar[] = splitElementChars(h2El);

    // Paint all three at p=0 initially
    paintChars(h1Chars, 0, 0.35, NAVY_RGB, LIGHT_ACCENT_RGB, WHITE_RGB);
    paintChars(stmtChars, 0, 0.16, NAVY_RGB, LIGHT_ACCENT_RGB, WHITE_RGB);
    paintChars(h2Chars, 0, 0.35, WHITE_RGB, DARK_ACCENT_RGB, DARK_GHOST_RGB);

    const onScroll = () => {
      const vh = window.innerHeight || 800;
      const q = window.scrollY / vh;

      // Statement rise & reveal
      const s = clamp01((q - 0.69) / 0.74);
      const riseY = 0.205 * Math.pow(1 - s, 2) * vh;
      stmtEl.style.transform = `translateY(${riseY.toFixed(2)}px)`;

      const p = clamp01((q - 0.56) / 2.03);
      paintChars(stmtChars, p, 0.16, NAVY_RGB, LIGHT_ACCENT_RGB, WHITE_RGB);

      // Nav CTA toggle when statement is > 40% revealed
      if (navRef.current) {
        if (p > 0.4) {
          navRef.current.classList.add("on");
        } else {
          navRef.current.classList.remove("on");
        }
      }

      // Dark split reveal & ship scale
      if (splitRef.current) {
        const splitTop = splitRef.current.getBoundingClientRect().top;
        const p2 = clamp01((0.8 - splitTop / vh) / 0.65);
        paintChars(h2Chars, p2, 0.35, WHITE_RGB, DARK_ACCENT_RGB, DARK_GHOST_RGB);

        if (rowRef.current) {
          if (p2 > 0.92) {
            rowRef.current.classList.add("on");
          } else {
            rowRef.current.classList.remove("on");
          }
        }

        if (shipRef.current) {
          const scale = 1.08 - 0.08 * clamp01(1 - splitTop / vh);
          shipRef.current.style.transform = `scale(${scale.toFixed(4)})`;
        }
      }
    };

    let h1Raf = 0;
    const h1Start = performance.now();

    const animateH1 = (now: number) => {
      const p = clamp01((now - h1Start) / 1250);
      paintChars(h1Chars, p, 0.35, NAVY_RGB, LIGHT_ACCENT_RGB, WHITE_RGB);
      if (p < 1) {
        h1Raf = requestAnimationFrame(animateH1);
      }
    };

    const startRaf = requestAnimationFrame(() => {
      setReady(true);
      onScroll();
      h1Raf = requestAnimationFrame(animateH1);
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(startRaf);
      cancelAnimationFrame(h1Raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const primaryHref = !isLoading && user ? "/dashboard" : "/register";
  const primaryLabel = !isLoading && user ? "Open app" : "Get a demo";
  const heroCtaLabel = !isLoading && user ? "Open workspace" : "Get a demo";

  return (
    <div className={`halden-root ${ready ? "ready" : ""}`}>
      <BowlGlowCanvas />

      {/* Floating Pill Navbar */}
      <header className="halden-nav" id="nav" ref={navRef}>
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

        <nav className="halden-links" aria-label="Primary navigation">
          <a href="#statement">Platform</a>
          <a href="#split">Solutions</a>
          <Link href="/dashboard/assistants">Assistants</Link>
          <Link href="/dashboard/knowledge">Knowledge</Link>
          <Link href="/dashboard">Workspace</Link>
        </nav>

        <div className="halden-nav-right">
          <Link href={!isLoading && user ? "/dashboard" : "/login"} className="halden-login">
            {!isLoading && user ? "Dashboard" : "Login"}
          </Link>
          <div className="navcta">
            <HaldenButton href={primaryHref} label={primaryLabel} labelClassName="lbl" />
          </div>
        </div>
      </header>

      <main className="halden-main">
        {/* Scene 1: Hero */}
        <section className="hero" id="hero">
          <h1 id="h1" ref={h1Ref}>
            Meet <span className="hl">Hal</span>, your AI teammate
            <br />
            for enterprise teams
          </h1>

          <p className="trust fade-up" style={{ "--d": "1.15s" } as React.CSSProperties}>
            Organizations trust Multi-Tenant AI Platform-CaaS
          </p>

          <div className="hero-cta fade-up" style={{ "--d": "1.3s" } as React.CSSProperties}>
            <HaldenButton href={primaryHref} label={heroCtaLabel} size="lg" />
          </div>

          <LogoGrid />
        </section>

        {/* Scene 2: Pinned Statement */}
        <section className="statement" id="statement">
          <div className="pin">
            <p id="stmt" ref={stmtRef}>
              Hal is an AI teammate
              <br />{" "}
              that indexes knowledge, grounds answers, routes tools,
              <br />{" "}
              isolates tenants, escalates and does anything
              <br />{" "}
              in between to keep teams moving
            </p>
          </div>
        </section>

        {/* Scene 3: Dark Split */}
        <section className="split" id="split" ref={splitRef}>
          <div className="l">
            <h2 id="h2" ref={h2Ref}>
              AI teammate that operates
              <br />
              like you work
            </h2>

            <div className="row" id="row" ref={rowRef}>
              <h3>Enterprise teams</h3>
              <div>
                <p>
                  <strong>Ground faster. Ship more. Stop chasing scattered docs.</strong> Hal runs
                  knowledge retrieval, tool execution, citations, and more - so your team stays
                  focused on decisions and delivery.
                </p>
                <div style={{ marginTop: "24px", display: "flex", gap: "16px", alignItems: "center" }}>
                  <Link
                    href={primaryHref}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "14px",
                      fontWeight: 500,
                      color: "#8fe6f4",
                    }}
                  >
                    <span>{!isLoading && user ? "Go to dashboard" : "Create your workspace"}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link
                    href="/login"
                    style={{
                      fontSize: "14px",
                      fontWeight: 500,
                      color: "rgba(255,255,255,0.65)",
                    }}
                  >
                    Sign in
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="r">
            <img
              id="ship"
              ref={shipRef}
              src={SHIP_IMAGE_URL}
              alt="Aerial view of a container ship sailing up a misty fjord"
            />
          </div>
        </section>
      </main>
    </div>
  );
}
