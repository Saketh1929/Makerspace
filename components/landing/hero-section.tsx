"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, Cpu, Users, Calendar, BookOpen } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

const stats = [
  { icon: BookOpen, value: "500+", label: "Resources" },
  { icon: Cpu, value: "100+", label: "Active Projects" },
  { icon: Calendar, value: "50+", label: "Workshops" },
  { icon: Users, value: "1000+", label: "Students" },
];

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/hero-makerspace.png"
          alt="GITAM Makerspace"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/95 to-background/70" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/50" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-6 py-24 lg:py-32">
        <div className="max-w-4xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-8 fade-in">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-sm font-medium text-primary">
              GITAM Innovation Ecosystem
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-6 slide-up">
            <span className="text-foreground">Build.</span>
            <br />
            <span className="text-foreground">Prototype.</span>
            <br />
            <span className="text-gradient">Innovate.</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed slide-up" style={{ animationDelay: "100ms" }}>
            Empowering students, researchers and innovators through advanced
            makerspace facilities, collaborative projects, engineering
            excellence and product development.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mb-16 slide-up" style={{ animationDelay: "200ms" }}>
            <Button
              size="lg"
              className="text-base px-8 py-6 press-effect"
              asChild
            >
              <Link href="/dashboard">
                Explore Makerspace
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="text-base px-8 py-6 press-effect bg-background/50 backdrop-blur-sm border-border/50 hover:bg-background/80"
              asChild
            >
              <Link href="/login">Login</Link>
            </Button>
          </div>

          {/* Floating Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 slide-up" style={{ animationDelay: "300ms" }}>
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                className="group relative p-4 md:p-6 rounded-xl bg-card/50 backdrop-blur-sm border border-border/50 card-hover"
                style={{ animationDelay: `${400 + index * 100}ms` }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <stat.icon className="h-5 w-5 text-primary" />
                  </div>
                </div>
                <div className="text-2xl md:text-3xl font-bold text-foreground">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Decorative Grid Pattern */}
      <div className="absolute inset-0 z-0 opacity-30 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, oklch(0.5 0.1 250 / 0.3) 1px, transparent 0)`,
          backgroundSize: '40px 40px'
        }} />
      </div>
    </section>
  );
}
