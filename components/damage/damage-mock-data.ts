import type {
  DamageCategory,
  DamageReport,
  DamageReporter,
} from "./damage-types";

/** Matches the authenticated demo "user" account (Jamie Rivera, u-3). */
export const damageDemoUser: DamageReporter = {
  id: "u-3",
  name: "Jamie Rivera",
  department: "Robotics Lab",
};

const otherUser: DamageReporter = {
  id: "u-5",
  name: "Priya Nair",
  department: "Beta",
};

/** Suggested equipment names surfaced in the report form's datalist. */
export const equipmentSuggestions: {
  name: string;
  category: DamageCategory;
}[] = [
  { name: "3D Printer - Prusa MK4", category: "3d-printing" },
  { name: "Laser Cutter - Glowforge Pro", category: "laser-cnc" },
  { name: "CNC Router - ShopBot Desktop", category: "laser-cnc" },
  { name: "Oscilloscope - Rigol DS1054Z", category: "electronics" },
  { name: "Vinyl Cutter - Silhouette Cameo 4", category: "general" },
  { name: "Cordless Drill - DeWalt", category: "power-tools" },
  { name: "Digital Caliper", category: "measurement" },
  { name: "Soldering Station - Hakko FX-888D", category: "electronics" },
];

export const initialDamageReports: DamageReport[] = [];

/** Maintenance staff available for assignment when creating a request. */
export const maintenanceAssignees = [
  "Mike Chen",
  "Sarah Johnson",
  "Marcus Lee",
  "Elena Rodriguez",
];
