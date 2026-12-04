import { About } from "@/components/about";
import { Certificates } from "@/components/certificates";
import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { Navigation } from "@/components/navigation";
import { ParticlesBackground } from "@/components/particles-background";
import { Projects } from "@/components/projects";
import { SocialLinks } from "@/components/social-links";
import { Technologies } from "@/components/technologies";
import { getCertificates, getProjects, getTechnologies } from "@/lib/portfolioData";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

// Server Component: los datos se leen en el servidor (cacheados) y llegan ya
// incluidos en el HTML, así los buscadores ven proyectos, tecnologías y certificados.
export default async function Home() {
  const [projects, technologies, certificates] = await Promise.all([
    getProjects(),
    getTechnologies(),
    getCertificates(),
  ]);

  // Datos estructurados para buscadores (schema.org)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: SITE_URL,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    mainEntity: {
      "@type": "Person",
      name: "Ingrid Ledesma",
      jobTitle: "Desarrolladora Full Stack",
      url: SITE_URL,
      knowsAbout: technologies.map((t) => t.name),
    },
  };

  return (
    <div className="relative min-h-screen animated-gradient">
      <script
        type="application/ld+json"
        // JSON.stringify + reemplazo de "<" evita que un texto cierre el <script>
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ParticlesBackground />
      <Navigation />
      <main className="relative z-10">
        <Hero />
        <About />
        <Projects projects={projects} />
        <Technologies technologies={technologies} />
        <Certificates certificates={certificates} />
        <Contact />
        <SocialLinks />
      </main>
      <Footer />
    </div>
  );
}
