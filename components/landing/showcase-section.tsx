"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Users,
  Calendar,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Boxes,
  FolderKanban,
  GraduationCap,
  UsersRound,
  Rocket,
} from "lucide-react";

const projects = [
  {
    title: "Autonomous Campus Rover",
    image: "/projects/campus-rover.png",
    category: "Robotics",
    teamSize: 5,
    technologies: ["ROS", "Computer Vision", "Navigation"],
    status: "Live",
  },
  {
    title: "Smart Irrigation Monitoring System",
    image: "/projects/smart-irrigation.png",
    category: "IoT",
    teamSize: 4,
    technologies: ["IoT", "Sensors", "Cloud Dashboard"],
    status: "In Progress",
  },
  {
    title: "AI Attendance Management System",
    image: "/projects/ai-attendance.png",
    category: "Artificial Intelligence",
    teamSize: 3,
    technologies: ["AI", "Face Recognition", "OpenCV"],
    status: "Live",
  },
  {
    title: "Solar Powered Delivery Cart",
    image: "/projects/solar-delivery-cart.png",
    category: "Embedded Systems",
    teamSize: 6,
    technologies: ["Embedded Systems", "Automation"],
    status: "Prototype",
  },
];

const statusStyles: Record<string, string> = {
  Live: "bg-success/15 text-success border-success/30",
  "In Progress": "bg-warning/15 text-warning border-warning/30",
  Prototype: "bg-primary/15 text-primary border-primary/30",
};

const events = [
  {
    title: "IoT Workshop",
    date: "Mar 12, 2026",
    duration: "2 Days",
    description:
      "Hands-on session building connected devices with sensors and cloud dashboards.",
  },
  {
    title: "Robotics Bootcamp",
    date: "Mar 24, 2026",
    duration: "1 Week",
    description:
      "Intensive program covering actuators, control systems, and autonomous navigation.",
  },
  {
    title: "CAD Design Training",
    date: "Apr 05, 2026",
    duration: "3 Days",
    description:
      "Master parametric modeling and design-for-manufacturing fundamentals.",
  },
  {
    title: "Innovation Challenge",
    date: "Apr 18, 2026",
    duration: "48 Hours",
    description:
      "A high-energy hackathon to prototype solutions for real-world campus problems.",
  },
];

const stats = [
  { icon: Boxes, value: "500+", label: "Resources" },
  { icon: FolderKanban, value: "100+", label: "Active Projects" },
  { icon: GraduationCap, value: "50+", label: "Workshops" },
  { icon: UsersRound, value: "1000+", label: "Students" },
  { icon: Rocket, value: "15+", label: "Startup Initiatives" },
];

export function ShowcaseSection() {
  return (
    <section className="relative">
      {/* Featured Projects */}
      <div id="projects" className="py-24 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
              <span className="text-sm font-medium text-primary">
                Featured Projects
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance">
              Built by <span className="text-gradient">Student Innovators</span>
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty">
              Real engineering projects taking shape in our labs, from concept
              to deployment.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {projects.map((project) => (
              <div
                key={project.title}
                className="group flex flex-col overflow-hidden rounded-2xl bg-card border border-border/50 card-hover"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={project.image || "/placeholder.svg"}
                    alt={project.title}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  />
                  <div className="absolute top-3 right-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border backdrop-blur-sm ${statusStyles[project.status]}`}
                    >
                      {project.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col flex-1 p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                      <FolderKanban className="h-3.5 w-3.5 text-primary" />
                      {project.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-3">
                    {project.title}
                  </h3>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                    <Users className="h-4 w-4 text-primary" />
                    <span>{project.teamSize} Students</span>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-auto">
                    {project.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-muted text-xs font-medium text-muted-foreground"
                      >
                        <Cpu className="h-3 w-3" />
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming Events */}
      <div id="events" className="py-24 lg:py-32 bg-card border-y border-border/50">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
              <span className="text-sm font-medium text-primary">
                Upcoming Events
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance">
              Learn, Build & <span className="text-gradient">Compete</span>
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty">
              Workshops, bootcamps, and challenges designed to level up your
              engineering skills.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {events.map((event) => (
              <div
                key={event.title}
                className="group relative flex flex-col p-6 rounded-2xl bg-background border border-border/50 card-hover"
              >
                <div className="inline-flex items-center gap-2 text-xs font-mono font-medium text-primary mb-4">
                  <Calendar className="h-4 w-4" />
                  {event.date}
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  {event.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-5">
                  {event.description}
                </p>
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/50">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {event.duration}
                  </span>
                  <Link
                    href="/events"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Register
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Impact Section */}
      <div className="py-24 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
              <span className="text-sm font-medium text-primary">Our Impact</span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance">
              Driving <span className="text-gradient">Real Change</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 stagger-children">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="group flex flex-col items-center text-center p-6 rounded-2xl bg-card border border-border/50 card-hover"
              >
                <div className="inline-flex p-3 rounded-xl bg-primary/10 mb-4 group-hover:bg-primary/20 transition-colors">
                  <stat.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="text-3xl md:text-4xl font-bold text-gradient mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div className="pb-24 lg:pb-32">
        <div className="container mx-auto px-6">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-16 md:px-16 md:py-24 text-center">
            {/* Decorative grid pattern */}
            <div
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage:
                  "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
                backgroundSize: "40px 40px",
              }}
              aria-hidden="true"
            />
            <div className="relative max-w-2xl mx-auto">
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 text-balance text-primary-foreground">
                Ready to Build the Future?
              </h2>
              <p className="text-lg md:text-xl text-primary-foreground/80 leading-relaxed text-pretty mb-10">
                Join a community of makers, engineers, and entrepreneurs turning
                bold ideas into reality.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="#facilities"
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3.5 rounded-xl bg-background text-foreground font-semibold press-effect hover-lift"
                >
                  Explore Facilities
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3.5 rounded-xl bg-primary-foreground/10 text-primary-foreground font-semibold border border-primary-foreground/30 backdrop-blur-sm press-effect transition-colors hover:bg-primary-foreground/20"
                >
                  Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
