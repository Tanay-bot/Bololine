import { Close, Day, Foot, Hero, Languages, Nav } from "@/concepts/a/Sections";

export default function ConceptAPage() {
  return (
    <>
      <a href="#ca-main" className="ca-skip">
        Skip to content
      </a>
      <Nav />
      <main id="ca-main">
        <Hero />
        <Day />
        <Languages />
        <Close />
      </main>
      <Foot />
    </>
  );
}
