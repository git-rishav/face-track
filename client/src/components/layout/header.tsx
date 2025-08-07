import { Bell, Settings, Moon, Sun, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import AccountDetailsModal from "@/components/modals/account-details-modal";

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
  const { toast } = useToast();
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [notifications] = useState([
    { id: 1, title: "New class created", time: "2 min ago", unread: true },
    { id: 2, title: "Student registered", time: "1 hour ago", unread: true },
    { id: 3, title: "Attendance recorded", time: "2 hours ago", unread: false },
  ]);
  
  const currentPage = pageInfo[location as keyof typeof pageInfo] || pageInfo["/"];

  const handleNotificationClick = () => {
    // Open notifications panel
    toast({
      title: "Notifications",
      description: "Notifications panel opened",
    });
  };

  const handleAccountDetailsClick = () => {
    setAccountModalOpen(true);
  };

  const unreadCount = notifications.filter(n => n.unread).length;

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
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative text-muted-foreground hover:text-foreground"
                data-testid="button-notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="absolute -top-1 -right-1 w-5 h-5 rounded-full p-0 flex items-center justify-center text-xs"
                  >
                    {unreadCount}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <div className="p-2">
                <h3 className="font-semibold mb-2">Notifications</h3>
                {notifications.map((notification) => (
                  <DropdownMenuItem
                    key={notification.id}
                    className="flex flex-col items-start p-3 cursor-pointer"
                    onClick={handleNotificationClick}
                  >
                    <div className="flex items-start justify-between w-full">
                      <div className="flex-1">
                        <p className={`text-sm ${notification.unread ? 'font-medium' : ''}`}>
                          {notification.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {notification.time}
                        </p>
                      </div>
                      {notification.unread && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full ml-2 mt-1" />
                      )}
                    </div>
                  </DropdownMenuItem>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Settings */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground"
                data-testid="button-settings"
              >
                <Settings className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem 
                onClick={handleAccountDetailsClick}
                className="cursor-pointer"
                data-testid="menu-account-details"
              >
                <User className="w-4 h-4 mr-2" />
                Account Details
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Account Details Modal */}
      <AccountDetailsModal 
        open={accountModalOpen} 
        onOpenChange={setAccountModalOpen} 
      />
    </header>
  );
}
