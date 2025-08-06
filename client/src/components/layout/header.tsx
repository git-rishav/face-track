import { Bell, Settings, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { useLocation } from "wouter";

const pageInfo = {
  "/": {
    title: "Dashboard Overview",
    subtitle: "Manage your classes and track attendance"
  },
  "/classes": {
    title: "My Classes",
    subtitle: "Manage your classes and view details"
  },
  "/students": {
    title: "Students",
    subtitle: "Manage student registrations and profiles"
  },
  "/attendance": {
    title: "Attendance Records", 
    subtitle: "View and manage attendance data"
  },
  "/recognition": {
    title: "Face Recognition Attendance",
    subtitle: "Capture attendance using face recognition technology"
  }
};

export default function Header() {
  const { theme, toggleTheme } = useTheme();
  const [location] = useLocation();
  
  const currentPage = pageInfo[location as keyof typeof pageInfo] || pageInfo["/"];

  return (
    <header className="bg-card border-b border-border">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground" data-testid="text-page-title">
            {currentPage.title}
          </h2>
          <p className="text-sm text-muted-foreground" data-testid="text-page-subtitle">
            {currentPage.subtitle}
          </p>
        </div>

        <div className="flex items-center space-x-4">
          {/* Dark mode toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            data-testid="button-toggle-theme"
            className="text-muted-foreground hover:text-foreground"
          >
            {theme === "dark" ? (
              <Sun className="w-5 h-5" />
            ) : (
              <Moon className="w-5 h-5" />
            )}
          </Button>

          {/* Notifications */}
          <Button
            variant="ghost"
            size="icon"
            className="relative text-muted-foreground hover:text-foreground"
            data-testid="button-notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
          </Button>

          {/* Settings */}
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
            data-testid="button-settings"
          >
            <Settings className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
