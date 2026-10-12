"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Package,
  FolderKanban,
  Calendar,
  FileText,
  Users,
  ChevronRight,
  X,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { safeLookup } from "@/lib/status-utils";
import { cn } from "@/lib/utils";
import { useAppData } from "@/lib/app-data-context";

// Search result types
type SearchCategory = "assets" | "projects" | "events" | "requests" | "users";

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  category: SearchCategory;
  url: string;
  metadata?: Record<string, string>;
}

// Category configuration
const categoryConfig: Record<
  SearchCategory,
  { label: string; icon: typeof Search; color: string; bgColor: string }
> = {
  assets: {
    label: "Assets",
    icon: Package,
    color: "text-blue-600",
    bgColor: "bg-blue-100",
  },
  projects: {
    label: "Projects",
    icon: FolderKanban,
    color: "text-purple-600",
    bgColor: "bg-purple-100",
  },
  events: {
    label: "Events",
    icon: Calendar,
    color: "text-green-600",
    bgColor: "bg-green-100",
  },
  requests: {
    label: "Requests",
    icon: FileText,
    color: "text-amber-600",
    bgColor: "bg-amber-100",
  },
  users: {
    label: "Users",
    icon: Users,
    color: "text-rose-600",
    bgColor: "bg-rose-100",
  },
};

