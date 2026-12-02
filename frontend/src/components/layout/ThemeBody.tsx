import { cn } from "@/lib/utils";

interface ThemeBodyProps {
  children: React.ReactNode;
  activeThemeValue?: string;
}

export function ThemeBody({ children }: ThemeBodyProps) {
  // This component now just wraps children without adding body tag
  // The body classes are applied in the layout
  return <>{children}</>;
}

// Export a function to get the theme classes for use in layouts
export function getThemeClasses(activeThemeValue?: string): string {
  const theme = activeThemeValue || "blue";
  const isScaled = theme.endsWith("-scaled");
  const themeClass = theme ? `theme-${theme}` : "theme-blue";

  return cn(
    "bg-background overflow-hidden overscroll-none font-sans antialiased",
    themeClass,
    isScaled ? "theme-scaled" : ""
  );
}
