import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex-1 px-4 py-24 text-center">
        <h1 className="text-4xl font-extrabold">Page not found</h1>
        <p className="mt-3 text-lg text-ink-soft">That page doesn’t exist.</p>
        <Link href="/" className="mt-6 inline-block font-semibold text-teal-deep underline underline-offset-4">
          Back to home
        </Link>
      </main>
      <Footer />
    </>
  );
}
