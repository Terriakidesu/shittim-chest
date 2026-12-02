import { useEffect, useRef, useState, type CSSProperties } from "react";
import { asset } from "../api";
import type { PullResult } from "../gachaRules";
import { t, useLanguage } from "../i18n";

type Mascot = "arona" | "plana" | "pair";
type FakeoutPreview = "blue";

function chooseMascot(maxRarity: number, fakeout: FakeoutPreview | null): Mascot {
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
  arrivalMs,
  arriving,
  revealing,
  submitted,
  paused,
  onOpen,
}: {
  results: PullResult[];
  fakeout: FakeoutPreview | null;
  arrivalMs: number;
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
  // The opening signal intentionally has only blue and purple variants. SR
  // remains part of the actual pool and result reveal; it just does not get a
  // separate gold treatment before the envelopes open.
  const displayRarity = revealing || submitted || (!fakeout && maxRarity === 3) ? 3 : 1;
  const ready = !arriving && !revealing && !submitted && !paused;
  const [mascot] = useState(() => chooseMascot(maxRarity, fakeout));
  const [strokes, setStrokes] = useState<string[]>([]);

  useEffect(() => {
    if (!ready) return;
    continueRef.current?.focus({ preventScroll: true });
  }, [ready]);

  function submit() {
    if (!ready) return;
    openRef.current();
  }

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
      "--gacha-mascot-duration": `${arrivalMs}ms`,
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

    <div className="gacha-request-sheet">
      <div className="gacha-sheet-heading"><strong>S.C.H.A.L.E.</strong><span>{t("sim.contract.kicker")}</span><b>{cardCount}</b></div>
      <div className="gacha-sheet-target"><i /><span>RECRUITMENT</span></div>
      <div className="gacha-sheet-lines"><i /><i /><i /><i /></div>
      <div className="gacha-sheet-request"><span>{t("sim.contract.requested")}</span><strong>{cardCount}</strong></div>
      <div className="gacha-sheet-signature">
        <span>{t("sim.contract.signature")}</span>
        <svg
          className="gacha-signature-pad"
          viewBox="0 0 240 72"
          aria-label={t("sim.contract.padAria")}
          onPointerDown={(event) => {
            if (!ready || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            const rect = event.currentTarget.getBoundingClientRect();
            setStrokes((previous) => [...previous, `M ${(event.clientX - rect.left) * 240 / rect.width} ${(event.clientY - rect.top) * 72 / rect.height}`]);
          }}
          onPointerMove={(event) => {
            if (!ready || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const rect = event.currentTarget.getBoundingClientRect();
            const point = ` L ${(event.clientX - rect.left) * 240 / rect.width} ${(event.clientY - rect.top) * 72 / rect.height}`;
            setStrokes((previous) => previous.map((stroke, index) => index === previous.length - 1 ? stroke + point : stroke));
          }}
          onPointerUp={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            event.currentTarget.releasePointerCapture(event.pointerId);
          }}
        >
          {!strokes.length && <text x="120" y="45" textAnchor="middle">{t("sim.contract.signHere")}</text>}
          {strokes.map((stroke, index) => <path key={index} d={stroke} />)}
        </svg>
        <button type="button" className="gacha-signature-clear sim-reset" disabled={!ready || !strokes.length} onClick={() => setStrokes([])}>{t("sim.contract.clear")}</button>
      </div>
      <small>{t("sim.contract.prompt")}</small>
      <div className="gacha-sheet-footer">FEDERAL INVESTIGATION CLUB · S.C.H.A.L.E.</div>
    </div>

    <div className="gacha-opening-status" role="status" aria-live="polite">
      <span className="sim-kicker">{t("sim.contract.heading")}</span>
      <strong>{status}</strong>
    </div>
    <button ref={continueRef} type="button" className="gacha-opening-continue" disabled={!ready} onClick={submit}>{ready ? t("sim.contract.btn.signOpen") : status}</button>
  </section>;
}
