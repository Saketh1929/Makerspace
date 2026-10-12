"use client";

import { Lightbulb, Rocket, Wrench, GraduationCap, Microscope, Building2 } from "lucide-react";

const features = [
  {
    icon: Lightbulb,
    title: "Innovation Hub",
    description:
      "Transform your ideas into reality with cutting-edge tools and expert mentorship in our state-of-the-art facility.",
  },
  {
    icon: Wrench,
    title: "Advanced Prototyping",
    description:
      "Access 3D printers, CNC machines, laser cutters, and electronics labs to build professional-grade prototypes.",
  },
  {
    icon: Microscope,
    title: "Research Excellence",
    description:
      "Collaborate on groundbreaking research projects with faculty and industry partners.",
  },
  {
    icon: Rocket,
    title: "Startup Incubation",
    description:
      "Launch your venture with dedicated support, funding opportunities, and business mentorship.",
  },
  {
    icon: GraduationCap,
    title: "Skills Development",
    description:
      "Attend workshops, bootcamps, and certification programs in robotics, IoT, AI, and more.",
  },
  {
    icon: Building2,
    title: "Industry Partnerships",
    description:
      "Connect with leading companies for internships, projects, and career opportunities.",
  },
];

export function AboutSection() {
  return (
    <section className="relative py-24 lg:py-32 bg-muted/30">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <span className="text-sm font-medium text-primary">About Us</span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance">
            What is{" "}
            <span className="text-gradient">GITAM Makerspace</span>?
          </h2>
          <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
            A world-class innovation ecosystem where students, researchers, and
            entrepreneurs come together to design, prototype, and launch
            transformative products and startups. We blend engineering
            excellence with entrepreneurial spirit.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group relative p-6 lg:p-8 rounded-2xl bg-card border border-border/50 card-hover"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Icon */}
              <div className="inline-flex p-3 rounded-xl bg-primary/10 mb-5 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>

              {/* Content */}
              <h3 className="text-xl font-semibold mb-3 text-foreground">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>

              {/* Hover Accent */}
              <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-primary/0 via-primary/50 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity rounded-b-2xl" />
            </div>
          ))}
        </div>

        {/* Bottom Stats Bar */}
        <div className="mt-16 pt-16 border-t border-border/50">
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 text-center">
            <div>
              <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
                25,000+
              </div>
              <div className="text-sm text-muted-foreground">Sq. Ft. Facility</div>
            </div>
            <div className="hidden md:block w-px h-12 bg-border" />
            <div>
              <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
                50+
              </div>
              <div className="text-sm text-muted-foreground">Partner Companies</div>
            </div>
            <div className="hidden md:block w-px h-12 bg-border" />
            <div>
              <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
                15+
              </div>
              <div className="text-sm text-muted-foreground">Startups Incubated</div>
            </div>
            <div className="hidden md:block w-px h-12 bg-border" />
            <div>
              <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
                200+
              </div>
              <div className="text-sm text-muted-foreground">Patents Filed</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
