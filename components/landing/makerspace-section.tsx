"use client";

import Image from "next/image";
import { BookOpen, FlaskConical, Users } from "lucide-react";

const galleryImages = [
  {
    src: "/images/makerspace-3d-printing.png",
    alt: "3D Printing Lab",
    label: "3D Printing Lab",
    featured: true,
  },
  {
    src: "/images/makerspace-cnc.png",
    alt: "CNC Manufacturing",
    label: "CNC Manufacturing",
    featured: false,
  },
  {
    src: "/images/makerspace-pcb.png",
    alt: "Beta",
    label: "Beta",
    featured: false,
  },
  {
    src: "/images/makerspace-robotics.png",
    alt: "Robotics & Automation",
    label: "Robotics & Automation",
    featured: false,
  },
  {
    src: "/images/makerspace-collaboration.png",
    alt: "Students Collaborating",
    label: "Students Collaborating",
    featured: false,
  },
];

const stats = [
  { icon: BookOpen, value: "500+ Resources Available" },
  { icon: FlaskConical, value: "Advanced Engineering Labs" },
  { icon: Users, value: "Collaborative Innovation Spaces" },
];

export function MakerspaceSection() {
  const [featured, ...thumbnails] = galleryImages;

  return (
    <section id="makerspace" className="relative py-24 lg:py-32 bg-background">
      <div className="container mx-auto px-6">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <span className="text-sm font-medium text-primary">
              Explore Our Space
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance">
            Inside the{" "}
            <span className="text-gradient">Makerspace</span>
          </h2>
          <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty">
            Where ideas become prototypes through advanced equipment, collaborative
            workspaces, and hands-on innovation.
          </p>
        </div>

        {/* Gallery */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-5">
          {/* Featured large image */}
          <div className="lg:col-span-3 group relative overflow-hidden rounded-2xl shadow-md aspect-[4/3] lg:aspect-auto lg:min-h-[480px]">
            <Image
              src={featured.src}
              alt={featured.alt}
              fill
              className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
            />
            {/* Label overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="absolute bottom-0 left-0 right-0 p-5 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/90 backdrop-blur-sm border border-border/50 text-sm font-medium text-foreground">
                {featured.label}
              </span>
            </div>
          </div>

          {/* 2x2 grid of smaller images */}
          <div className="lg:col-span-2 grid grid-cols-2 gap-4 lg:gap-5">
            {thumbnails.map((img) => (
              <div
                key={img.label}
                className="group relative overflow-hidden rounded-2xl shadow-md aspect-square"
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
                />
                {/* Label overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-background/90 backdrop-blur-sm border border-border/50 text-xs font-medium text-foreground">
                    {img.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stats bar */}
        <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10 lg:gap-16">
          {stats.map((stat, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 shrink-0">
                <stat.icon className="h-5 w-5 text-primary" />
              </div>
              <span className="text-base font-semibold text-foreground">
                {stat.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
