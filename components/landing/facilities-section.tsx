"use client";

import {
  Box,
  Cog,
  Scissors,
  CircuitBoard,
  Cpu,
  Bot,
  Plane,
  Package,
  Lightbulb,
  GraduationCap,
  PenTool,
  Layers,
  FlaskConical,
  Wrench,
  Rocket,
} from "lucide-react";

const facilities = [
  {
    icon: Box,
    title: "3D Printing Lab",
    description:
      "Industrial FDM and resin printers for rapid, high-resolution additive manufacturing.",
  },
  {
    icon: Cog,
    title: "CNC Manufacturing",
    description:
      "Precision milling and turning for metal and composite parts at production quality.",
  },
  {
    icon: Scissors,
    title: "Laser Cutting",
    description:
      "High-power laser systems for cutting and engraving acrylic, wood, and metal sheets.",
  },
  {
    icon: CircuitBoard,
    title: "PCB Fabrication",
    description:
      "In-house circuit board prototyping, etching, and SMD assembly for custom electronics.",
  },
  {
    icon: Cpu,
    title: "Embedded Systems & IoT",
    description:
      "Microcontroller benches and sensor kits for connected, intelligent device development.",
  },
  {
    icon: Bot,
    title: "Robotics & Automation",
    description:
      "Robotic arms, actuators, and control systems to build autonomous machines.",
  },
  {
    icon: Plane,
    title: "Drone Development",
    description:
      "UAV airframes, flight controllers, and a test arena for aerial robotics projects.",
  },
  {
    icon: Package,
    title: "Product Prototyping",
    description:
      "End-to-end workbenches to turn concepts into functional, market-ready prototypes.",
  },
];

const journey = [
  {
    icon: Lightbulb,
    title: "Idea",
    description: "Capture a spark and shape it into a clear, validated concept.",
  },
  {
    icon: GraduationCap,
    title: "Training",
    description: "Master tools and methods through hands-on workshops and mentorship.",
  },
  {
    icon: PenTool,
    title: "Design",
    description: "Engineer CAD models, schematics, and detailed technical specifications.",
  },
  {
    icon: Layers,
    title: "Prototyping",
    description: "Build tangible prototypes using our full suite of fabrication labs.",
  },
  {
    icon: FlaskConical,
    title: "Testing",
    description: "Validate performance, durability, and usability through rigorous iteration.",
  },
  {
    icon: Wrench,
    title: "Product Development",
    description: "Refine the design into a reliable, manufacturable final product.",
  },
  {
    icon: Rocket,
    title: "Startup & Deployment",
    description: "Launch your venture with incubation support and go-to-market guidance.",
  },
];

export function FacilitiesSection() {
  return (
    <section id="facilities" className="relative py-24 lg:py-32">
      <div className="container mx-auto px-6">
        {/* Facilities Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <span className="text-sm font-medium text-primary">Our Facilities</span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance">
            World-Class{" "}
            <span className="text-gradient">Engineering Labs</span>
          </h2>
          <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty">
            From additive manufacturing to autonomous robotics, our makerspace is
            equipped with the tools to bring any engineering vision to life.
          </p>
        </div>

        {/* Facilities Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {facilities.map((facility) => (
            <div
              key={facility.title}
              className="group relative overflow-hidden p-6 rounded-2xl bg-card border border-border/50 card-hover"
            >
              {/* Icon */}
              <div className="inline-flex p-3 rounded-xl bg-primary/10 mb-5 group-hover:bg-primary/20 transition-colors">
                <facility.icon className="h-6 w-6 text-primary" />
              </div>

              <h3 className="text-lg font-semibold mb-2 text-foreground">
                {facility.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {facility.description}
              </p>

              {/* Hover Accent */}
              <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-primary/0 via-primary/50 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          ))}
        </div>

        {/* Innovation Journey */}
        <div className="mt-28 lg:mt-36">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
              <span className="text-sm font-medium text-primary">The Process</span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance">
              From Idea to{" "}
              <span className="text-gradient">Innovation</span>
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty">
              Every great product follows a journey. We guide you through each
              stage, from the first spark to a deployed startup.
            </p>
          </div>

          {/* Timeline */}
          <div className="relative max-w-5xl mx-auto">
            {/* Vertical connecting line */}
            <div
              className="absolute left-6 md:left-1/2 top-0 bottom-0 w-px md:-translate-x-1/2 bg-gradient-to-b from-primary/0 via-primary/40 to-primary/0"
              aria-hidden="true"
            />

            <div className="space-y-8 md:space-y-0">
              {journey.map((step, index) => {
                const isLeft = index % 2 === 0;
                return (
                  <div
                    key={step.title}
                    className="relative md:grid md:grid-cols-2 md:gap-12 md:items-center slide-up"
                    style={{ animationDelay: `${index * 120}ms` }}
                  >
                    {/* Node marker */}
                    <div className="absolute left-6 md:left-1/2 top-7 md:top-1/2 -translate-x-1/2 md:-translate-y-1/2 z-10">
                      <div className="relative flex items-center justify-center w-3 h-3">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-primary/50 animate-ping" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-primary ring-4 ring-background" />
                      </div>
                    </div>

                    {/* Card */}
                    <div
                      className={
                        isLeft
                          ? "md:col-start-1 md:text-right md:pr-4"
                          : "md:col-start-2 md:pl-4"
                      }
                    >
                      <div className="group ml-16 md:ml-0 p-6 rounded-2xl bg-card border border-border/50 card-hover">
                        <div
                          className={`flex items-center gap-4 mb-3 ${
                            isLeft ? "md:flex-row-reverse" : ""
                          }`}
                        >
                          <div className="inline-flex p-3 rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors shrink-0">
                            <step.icon className="h-6 w-6 text-primary" />
                          </div>
                          <div className={isLeft ? "md:text-right" : ""}>
                            <span className="text-xs font-mono font-medium text-primary">
                              Step {String(index + 1).padStart(2, "0")}
                            </span>
                            <h3 className="text-xl font-semibold text-foreground">
                              {step.title}
                            </h3>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </div>

                    {/* Spacer for opposite column on desktop */}
                    <div className="hidden md:block" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