export function GlobalSearch() {
  const router = useRouter();
  const { inventory, projects, events, requests } = useAppData();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const searchIndex = useMemo((): SearchResult[] => {
    const results: SearchResult[] = [];

    inventory.forEach((item) => {
      results.push({
        id: item.id,
        title: item.name,
        subtitle: `${item.type.charAt(0).toUpperCase() + item.type.slice(1)} - ${item.status}`,
        category: "assets",
        url: `/inventory/${item.id}`,
        metadata: { location: item.location, status: item.status },
      });
    });

    projects.forEach((project) => {
      results.push({
        id: project.id,
        title: project.name,
        subtitle: `Lead: ${project.lead} - ${project.status}`,
        category: "projects",
        url: `/projects/${project.id}`,
        metadata: { status: project.status },
      });
    });

    events.forEach((event) => {
      results.push({
        id: event.id,
        title: event.title,
        subtitle: `${new Date(event.startDate).toLocaleDateString()} - ${event.location}`,
        category: "events",
        url: `/events/${event.id}`,
        metadata: { status: event.status, location: event.location },
      });
    });

    requests.forEach((request) => {
      results.push({
        id: request.id,
        title: request.title,
        subtitle: `${request.requestNumber} - ${request.status}`,
        category: "requests",
        url: `/requests?id=${request.id}`,
        metadata: { status: request.status, type: request.type },
      });
    });

    return results;
  }, [events, inventory, projects, requests]);

  // Filter results based on query
  const filteredResults = useMemo(() => {
    if (!query.trim()) return [];

    const lowerQuery = query.toLowerCase();
    return searchIndex
      .filter(
        (result) =>
          result.title.toLowerCase().includes(lowerQuery) ||
          result.subtitle.toLowerCase().includes(lowerQuery)
      )
      .slice(0, 20); // Limit to 20 results
  }, [query, searchIndex]);

  // Group results by category
  const groupedResults = useMemo(() => {
    const groups: Record<SearchCategory, SearchResult[]> = {
      assets: [],
      projects: [],
      events: [],
      requests: [],
      users: [],
    };

    filteredResults.forEach((result) => {
      groups[result.category].push(result);
    });

    return Object.entries(groups).filter(([, items]) => items.length > 0) as [
      SearchCategory,
      SearchResult[]
    ][];
  }, [filteredResults]);

  // Flatten grouped results for keyboard navigation
  const flatResults = useMemo(() => {
    return groupedResults.flatMap(([, items]) => items);
  }, [groupedResults]);

  // Simulate loading state
  useEffect(() => {
    if (query) {
      setIsLoading(true);
      const timer = setTimeout(() => setIsLoading(false), 150);
      return () => clearTimeout(timer);
    }
    setIsLoading(false);
  }, [query]);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredResults]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Global shortcut to open search
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }

      if (!isOpen) return;

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < flatResults.length - 1 ? prev + 1 : prev
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
          break;
        case "Enter":
          e.preventDefault();
          if (flatResults[selectedIndex]) {
            handleSelect(flatResults[selectedIndex]);
          }
          break;
        case "Escape":
          e.preventDefault();
          setIsOpen(false);
          inputRef.current?.blur();
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, flatResults, selectedIndex]);

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (result: SearchResult) => {
    setQuery("");
    setIsOpen(false);
    router.push(result.url);
  };

  const handleClear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative w-80">
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          placeholder="Search assets, projects, events..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          className="w-full pl-9 pr-20 border-border/60 bg-background/50 focus:bg-background focus:border-border transition-all duration-200"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {query && (
            <button
              onClick={handleClear}
              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-xs font-medium text-muted-foreground">
            {"\u2318"}K
          </kbd>
        </div>
      </div>

      {/* Search Results Dropdown */}
      {isOpen && query.trim() && (
        <div className="absolute top-full left-0 right-0 mt-2 rounded-lg border border-border bg-card shadow-lg z-50 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="py-8 text-center">
              <Search className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground">
                No results found for &quot;{query}&quot;
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Try searching for assets, projects, events, requests, or users
              </p>
            </div>
          ) : (
            <ScrollableModuleContainer size="dashboard" mobileNatural={false} className="max-h-[400px]">
              <div className="p-2">
                {groupedResults.map(([category, items]) => {
                  const config = safeLookup(categoryConfig, category as SearchCategory, {
                    label: category ?? "Unknown",
                    icon: Search,
                    color: "text-muted-foreground",
                    bgColor: "bg-muted"
                  });
                  const Icon = config.icon;

                  return (
                    <div key={category} className="mb-3 last:mb-0">
                      {/* Category Header */}
                      <div className="flex items-center gap-2 px-2 py-1.5 mb-1">
                        <div
                          className={cn(
                            "flex h-5 w-5 items-center justify-center rounded",
                            config.bgColor
                          )}
                        >
                          <Icon className={cn("h-3 w-3", config.color)} />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          {config.label}
                        </span>
                        <Badge variant="secondary" className="text-xs h-4 px-1.5 ml-auto">
                          {items.length}
                        </Badge>
                      </div>

                      {/* Results */}
                      <div className="space-y-0.5">
                        {items.map((result) => {
                          const globalIndex = flatResults.indexOf(result);
                          const isSelected = globalIndex === selectedIndex;

                          return (
                            <button
                              key={result.id}
                              onClick={() => handleSelect(result)}
                              onMouseEnter={() => setSelectedIndex(globalIndex)}
                              className={cn(
                                "w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-colors",
                                isSelected
                                  ? "bg-primary/10 text-foreground"
                                  : "hover:bg-muted/50 text-foreground"
                              )}
                            >
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {result.title}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {result.subtitle}
                                </p>
                              </div>
                              <ChevronRight
                                className={cn(
                                  "h-4 w-4 shrink-0 transition-opacity",
                                  isSelected
                                    ? "opacity-100 text-primary"
                                    : "opacity-0"
                                )}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="border-t border-border px-3 py-2 bg-muted/30">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{filteredResults.length} results</span>
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <kbd className="px-1 py-0.5 rounded border border-border bg-background text-xs">
                        {"\u2191"}
                      </kbd>
                      <kbd className="px-1 py-0.5 rounded border border-border bg-background text-xs">
                        {"\u2193"}
                      </kbd>
                      navigate
                    </span>
                    <span className="flex items-center gap-1">
                      <kbd className="px-1.5 py-0.5 rounded border border-border bg-background text-xs">
                        {"\u21B5"}
                      </kbd>
                      select
                    </span>
                  </div>
                </div>
              </div>
            </ScrollableModuleContainer>
          )}
        </div>
      )}
    </div>
  );
}
