import s from "./home.module.css";

// The beat between the language wall and the 78% fill: the phone line keeps
// running, turns amber as it rings three times, then red when nobody picks
// up, and drops straight into the red flood of the stat. Each word lights as
// it reaches the middle of the screen (CSS scroll-driven, zero JS).
export function RingBridge() {
  return (
    <div className={s.bridge}>
      <div className={s.bridgeGrid}>
        <div className={s.bridgeCol}>
          <span className={s.bridgeWire} aria-hidden="true" />
          <p className={s.bridgeKicker}>
            <span className={s.bridgeDot} aria-hidden="true" />
            But first, someone has to pick up.
          </p>
          <p className={s.rings}>
            <span className={s.ring}>Ring.</span> <span className={s.ring}>Ring.</span>{" "}
            <span className={s.ring}>Ring.</span> <span className={s.missed}>Nobody picked up.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
