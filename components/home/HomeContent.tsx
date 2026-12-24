"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Camera,
  Sparkles,
  CalendarDays,
  Wand2,
  ArrowRight,
  Sun,
  CloudRain,
  Wind,
  Shirt,
  Bookmark,
  DoorOpen,
  ShoppingBag,
  Move,
} from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { HomePodium } from "./HomePodium";
import { HOME_PIECES, piece } from "./home-pieces";
import { OutfitStage } from "@/components/closet/OutfitStage";
import { podiumRank } from "@/lib/closet";

// The previews below use the same demo garments as the hero podium.
const ALL = HOME_PIECES;
const pcs = (...files: string[]) => files.map(piece);

const OCCASIONS = [
  {
    id: "office",
    label: "🏢 Smart Office",
    desc: "Polished and professional, yet comfortable enough for a long day.",
    why: "A black blazer hangs beside an emerald blouse and black trousers, finished with clean white sneakers and a gold chain.",
    items: ["black-blazer", "emerald-blouse", "black-trousers", "white-sneakers", "gold-necklace"],
    score: 96,
  },
  {
    id: "date",
    label: "☕ Casual Date",
    desc: "Effortlessly stylish, warm, and inviting tones.",
    why: "Soft pink knit with a beige pleated skirt and trench — a warm, neutral palette that lets the colour pop.",
    items: ["beige-trench-coat", "pink-knit-top", "beige-pleated-skirt", "black-ankle-boots"],
    score: 92,
  },
  {
    id: "weekend",
    label: "🛹 Weekend Chill",
    desc: "Relaxed and easy, built for maximum comfort.",
    items: ["denim-jacket", "striped-tshirt", "blue-jeans", "white-sneakers", "brown-handbag"],
    why: "Stripes under a denim jacket with blue jeans, a tan bag and sneakers: easy, familiar and comfortable.",
    score: 89,
  },
  {
    id: "dinner",
    label: "🥂 Gallery Dinner",
    desc: "A sleek, contemporary, and dramatic look for evening events.",
    why: "One bold red midi dress, grounded with black boots and a single gold necklace.",
    items: ["red-midi-dress", "black-ankle-boots", "gold-necklace"],
    score: 95,
  },
];

const CALENDAR_DAYS = [
  { day: "Mon", weather: Sun, temp: "24°C", occasion: "Weekly Sync", outfit: ["black-blazer", "emerald-blouse", "black-trousers", "white-sneakers"] },
  { day: "Tue", weather: CloudRain, temp: "16°C", occasion: "Client Lunch", outfit: ["beige-trench-coat", "pink-knit-top", "beige-pleated-skirt", "black-ankle-boots"] },
  { day: "Wed", weather: Wind, temp: "18°C", occasion: "Coffee Run", outfit: ["denim-jacket", "striped-tshirt", "blue-jeans", "white-sneakers"] },
  { day: "Thu", weather: Sun, temp: "22°C", occasion: "Focus Day", outfit: ["pink-knit-top", "cream-wide-leg-pants", "white-sneakers"] },
  { day: "Fri", weather: CloudRain, temp: "15°C", occasion: "Date Night", outfit: ["red-midi-dress", "black-ankle-boots", "gold-necklace"] },
];

const STEPS = [
  { icon: Camera, title: "Photograph a piece", desc: "Snap any item — or a full outfit — and drop it in." },
  { icon: Wand2, title: "AI tags & cuts it out", desc: "Category, color, style, occasion, season, plus a clean product-style cutout." },
  { icon: Sparkles, title: "Get styled", desc: "Occasion outfits, unexpected mix & match pairings, and a wardrobe you understand." },
];

