import fs from "node:fs";
import path from "node:path";

const roots = ["app", "components"];

const intentionallyStatic = [
  /components[\\/]ui[\\/]/,
  /components[\\/]landing[\\/]/,
  /components[\\/]dashboard[\\/](sidebar|user-sidebar|header|quick-actions|dashboard-customizer)/,
  /components[\\/]dashboard[\\/]time-filter\.tsx$/,
  /components[\\/]dashboard[\\/]student[\\/]welcome-hero\.tsx$/,
  /components[\\/].*(dialog|modal|drawer|form)\.tsx$/,
  /components[\\/].*stats-cards\.tsx$/,
  /components[\\/].*analytics\.tsx$/,
  /components[\\/].*lifecycle\.tsx$/,
  /components[\\/].*context\.tsx$/,
  /components[\\/]events[\\/]resource-allocator\.tsx$/,
  /components[\\/]requests[\\/]request-workflow\.tsx$/,
  /components[\\/]shared[\\/](import-export-dropdown|global-search)\.tsx$/,
  /components[\\/]users[\\/]add-user-modal\.tsx$/,
  /components[\\/]users[\\/]user-module\.tsx$/,
];

const scrollOwnedByParent = new Map([
  ["components/dashboard/student/activity-feed.tsx", "components/dashboard/user-dashboard-content.tsx"],
  ["components/dashboard/student/project-highlights.tsx", "components/dashboard/user-dashboard-content.tsx"],
  ["components/dashboard/student/recommendations.tsx", "components/dashboard/user-dashboard-content.tsx"],
  ["components/inventory/tabs/activity-timeline-tab.tsx", "components/inventory/item-details-module.tsx tab body"],
  ["components/inventory/tabs/assignment-history-tab.tsx", "components/inventory/item-details-module.tsx tab body"],
  ["components/inventory/tabs/damage-reports-tab.tsx", "components/inventory/item-details-module.tsx tab body"],
  ["components/inventory/tabs/documents-tab.tsx", "components/inventory/item-details-module.tsx tab body"],
  ["components/inventory/tabs/maintenance-history-tab.tsx", "components/inventory/item-details-module.tsx tab body"],
  ["components/inventory/tabs/usage-history-tab.tsx", "components/inventory/item-details-module.tsx tab body"],
  ["components/procurement/procurement-recommendations.tsx", "components/procurement/procurement-module.tsx tab panel"],
  ["components/procurement/low-stock-items.tsx", "components/procurement/procurement-module.tsx tab panel"],
  ["components/procurement/purchase-history.tsx", "components/procurement/procurement-module.tsx tab panel"],
  ["components/procurement/vendor-analytics.tsx", "components/procurement/procurement-module.tsx tab panel"],
]);

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, files);
    } else if (entry.isFile() && fullPath.endsWith(".tsx")) {
      files.push(fullPath);
    }
  }
  return files;
}

function normalize(file) {
  return file.replaceAll("\\", "/");
}

const files = roots.flatMap((root) => fs.existsSync(root) ? walk(root) : []);

const dynamic = [];
const riskyOverflow = [];
const tableIssues = [];

for (const file of files) {
  const normalized = normalize(file);
  const source = fs.readFileSync(file, "utf8");
  const lines = source.split(/\r?\n/);
  const hasMap = /\.map\s*\(/.test(source);
  const hasTable = /<Table\b/.test(source);
  const hasScrollableModule = /ScrollableModuleContainer/.test(source);
  const hasRawVerticalOverflow = /overflow-y-auto|overflow-scroll|ScrollArea/.test(source);
  const excluded = intentionallyStatic.some((pattern) => pattern.test(normalized));
  const parentOwner = scrollOwnedByParent.get(normalized);

  if (hasMap || hasTable) {
    dynamic.push({
      file: normalized,
      maps: lines.filter((line) => /\.map\s*\(/.test(line)).length,
      tables: lines.filter((line) => /<Table\b/.test(line)).length,
      scroll: hasScrollableModule ? "ScrollableModuleContainer" : parentOwner ? parentOwner : "missing/needs review",
      status: excluded ? "static or modal/control surface" : hasScrollableModule || parentOwner ? "covered" : "review",
    });
  }

  if (hasRawVerticalOverflow && !normalized.includes("components/shared/scrollable-module-container.tsx")) {
    riskyOverflow.push(normalized);
  }

  lines.forEach((line, index) => {
    if (/<TableHeader\b/.test(line) && !/sticky/.test(line)) {
      tableIssues.push(`${normalized}:${index + 1}`);
    }
  });
}

const reviewItems = dynamic.filter((item) => item.status === "review");

console.log("Scroll audit");
console.log(`Files scanned: ${files.length}`);
console.log(`Dynamic render files: ${dynamic.length}`);
console.log(`Covered by ScrollableModuleContainer or parent owner: ${dynamic.filter((item) => item.status === "covered").length}`);
console.log(`Static/modal/control surfaces: ${dynamic.filter((item) => item.status === "static or modal/control surface").length}`);
console.log(`Needs manual review: ${reviewItems.length}`);

if (reviewItems.length > 0) {
  console.log("\nDynamic files needing review:");
  for (const item of reviewItems) {
    console.log(`- ${item.file} maps=${item.maps} tables=${item.tables} scroll=${item.scroll}`);
  }
}

if (tableIssues.length > 0) {
  console.log("\nTable headers without sticky class:");
  for (const issue of tableIssues) {
    console.log(`- ${issue}`);
  }
}

if (riskyOverflow.length > 0) {
  console.log("\nRaw vertical overflow usage to inspect:");
  for (const file of [...new Set(riskyOverflow)].sort()) {
    console.log(`- ${file}`);
  }
}

console.log("\nRule: page headers, stats, filters, search, tabs, and actions stay outside the scroll area; dynamic records live in ScrollableModuleContainer or an explicitly documented parent owner.");
