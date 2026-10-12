import { Header } from "@/components/landing/header";
import { HeroSection } from "@/components/landing/hero-section";
import { AboutSection } from "@/components/landing/about-section";
import { MakerspaceSection } from "@/components/landing/makerspace-section";
import { FacilitiesSection } from "@/components/landing/facilities-section";
import { EcosystemSection } from "@/components/landing/ecosystem-section";
import { ShowcaseSection } from "@/components/landing/showcase-section";
import { Footer } from "@/components/landing/footer";

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <HeroSection />
      <div id="about">
        <AboutSection />
      </div>
      <MakerspaceSection />
      <FacilitiesSection />
      <EcosystemSection />
      <ShowcaseSection />
      <Footer />
    </main>
  );
}