const SHOWCASE = [
  { icon: DoorOpen, title: "Cabinets that loop", desc: "Tops, dresses, outerwear, bottoms, shoes and bags each get a cabinet. Swipe or scroll and the row keeps going round." },
  { icon: Move, title: "A podium you can style", desc: "Tap pieces onto the podium. Outerwear hangs beside your top so nothing gets hidden — then drag any piece where you like." },
  { icon: ShoppingBag, title: "Find what's missing", desc: "Empty cabinet? Search real products matched to your colours and style, and try one on the podium before you buy." },
  { icon: CalendarDays, title: "Plan the week", desc: "Pin a look to any day and see the whole week on a wall of calendar pages." },
];

const FEATURES = [
  { icon: Sparkles, title: "Style AI", desc: "Ask AI to finish an outfit around a piece you already put on the podium." },
  { icon: CalendarDays, title: "Outfit planner", desc: "Plan looks ahead on a calendar and see exactly how each outfit is layered." },
];

const sortedItems = (files: string[]) => pcs(...files).sort((a, b) => podiumRank(a) - podiumRank(b));

export function HomeContent({ isLoggedIn = false }: { isLoggedIn?: boolean }) {
  // Lookbook State
  const [activeOccasion, setActiveOccasion] = useState(OCCASIONS[0]);

  // Real account data — only fetched/shown once signed in, so this reflects
  // whatever the user has actually saved (wardrobe items, wishlist looks).
  const { items, wishlistItems, fetchAll, hasLoaded } = useWardrobeStore();
  useEffect(() => {
    if (isLoggedIn) fetchAll();
  }, [isLoggedIn, fetchAll]);

  return (
    <div className="font-sans wardrobe-theme">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 grid lg:grid-cols-2 min-h-[640px] border-b" style={{ borderColor: "var(--w-border)" }}>
        <div className="py-16 lg:py-28 lg:pr-12 text-center lg:text-left">
          <p className="text-[11px] tracking-[0.28em] uppercase mb-7" style={{ color: "var(--w-text-muted)" }}>The digital wardrobe</p>
          <h1 className="font-display text-6xl sm:text-8xl leading-[0.95] mb-8" style={{ color: "var(--w-text)" }}>
            Dress<br />the <em className="italic">podium.</em>
          </h1>
          <p className="text-[15px] mb-10 max-w-md mx-auto lg:mx-0 leading-[1.8]" style={{ color: "var(--w-text-muted)" }}>
            Photograph what you own and AI cuts it out and tags it. Step through quiet display cases, compose an outfit on the plinth, plan your week &mdash; and find what&apos;s missing before you buy it.
          </p>
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-8">
            <Link
              href={isLoggedIn ? "/closet" : "/login"}
              className="inline-flex items-center gap-3 px-9 py-4 text-[11px] tracking-[0.22em] uppercase transition-opacity hover:opacity-85"
              style={{ background: "var(--w-primary)", color: "var(--w-primary-text)" }}
            >
              {isLoggedIn ? "Open your closet" : "View live demo"}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <a href="#how" className="text-[11px] tracking-[0.22em] uppercase pb-1 border-b" style={{ borderColor: "var(--w-text)", color: "var(--w-text)" }}>How it works</a>
          </div>
        </div>
        <div className="lg:border-l py-10 lg:py-16" style={{ borderColor: "var(--w-border)", background: "linear-gradient(#FAF9F6, #F0EEE8)" }}>
          <HomePodium />
        </div>
      </section>

      {/* Welcome back — real account data, only once signed in */}
      {isLoggedIn && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-4">
          <div className="border p-5 flex flex-wrap items-center gap-6 justify-between" style={{ background: "var(--w-card)", borderColor: "var(--w-border)" }}>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(18,18,18,0.06)" }}>
                  <Shirt className="w-4.5 h-4.5" style={{ color: "var(--w-primary)" }} />
                </div>
                <div>
                  <p className="text-lg font-bold leading-none" style={{ color: "var(--w-card-text)" }}>{hasLoaded ? items.length : "–"}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--w-card-text-muted)" }}>Items in your closet</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(18,18,18,0.06)" }}>
                  <Bookmark className="w-4.5 h-4.5" style={{ color: "var(--w-primary)" }} />
                </div>
                <div>
                  <p className="text-lg font-bold leading-none" style={{ color: "var(--w-card-text)" }}>{hasLoaded ? wishlistItems.length : "–"}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--w-card-text-muted)" }}>Saved to your wishlist</p>
                </div>
              </div>
            </div>
            <Link href="/closet" className="text-sm font-semibold" style={{ color: "var(--w-accent)" }}>
              Open your closet →
            </Link>
          </div>
        </section>
      )}


      {/* The closet, feature by feature */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl font-bold mb-4" style={{ color: "var(--w-text)" }}>A closet that feels like a closet</h2>
          <p style={{ color: "var(--w-text-muted)" }}>One calm room instead of a pile of screens.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SHOWCASE.map((f) => (
            <div key={f.title} className="border p-6" style={{ background: "var(--w-card)", borderColor: "var(--w-border)" }}>
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-4" style={{ background: "rgba(18,18,18,0.05)" }}>
                <f.icon className="w-5 h-5" style={{ color: "var(--w-accent)" }} />
              </div>
              <h3 className="font-bold mb-1.5" style={{ color: "var(--w-card-text)" }}>{f.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--w-card-text-muted)" }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="font-display text-3xl font-bold text-center mb-12" style={{ color: "var(--w-text)" }}>How WardrobeAI Works</h2>
        <div className="grid sm:grid-cols-3 gap-8">
          {STEPS.map((step, i) => (
            <div
              key={step.title}
              className="relative p-6 border"
              style={{ background: "var(--w-card)", borderColor: "var(--w-border)" }}
            >
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
                style={{ background: "rgba(18,18,18,0.05)" }}
              >
                <step.icon className="w-6 h-6" style={{ color: "var(--w-accent)" }} />
              </div>
              <p className="text-xs font-semibold mb-1" style={{ color: "var(--w-primary)" }}>Step {i + 1}</p>
              <h3 className="font-bold text-lg mb-2" style={{ color: "var(--w-card-text)" }}>{step.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--w-card-text-muted)" }}>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>


      {/* Occasion-Based Lookbook Generator */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="font-display text-3xl font-bold mb-4" style={{ color: "var(--w-text)" }}>Occasion Lookbook</h2>
            <p style={{ color: "var(--w-text-muted)" }}>
              Browse recommended pairings generated automatically by WardrobeAI matching specific dress codes.
            </p>
          </div>

          {/* Occasion Switcher */}
          <div className="flex flex-wrap justify-center gap-2 mb-10">
            {OCCASIONS.map((occ) => {
              const isActive = activeOccasion.id === occ.id;
              return (
                <button
                  key={occ.id}
                  onClick={() => setActiveOccasion(occ)}
                  className="px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] transition-all border"
                  style={
                    isActive
                      ? { background: "var(--w-primary)", color: "var(--w-primary-text)", borderColor: "var(--w-primary)" }
                      : { background: "transparent", color: "var(--w-text-muted)", borderColor: "var(--w-border)" }
                  }
                >
                  {occ.label}
                </button>
              );
            })}
          </div>

          {/* Lookbook Display */}
          <div className="border p-8 max-w-4xl mx-auto" style={{ background: "var(--w-card)", borderColor: "var(--w-border)" }}>
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <span
                  className="text-[10px] font-medium uppercase tracking-[0.2em] px-2.5 py-1"
                  style={{ color: "var(--w-rail)", background: "rgba(18,18,18,0.07)" }}
                >
                  {activeOccasion.score}% AI Match
                </span>
                <h3 className="text-2xl font-bold mt-4 mb-3" style={{ color: "var(--w-card-text)" }}>{activeOccasion.label} Outfit</h3>
                <p className="text-sm mb-6 leading-relaxed" style={{ color: "var(--w-card-text-muted)" }}>
                  {activeOccasion.desc}
                </p>
                <div className="p-4 rounded-xl" style={{ background: "#F0EEE8" }}>
                  <p className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: "var(--w-card-text-muted)" }}>Why it works:</p>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--w-card-text)" }}>{activeOccasion.why}</p>
                </div>
              </div>

              {/* The look, worn on a podium */}
              <div className="home-podium home-podium-sm">
                <div className="closet-stage-box">
                  <div className="closet-spotlight" aria-hidden="true" />
                  <div className="closet-podium-disc" aria-hidden="true" />
                  <div className="closet-podium-shadow" aria-hidden="true" />
                  <div className="closet-display">
                    <OutfitStage pieces={sortedItems(activeOccasion.items)} animate />
                  </div>
                </div>
                <ul className="flex flex-wrap justify-center gap-1.5 mt-2">
                  {activeOccasion.items.map((id) => (
                    <li key={id} className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "#F0EEE8", color: "var(--w-card-text-muted)" }}>{ALL.find((p) => p.file === id)?.name}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Weekly Calendar Preview */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="font-display text-3xl font-bold mb-4" style={{ color: "var(--w-text)" }}>Smart Closet Planner</h2>
            <p style={{ color: "var(--w-text-muted)" }}>
              Align outfits automatically with local weather forecasts and plan your looks ahead of time.
            </p>
          </div>

          <div className="grid grid-cols-5 gap-4 overflow-x-auto pb-4">
            {CALENDAR_DAYS.map((cd) => (
              <div
                key={cd.day}
                className="min-w-[150px] border p-4 relative"
                style={{ background: "var(--w-card)", borderColor: "var(--w-border)" }}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold text-sm" style={{ color: "var(--w-card-text)" }}>{cd.day}</span>
                  <div className="flex items-center gap-1 text-[10px]" style={{ color: "var(--w-card-text-muted)" }}>
                    <cd.weather className="w-3.5 h-3.5" style={{ color: "var(--w-card-text-muted)" }} />
                    <span>{cd.temp}</span>
                  </div>
                </div>

                <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "var(--w-card-text-muted)" }}>
                  {cd.occasion}
                </div>

                {/* Outfit preview — the look on a mini podium */}
                <div className="flex justify-center">
                  <OutfitStage pieces={sortedItems(cd.outfit)} scale={0.5} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* Built for how you dress - Features */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-20">
        <h2 className="font-display text-3xl font-bold text-center mb-12" style={{ color: "var(--w-text)" }}>Designed for the Modern Wardrobe</h2>
        <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {FEATURES.map((f) => (
            <div key={f.title} className="relative border p-6" style={{ background: "var(--w-card)", borderColor: "var(--w-border)" }}>
              <f.icon className="w-6 h-6 mb-4" style={{ color: "var(--w-accent)" }} />
              <h3 className="font-bold text-lg mb-2" style={{ color: "var(--w-card-text)" }}>{f.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--w-card-text-muted)" }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final call to action */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-20 text-center">
        <div className="border p-10" style={{ background: "var(--w-card)", borderColor: "var(--w-border)" }}>
          <h2 className="font-display text-3xl font-bold mb-3" style={{ color: "var(--w-card-text)" }}>Step into the closet</h2>
          <p className="mb-6 text-sm" style={{ color: "var(--w-card-text-muted)" }}>The live demo is ready — no sign-up, a full wardrobe to play with.</p>
          <Link
            href={isLoggedIn ? "/closet" : "/login"}
            className="inline-flex items-center gap-3 px-9 py-4 text-[11px] tracking-[0.22em] uppercase transition-opacity hover:opacity-85"
            style={{ background: "var(--w-primary)", color: "var(--w-primary-text)" }}
          >
            {isLoggedIn ? "Open your closet" : "View live demo"}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-4 sm:px-6 py-10" style={{ borderTop: "1px solid var(--w-border)" }}>
        <p className="text-xs text-center" style={{ color: "var(--w-text-muted)" }}>© 2026 WardrobeAI. All rights reserved.</p>
      </footer>
    </div>
  );
}
