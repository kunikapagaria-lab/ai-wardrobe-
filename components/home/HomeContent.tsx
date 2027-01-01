"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { OutfitStage, TRY_PREFIX } from "@/components/closet/OutfitStage";
import { podiumRank } from "@/lib/closet";
import { HomeCloset } from "./HomeCloset";
import { piece, toItem, HOME_PIECES } from "./home-pieces";

const sorted = (files: string[]) => files.map(piece).sort((a, b) => podiumRank(a) - podiumRank(b));

const LOOKS = [
  { id: "office", label: "Office", note: "A black blazer hangs beside an emerald blouse and black trousers, finished with clean white sneakers and a single gold chain.", items: ["black-blazer", "emerald-blouse", "black-trousers", "white-sneakers", "gold-necklace"] },
  { id: "brunch", label: "Brunch", note: "Soft pink knit over a beige pleated skirt, with the trench kept to one side and black boots to ground it.", items: ["beige-trench-coat", "pink-knit-top", "beige-pleated-skirt", "black-ankle-boots"] },
  { id: "weekend", label: "Weekend", note: "Stripes, a denim jacket and blue jeans with a tan bag and sneakers: easy, familiar, comfortable.", items: ["denim-jacket", "striped-tshirt", "blue-jeans", "white-sneakers", "brown-handbag"] },
  { id: "evening", label: "Evening", note: "One red midi dress, black boots, a single gold necklace. Nothing else needed.", items: ["red-midi-dress", "black-ankle-boots", "gold-necklace"] },
];

const WEEK = [
  { day: "Mon", what: "Weekly sync", items: ["black-blazer", "emerald-blouse", "black-trousers", "white-sneakers"] },
  { day: "Tue", what: "Client lunch", items: ["beige-trench-coat", "pink-knit-top", "beige-pleated-skirt", "black-ankle-boots"] },
  { day: "Wed", what: "Coffee run", items: ["denim-jacket", "striped-tshirt", "blue-jeans", "white-sneakers"] },
  { day: "Thu", what: "Focus day", items: ["pink-knit-top", "cream-wide-leg-pants", "white-sneakers"] },
  { day: "Fri", what: "Date night", items: ["red-midi-dress", "black-ankle-boots", "gold-necklace"] },
];

const STEPS = [
  { n: "01", title: "Photograph a piece", desc: "Snap any item, or a whole outfit, and drop it in." },
  { n: "02", title: "Cut out and tagged", desc: "Category, colour, style, occasion and season, plus a clean product-style cutout." },
  { n: "03", title: "Put it on the podium", desc: "Compose looks, plan the week, and see what is missing." },
];

// "To buy" piece shown dashed on the podium, exactly as it appears in the real closet.
const ghostSkirt = (() => { const g = toItem(HOME_PIECES.find((p) => p.file === "beige-pleated-skirt")!); return { ...g, id: `${TRY_PREFIX}demo`, name: "To buy" }; })();

function Eyebrow({ n, children }: { n: string; children: string }) {
  return <p className="text-[11px] tracking-[0.28em] uppercase mb-5" style={{ color: "var(--w-text-muted)" }}>{n} &mdash; {children}</p>;
}

function Stage({ pieces }: { pieces: ReturnType<typeof sorted> }) {
  return (
    <div className="home-podium home-podium-sm" style={{ background: "linear-gradient(#FAF9F6, #F0EEE8)" }}>
      <div className="closet-stage-box">
        <div className="closet-spotlight" aria-hidden="true" />
        <div className="closet-podium-disc" aria-hidden="true" />
        <div className="closet-podium-shadow" aria-hidden="true" />
        <div className="closet-display"><OutfitStage pieces={pieces} animate /></div>
      </div>
    </div>
  );
}

