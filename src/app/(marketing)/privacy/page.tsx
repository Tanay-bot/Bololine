import type { Metadata } from "next";
import { LegalPage } from "@/components/conversion/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy (draft)",
  description: `${site.name}'s privacy policy in plain language: what we collect, why, and who we share it with. Draft.`,
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Plain language · draft"
      title={
        <>
          Privacy <em>policy</em>
        </>
      }
      intro="In plain language: what we collect, why, and who we share it with."
      glance={[
        { title: "We don’t sell it", body: "Owner details are used only to contact you about BoloLine." },
        { title: "One text, at most", body: "Callers get at most one text per call. Reply STOP and we never text again." },
        { title: "No ad cookies", body: "We count page views and demo taps, without storing your IP address." },
      ]}
      sections={[
        {
          id: "owners",
          title: "Business owners who contact us",
          body: (
            <p>
              When you fill in our waitlist or demo form, we save your business name and type, your name, phone number,
              email, the languages your customers speak, the best time to visit and any note you write. We use it only
              to contact you about BoloLine. We don’t sell it. To block spam, we also keep a scrambled (hashed) code made
              from your internet address, never the address itself.
            </p>
          ),
        },
        {
          id: "callers",
          title: "People who call a BoloLine business",
          body: (
            <ul>
              <li>BoloLine answers on behalf of the business you called and tells you it is an AI assistant.</li>
              <li>
                We keep your phone number, the time and length of the call, the language, a transcript and a short
                summary, so the business can follow up with you.
              </li>
              <li>If you leave a message, booking or order request, we save your name, number and request details.</li>
              <li>Only that business and our small setup team can see this information.</li>
            </ul>
          ),
        },
        {
          id: "texts",
          title: "Text messages",
          body: (
            <p>
              After a call, we may send you at most one text about that call, in your language, from the business’s
              BoloLine number. Reply STOP at any time and we will never text that number again.
            </p>
          ),
        },
        {
          id: "services",
          title: "Services we use",
          body: (
            <p>
              To run BoloLine we use trusted providers: a voice-AI service to answer calls, a phone and texting
              provider, a database host and a website host. They process data only to provide their service to us.
            </p>
          ),
        },
        {
          id: "visits",
          title: "Website visits",
          body: (
            <p>
              We count page views and taps on the demo phone button so we know what’s working. We don’t use advertising
              cookies and we don’t store your IP address with these counts.
            </p>
          ),
        },
        {
          id: "choices",
          title: "Your choices",
          body: (
            <p>
              You can ask us to see or delete your information at any time
              {site.teamEmail ? (
                <>
                  {" "}
                  by emailing{" "}
                  <a className="link-glow" href={`mailto:${site.teamEmail}`}>
                    {site.teamEmail}
                  </a>
                </>
              ) : null}
              .
            </p>
          ),
        },
      ]}
    />
  );
}
