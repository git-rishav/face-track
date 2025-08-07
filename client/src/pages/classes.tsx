import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { auth } from "../../../firebase";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type InsertClass } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus,
  Calendar,
  MapPin,
  Users,
  Edit2,
  Trash2,
  Camera
} from "lucide-react";
import CreateClassModal from "@/components/modals/create-class-modal";
import { Link } from "wouter";

export default function Classes() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const user = auth.currentUser;
  const { toast } = useToast();

  const { data: classes, isLoading } = useQuery({
    queryKey: ['/api/classes', user?.uid],
    queryFn: () => apiRequest('GET', `/api/classes?facultyId=${user?.uid || 'faculty-1'}`).then(res => res.json()),
    enabled: !!user,
    refetchOnWindowFocus: true,
    refetchInterval: 30000, // Refetch every 30 seconds for real-time updates
  });

  const deleteClassMutation = useMutation({
    mutationFn: async (classId: string) => {
      const response = await apiRequest('DELETE', `/api/classes/${classId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/classes', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['/api/classes'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      
      // Force immediate refetch
      queryClient.refetchQueries({ queryKey: ['/api/classes', user?.uid] });
      
      toast({
        title: "✅ Class Deleted",
        description: "Class has been successfully removed from your list",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete class",
        variant: "destructive",
      });
    },
  });


  if (isLoading) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <div className="space-y-2">
                      <div className="w-32 h-5 bg-muted rounded"></div>
                      <div className="w-24 h-4 bg-muted rounded"></div>
                    </div>
                    <div className="flex space-x-1">
                      <div className="w-8 h-8 bg-muted rounded"></div>
                      <div className="w-8 h-8 bg-muted rounded"></div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="w-full h-4 bg-muted rounded"></div>
                    <div className="w-full h-4 bg-muted rounded"></div>
                    <div className="w-3/4 h-4 bg-muted rounded"></div>
                  </div>
                  <div className="pt-4 border-t">
                    <div className="flex justify-between items-end">
                      <div className="space-y-2">
                        <div className="w-20 h-4 bg-muted rounded"></div>
                        <div className="w-12 h-6 bg-muted rounded"></div>
                      </div>
                      <div className="w-24 h-8 bg-muted rounded"></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold">My Classes</h2>
          <p className="text-muted-foreground">Manage your classes and view details</p>
        </div>
        <Button 
          onClick={() => setIsCreateModalOpen(true)}
          data-testid="button-create-class-modal"
          className="bg-primary hover:bg-primary/90"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Class
        </Button>
      </div>

      {/* Classes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {classes && classes.length > 0 ? (
          classes.map((cls: any) => (
            <Card key={cls.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground" data-testid={`class-${cls.id}-name`}>
                      {cls.courseCode} - {cls.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {cls.semester} • {cls.section}
                    </p>
                  </div>
                  <div className="flex space-x-1">
                    <Button variant="ghost" size="icon" data-testid={`button-edit-${cls.id}`}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => deleteClassMutation.mutate(cls.id)}
                      disabled={deleteClassMutation.isPending}
                      data-testid={`button-delete-${cls.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4 mr-3" />
                    <span>
                      {cls.days?.join(', ')} • {cls.startTime}-{cls.endTime}
                    </span>
                  </div>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4 mr-3" />
                    <span>{cls.location}</span>
                  </div>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Users className="w-4 h-4 mr-3" />
                    <span>{cls.enrollmentCount} Students Enrolled</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm text-muted-foreground">Avg. Attendance</span>
                      <p className={`text-lg font-semibold ${
                        cls.averageAttendance >= 80 
                          ? 'text-green-600 dark:text-green-400'
                          : cls.averageAttendance >= 60
                          ? 'text-yellow-600 dark:text-yellow-400' 
                          : 'text-red-600 dark:text-red-400'
                      }`} data-testid={`class-${cls.id}-attendance`}>
                        {Math.round(cls.averageAttendance)}%
                      </p>
                    </div>
                    <Link href="/recognition">
                      <Button size="sm" data-testid={`button-take-attendance-${cls.id}`}>
                        <Camera className="w-4 h-4 mr-2" />
                        Take Attendance
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full">
            <Card>
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <Plus className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No Classes Found</h3>
                <p className="text-muted-foreground mb-4">
                  Get started by creating your first class
                </p>
                <Button onClick={() => setIsCreateModalOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Class
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <CreateClassModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
      />
    </div>
  );
}
