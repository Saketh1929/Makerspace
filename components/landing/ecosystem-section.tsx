"use client";

import { Building2, MonitorSmartphone, GraduationCap, Briefcase, Rocket } from "lucide-react";

const partners = [
  {
    icon: Building2,
    name: "Venture Development Centre (VDC)",
    description: "Product development, startup incubation and innovation support.",
  },
  {
    icon: MonitorSmartphone,
    name: "CATS",
    description: "Technology enablement and digital transformation support.",
  },
  {
    icon: GraduationCap,
    name: "Faculty Mentors",
    description: "Expert guidance from experienced faculty and researchers.",
  },
  {
    icon: Briefcase,
    name: "Industry Experts",
    description: "Real-world insights and mentorship from professionals.",
  },
  {
    icon: Rocket,
    name: "Startup Ecosystem",
    description: "Pathways from prototype to startup and commercialization.",
  },
];

export function EcosystemSection() {
  return (
    <section id="ecosystem" className="relative py-24 lg:py-32 bg-secondary/30">
      <div className="container mx-auto px-6">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <span className="text-sm font-medium text-primary">Our Ecosystem</span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance">
            Supported by{" "}
            <span className="text-gradient">Innovation Leaders</span>
          </h2>
          <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty">
            Students are empowered through mentorship, incubation, research
            support, and industry collaboration.
          </p>
        </div>

        {/* Partner Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto stagger-children">
          {partners.map((partner) => (
            <div
              key={partner.name}
              className="group relative overflow-hidden p-7 rounded-2xl bg-card border border-border/50 card-hover hover-border"
            >
              {/* Icon */}
              <div className="inline-flex p-3 rounded-xl bg-primary/10 mb-5 group-hover:bg-primary/20 transition-colors">
                <partner.icon className="h-6 w-6 text-primary" />
              </div>

              <h3 className="text-base font-semibold mb-2 text-foreground leading-snug">
                {partner.name}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {partner.description}
              </p>

              {/* Bottom accent line on hover */}
              <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-primary/0 via-primary/50 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