export function HomeContent({ isLoggedIn = false }: { isLoggedIn?: boolean }) {
  const [look, setLook] = useState(LOOKS[0]);

  // Real account data — only fetched/shown once signed in.
  const { items, wishlistItems, fetchAll, hasLoaded } = useWardrobeStore();
  useEffect(() => { if (isLoggedIn) fetchAll(); }, [isLoggedIn, fetchAll]);

  return (
    <div className="font-sans wardrobe-theme">
      {/* The closet, first thing you see */}
      <section className="pt-16 sm:pt-24 text-center px-4">
        <p className="text-[11px] tracking-[0.28em] uppercase mb-6" style={{ color: "var(--w-text-muted)" }}>The digital wardrobe</p>
        <h1 className="font-display text-6xl sm:text-8xl leading-[0.95] mb-6" style={{ color: "var(--w-text)" }}>
          Dress the <em className="italic">podium.</em>
        </h1>
        <p className="text-[15px] max-w-xl mx-auto leading-[1.8] mb-3" style={{ color: "var(--w-text-muted)" }}>
          This is the closet. Swipe the cabinets, tap a piece, and it appears on the podium.
        </p>
        {isLoggedIn && (
          <p className="text-[11px] tracking-[0.2em] uppercase mt-4" style={{ color: "var(--w-text-muted)" }}>
            {hasLoaded ? items.length : "–"} pieces &nbsp;·&nbsp; {hasLoaded ? wishlistItems.length : "–"} on your wishlist
          </p>
        )}
      </section>
      <section className="pt-8 pb-16">
        <HomeCloset isLoggedIn={isLoggedIn} />
      </section>

      {/* 01 — Looks */}
      <section id="how" className="border-t" style={{ borderColor: "var(--w-border)" }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-24 grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <Eyebrow n="01">Looks</Eyebrow>
            <h2 className="font-display text-5xl sm:text-6xl leading-[1] mb-8" style={{ color: "var(--w-text)" }}>Composed for<br />the <em className="italic">occasion.</em></h2>
            <div className="flex flex-wrap gap-x-7 gap-y-2 mb-6" role="tablist" aria-label="Looks">
              {LOOKS.map((l) => (
                <button key={l.id} type="button" role="tab" aria-selected={look.id === l.id} onClick={() => setLook(l)} className={`atelier-link ${look.id === l.id ? "atelier-link-on" : ""}`}>{l.label}</button>
              ))}
            </div>
            <p className="text-[15px] leading-[1.8] max-w-md" style={{ color: "var(--w-text-muted)" }}>{look.note}</p>
            <p className="text-[11px] tracking-[0.2em] uppercase mt-6" style={{ color: "var(--w-text-muted)" }}>{look.items.length} pieces</p>
          </div>
          <Stage pieces={sorted(look.items)} />
        </div>
      </section>

      {/* 02 — Plan */}
      <section className="border-t" style={{ borderColor: "var(--w-border)" }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-24">
          <Eyebrow n="02">Plan</Eyebrow>
          <h2 className="font-display text-5xl sm:text-6xl leading-[1] mb-12" style={{ color: "var(--w-text)" }}>A week, hung<br />on the <em className="italic">wall.</em></h2>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {WEEK.map((d) => (
              <div key={d.day} className="flex-none text-center">
                <div className="closet-day" style={{ width: 150 }}>
                  <div className="closet-day-head">{d.day}</div>
                  <div className="closet-day-body" style={{ height: 190 }}><OutfitStage pieces={sorted(d.items)} scale={0.58} /></div>
                </div>
                <p className="text-[10px] tracking-[0.18em] uppercase mt-3" style={{ color: "var(--w-text-muted)" }}>{d.what}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 03 — Find */}
      <section className="border-t" style={{ borderColor: "var(--w-border)" }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-24 grid lg:grid-cols-2 gap-14 items-center">
          <div className="lg:order-2">
            <Eyebrow n="03">Find</Eyebrow>
            <h2 className="font-display text-5xl sm:text-6xl leading-[1] mb-8" style={{ color: "var(--w-text)" }}>See it before<br />you <em className="italic">buy</em> it.</h2>
            <p className="text-[15px] leading-[1.8] max-w-md" style={{ color: "var(--w-text-muted)" }}>
              An empty cabinet is an invitation. Search real products matched to the colours and style already in your closet, then try one on the podium &mdash; it appears with a dashed outline &mdash; and save it to your wishlist.
            </p>
          </div>
          <div className="lg:order-1">
            <Stage pieces={[...sorted(["beige-trench-coat", "pink-knit-top", "black-ankle-boots"]), ghostSkirt].sort((a, b) => podiumRank(a) - podiumRank(b))} />
          </div>
        </div>
      </section>

      {/* 04 — Begin */}
      <section className="border-t" style={{ borderColor: "var(--w-border)" }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-24">
          <Eyebrow n="04">Begin</Eyebrow>
          <div className="grid md:grid-cols-3 gap-10">
            {STEPS.map((s) => (
              <div key={s.n} className="border-t pt-6" style={{ borderColor: "var(--w-text)" }}>
                <p className="font-display text-5xl mb-4" style={{ color: "var(--w-text)" }}>{s.n}</p>
                <h3 className="text-[11px] tracking-[0.22em] uppercase mb-3" style={{ color: "var(--w-text)" }}>{s.title}</h3>
                <p className="text-[14px] leading-[1.8]" style={{ color: "var(--w-text-muted)" }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final call */}
      <section className="border-t text-center px-4 py-28" style={{ borderColor: "var(--w-border)" }}>
        <h2 className="font-display text-6xl sm:text-7xl leading-[1] mb-10" style={{ color: "var(--w-text)" }}>Step into the <em className="italic">closet.</em></h2>
        <Link
          href={isLoggedIn ? "/closet" : "/login?mode=signup"}
          className="inline-flex items-center gap-3 px-9 py-4 text-[11px] tracking-[0.22em] uppercase transition-opacity hover:opacity-85"
          style={{ background: "var(--w-primary)", color: "var(--w-primary-text)" }}
        >
          {isLoggedIn ? "Open your closet" : "Create your closet"}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <p className="text-[11px] tracking-[0.04em] mt-5" style={{ color: "var(--w-text-muted)" }}>Or <Link href="/login" className="underline">try the live demo</Link>, no sign-up needed.</p>
      </section>
    </div>
  );
}
