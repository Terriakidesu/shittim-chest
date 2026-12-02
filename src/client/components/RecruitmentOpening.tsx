import { useEffect, useRef, useState, type CSSProperties } from "react";
import { asset } from "../api";
import type { PullResult } from "../gachaRules";
import { GACHA_MASCOT_SCENE_MS, GACHA_REQUEST_HOLD_MS } from "../recruitmentTiming";
import { t, useLanguage } from "../i18n";

type Mascot = "arona" | "plana" | "pair";

function chooseMascot(maxRarity: number, fakeout: "blue" | "gold" | null): Mascot {
  const roll = Math.random();
  // Arc 2 allows either helper to appear on an ordinary pull. The paired
  // appearance is reserved for a genuine purple signal, so a fake-out still
  // has room to turn into the rare result.
  if (maxRarity === 3 && !fakeout && roll < .18) return "pair";
  return roll < .58 ? "arona" : "plana";
}

export function RecruitmentOpening({
  results,
  fakeout,
  arriving,
  revealing,
  submitted,
  paused,
  onOpen,
}: {
  results: PullResult[];
  fakeout: "blue" | "gold" | null;
  arriving: boolean;
  revealing: boolean;
  submitted: boolean;
  paused: boolean;
  onOpen: () => void;
}) {
  useLanguage();
  const openRef = useRef(onOpen);
  const continueRef = useRef<HTMLButtonElement>(null);
  openRef.current = onOpen;

  const maxRarity = Math.max(...results.map((result) => result.rarity));
  const displayRarity = fakeout && !revealing && !submitted ? fakeout === "gold" ? 2 : 1 : maxRarity;
  const ready = !arriving && !revealing && !submitted && !paused;
  const [mascot] = useState(() => chooseMascot(maxRarity, fakeout));

  useEffect(() => {
    if (!ready) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => openRef.current(), reducedMotion ? 0 : GACHA_REQUEST_HOLD_MS);
    continueRef.current?.focus({ preventScroll: true });
    return () => window.clearTimeout(timer);
  }, [ready]);

  const className = [
    "gacha-opening",
    `signal-${displayRarity}`,
    `mascot-${mascot}`,
    arriving ? "is-arriving" : "",
    ready ? "is-signing" : "",
    revealing ? "is-revealing" : "",
    submitted ? "is-submitted" : "",
  ].filter(Boolean).join(" ");

  const cardCount = results.length.toString().padStart(2, "0");
  const status = arriving
    ? t("sim.contract.receiving")
    : revealing
      ? t("sim.contract.revealing")
      : submitted
        ? t("sim.contract.btn.authorized")
        : t("sim.contract.signRelease");

  return <section
    className={className}
    style={{
      "--gacha-mascot-duration": `${GACHA_MASCOT_SCENE_MS}ms`,
      "--gacha-request-delay": `${GACHA_REQUEST_HOLD_MS}ms`,
    } as CSSProperties}
    aria-busy={!ready}
  >
    <div className="gacha-opening-sky" aria-hidden="true">
      <div className="gacha-opening-grid" />
      <div className="gacha-opening-rays" />
      <div className="gacha-opening-orbit orbit-a" />
      <div className="gacha-opening-orbit orbit-b" />
      <div className="gacha-opening-crosshair" />
      <div className="gacha-opening-logo"><img src={asset("ba-icons/schale.png")} alt="" /></div>
      <div className="gacha-opening-envelope" aria-hidden="true"><i /><b /><span /></div>
      <div className="gacha-opening-sparkles">{Array.from({ length: 18 }, (_, index) => <i key={index} style={{ left: `${5 + index * 17 % 91}%`, top: `${8 + index * 29 % 82}%`, animationDelay: `${-index * .19}s`, animationDuration: `${1.5 + index % 4 * .25}s` }} />)}</div>
    </div>

    <div className="gacha-opening-mascot" aria-hidden="true">
      {(mascot === "arona" || mascot === "pair") && <img className="gacha-mascot-arona" src={asset("ba-lobby/arona.png")} alt="" />}
      {(mascot === "plana" || mascot === "pair") && <img className="gacha-mascot-plana" src={asset("ba-lobby/plana.png")} alt="" />}
    </div>

    <div className="gacha-request-sheet" aria-hidden="true">
      <div className="gacha-sheet-heading"><strong>S.C.H.A.L.E.</strong><span>{t("sim.contract.kicker")}</span><b>{cardCount}</b></div>
      <div className="gacha-sheet-target"><i /><span>RECRUITMENT</span></div>
      <div className="gacha-sheet-lines"><i /><i /><i /><i /></div>
      <div className="gacha-sheet-request"><span>{t("sim.contract.requested")}</span><strong>{cardCount}</strong></div>
      <div className="gacha-sheet-signature"><span>{t("sim.contract.signature")}</span><svg viewBox="0 0 240 72"><path d="M9 49 C25 17 28 58 43 40 S62 31 69 50 C78 69 94 26 106 39 S120 55 130 34 C138 18 139 64 153 45 S174 26 180 45 C186 64 207 35 230 20" /></svg></div>
      <small>{t("sim.contract.prompt")}</small>
      <div className="gacha-sheet-footer">FEDERAL INVESTIGATION CLUB · S.C.H.A.L.E.</div>
    </div>

    <div className="gacha-opening-status" role="status" aria-live="polite">
      <span className="sim-kicker">{t("sim.contract.heading")}</span>
      <strong>{status}</strong>
    </div>
    <button ref={continueRef} className="gacha-opening-continue" disabled={!ready} onClick={() => openRef.current()}>{ready ? t("sim.contract.btn.signOpen") : status}</button>
  </section>;
}
