import { Link, useLocation } from "wouter";
import { 
  BarChart3, 
  Users, 
  GraduationCap, 
  ClipboardCheck, 
  Camera,
  LogOut,
  User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { auth } from "../../../../firebase";
import { apiRequest } from "@/lib/queryClient";

const navigation = [
  { name: "Dashboard", href: "/", icon: BarChart3 },
  { name: "My Classes", href: "/classes", icon: GraduationCap },
  { name: "Students", href: "/students", icon: Users },
  { name: "Attendance", href: "/attendance", icon: ClipboardCheck },
  { name: "Face Recognition", href: "/recognition", icon: Camera },
];

export default function Sidebar() {
  const [location] = useLocation();
  const user = auth.currentUser;
  const userId = user?.uid || 'faculty-1';

  // Fetch current user details
  const { data: userDetails } = useQuery({
    queryKey: ['/api/users', userId],
    queryFn: () => apiRequest('GET', `/api/users/${userId}`).then(res => res.json()),
    enabled: !!userId,
    refetchOnWindowFocus: true,
  });

  const handleLogout = () => {
    localStorage.removeItem('user');
    window.location.reload();
  };

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">AttendanceHub</h1>
            <p className="text-xs text-muted-foreground">Faculty Portal</p>
          </div>
        </div>
      </div>

      {/* User Profile */}
      <div className="px-6 mb-6">
        <div className="flex items-center space-x-3 p-3 bg-primary/10 dark:bg-primary/20 rounded-lg">
          <Avatar className="w-10 h-10">
            <AvatarFallback>
              <User className="w-5 h-5" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate" data-testid="text-user-name">
              {userDetails?.name || 'Dr. Sarah Johnson'}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {userDetails?.department || 'Computer Science'}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <li key={item.name}>
                <Link 
                  href={item.href}
                  className={cn(
                    "flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-colors",
                    isActive 
                      ? "sidebar-nav-active" 
                      : "sidebar-nav-item"
                  )}
                  data-testid={`link-${item.name.toLowerCase().replace(' ', '-')}`}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-border">
        <Button
          onClick={handleLogout}
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-foreground"
          data-testid="button-logout"
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
