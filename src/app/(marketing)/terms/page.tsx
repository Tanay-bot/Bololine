import type { Metadata } from "next";
import { DraftNotice, LegalBody } from "@/components/DraftNotice";
import { PageHero, Section } from "@/components/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Terms (draft)", robots: { index: false } };

export default function TermsPage() {
  const { setupDollars, monthlyDollars } = site.pricing;
  return (
    <>
      <PageHero title="Terms of service" intro={<p>The simple version of how working with BoloLine goes.</p>} />
      <Section>
        <DraftNotice />
        <LegalBody>
          <h2>The service</h2>
          <p>
            BoloLine provides an AI phone assistant that answers calls for your business, takes messages, booking
            requests and order requests, sends text follow-ups and gives you a dashboard and monthly report.
          </p>

          <h2>Price and billing</h2>
          <ul>
            <li>
              ${setupDollars} one-time setup and ${monthlyDollars} per month, billed by invoice.
            </li>
            <li>Month-to-month. Cancel anytime; service ends at the end of the paid month.</li>
          </ul>

          <h2>Your information</h2>
          <p>
            BoloLine answers using the hours, menu, services, prices and policies you give us. You are responsible for
            keeping them accurate; tell us or update your dashboard when they change.
          </p>

          <h2>What BoloLine does not do</h2>
          <ul>
            <li>It doesn’t take payments over the phone.</li>
            <li>Orders and bookings are requests until you confirm them.</li>
            <li>It doesn’t give emergency, medical, legal or financial advice.</li>
          </ul>

          <h2>Mistakes</h2>
          <p>
            AI can make mistakes. Every call has a transcript in your dashboard so you can check what was said. If you
            spot a problem, tell us and we’ll fix it quickly.
          </p>

          <h2>Your phone number</h2>
          <p>
            You keep your own phone number. If you cancel, we turn off call forwarding with you and release the BoloLine
            number.
          </p>
        </LegalBody>
      </Section>
    </>
  );
}
