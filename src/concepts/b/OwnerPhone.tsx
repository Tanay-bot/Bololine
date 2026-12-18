import { BrandMark } from "./BrandMark";

// The owner's phone at the end of the story: a lock screen with the text
// BoloLine sends after the call.
export function OwnerPhone() {
  return (
    <div className="cb-owner">
      <div className="cb-phone">
        <span className="cb-phone-island" aria-hidden="true" />
        <p className="cb-phone-date" aria-hidden="true">
          Friday
        </p>
        <p className="cb-phone-time" aria-hidden="true">
          7:13
        </p>
        <div className="cb-notif" role="group" aria-label="Text message the owner receives">
          <div className="cb-notif-head">
            <BrandMark className="cb-notif-icon" />
            <span className="cb-notif-app">BoloLine</span>
            <span className="cb-notif-when">now</span>
          </div>
          <p className="cb-notif-body">
            <b>New pickup order request:</b> Priya, 2 butter chicken, 4 garlic naan, 7:30 PM
          </p>
          <p className="cb-notif-meta">Spice Garden line · caller spoke Hindi</p>
        </div>
        <p className="cb-phone-hint">
          You confirm by text. No payment on the phone.
        </p>
      </div>
    </div>
  );
}
