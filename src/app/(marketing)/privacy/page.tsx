import type { Metadata } from "next";
import { DraftNotice, LegalBody } from "@/components/DraftNotice";
import { PageHero, Section } from "@/components/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy (draft)", robots: { index: false } };

export default function PrivacyPage() {
  return (
    <>
      <PageHero title="Privacy policy" intro={<p>In plain language: what we collect, why, and who we share it with.</p>} />
      <Section>
        <DraftNotice />
        <LegalBody>
          <h2>Business owners who contact us</h2>
          <p>
            When you fill in our waitlist or demo form, we save your business name and type, your name, phone number,
            email, the languages your customers speak, the best time to visit and any note you write. We use it only to
            contact you about BoloLine. We don’t sell it.
          </p>

          <h2>People who call a BoloLine business</h2>
          <ul>
            <li>BoloLine answers on behalf of the business you called and tells you it is an AI assistant.</li>
            <li>
              We keep your phone number, the time and length of the call, the language, a transcript and a short summary,
              so the business can follow up with you.
            </li>
            <li>If you leave a message, booking or order request, we save your name, number and request details.</li>
            <li>Only that business and our small setup team can see this information.</li>
          </ul>

          <h2>Text messages</h2>
          <p>
            After a call, we may send you at most one text about that call, in your language, from the business’s
            BoloLine number. Reply STOP at any time and we will never text that number again.
          </p>

          <h2>Services we use</h2>
          <p>
            To run BoloLine we use trusted providers: a voice-AI service to answer calls, a phone and texting provider,
            a database host and a website host. They process data only to provide their service to us.
          </p>

          <h2>Website visits</h2>
          <p>
            We count page views and taps on the demo phone button so we know what’s working. We don’t use advertising
            cookies and we don’t store your IP address with these counts.
          </p>

          <h2>Your choices</h2>
          <p>
            You can ask us to see or delete your information at any time
            {site.teamEmail ? (
              <>
                {" "}by emailing <a className="underline" href={`mailto:${site.teamEmail}`}>{site.teamEmail}</a>
              </>
            ) : null}
            .
          </p>
        </LegalBody>
      </Section>
    </>
  );
}
