import type { Metadata } from "next";
import { LegalPage } from "@/components/conversion/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms (draft)",
  description: `${site.name}'s terms of service in plain language: the service, price and billing, and what it does not do. Draft.`,
  robots: { index: false },
};

export default function TermsPage() {
  const { setupDollars, monthlyDollars } = site.pricing;
  return (
    <LegalPage
      eyebrow="Plain language · draft"
      title={
        <>
          Terms of <em>service</em>
        </>
      }
      intro="The simple version of how working with BoloLine goes."
      glance={[
        { title: `$${setupDollars} setup, $${monthlyDollars} a month`, body: "Billed by invoice. Month-to-month, cancel anytime." },
        { title: "Requests, not payments", body: "Orders and bookings wait for you to confirm. No payments by phone." },
        { title: "You keep your number", body: "If you cancel, we turn off call forwarding with you." },
      ]}
      sections={[
        {
          id: "service",
          title: "The service",
          body: (
            <p>
              BoloLine provides an AI phone assistant that answers calls for your business, takes messages, booking
              requests and order requests, sends text follow-ups and gives you a dashboard and monthly report.
            </p>
          ),
        },
        {
          id: "billing",
          title: "Price and billing",
          body: (
            <ul>
              <li>
                ${setupDollars} one-time setup and ${monthlyDollars} per month, billed by invoice.
              </li>
              <li>Month-to-month. Cancel anytime; service ends at the end of the paid month.</li>
            </ul>
          ),
        },
        {
          id: "information",
          title: "Your information",
          body: (
            <p>
              BoloLine answers using the hours, menu, services, prices and policies you give us. You are responsible for
              keeping them accurate; tell us or update your dashboard when they change.
            </p>
          ),
        },
        {
          id: "limits",
          title: "What BoloLine does not do",
          body: (
            <ul>
              <li>It doesn’t take payments over the phone.</li>
              <li>Orders and bookings are requests until you confirm them.</li>
              <li>It doesn’t give emergency, medical, legal or financial advice.</li>
            </ul>
          ),
        },
        {
          id: "mistakes",
          title: "Mistakes",
          body: (
            <p>
              AI can make mistakes. Every call has a transcript in your dashboard so you can check what was said. If you
              spot a problem, tell us and we’ll fix it quickly.
            </p>
          ),
        },
        {
          id: "number",
          title: "Your phone number",
          body: (
            <p>
              You keep your own phone number. If you cancel, we turn off call forwarding with you and release the
              BoloLine number.
            </p>
          ),
        },
      ]}
    />
  );
}
