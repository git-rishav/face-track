import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { auth } from "../../../firebase";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { type InsertStudent } from "@shared/schema";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  UserPlus,
  Search,
  Filter,
  Edit2,
  Trash2,
  User
} from "lucide-react";
import RegisterStudentModal from "@/components/modals/register-student-modal";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function Students() {
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");
  const user = auth.currentUser;
  const { toast } = useToast();

  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ['/api/students', user?.uid],
    queryFn: () => apiRequest('GET', `/api/students?facultyId=${user?.uid || 'faculty-1'}`).then(res => res.json()),
    enabled: !!user,
    refetchOnWindowFocus: true,
    refetchInterval: 30000, // Refetch every 30 seconds for real-time updates
  });

  const { data: classes } = useQuery({
    queryKey: ['/api/classes', user?.uid],
    queryFn: () => apiRequest('GET', `/api/classes?facultyId=${user?.uid || 'faculty-1'}`).then(res => res.json()),
    enabled: !!user,
    refetchOnWindowFocus: true,
  });

  const deleteStudentMutation = useMutation({
    mutationFn: async (studentId: string) => {
      const response = await apiRequest('DELETE', `/api/students/${studentId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/students', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      
      // Force immediate refetch
      queryClient.refetchQueries({ queryKey: ['/api/students', user?.uid] });
      
      toast({
        title: "✅ Student Deleted",
        description: "Student has been successfully removed from your list",
      });
    },
    onError: () => {
      toast({
        title: "Error", 
        description: "Failed to delete student",
        variant: "destructive",
      });
    },
  });


  const filteredStudents = students?.filter((student: any) => {
    const matchesSearch = 
      student.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesClass = selectedClass === "all" || 
      student.classes.some((cls: any) => cls.id === selectedClass);

    return matchesSearch && matchesClass;
  }) || [];

  if (studentsLoading) {
    return (
      <div className="p-6">
        <div className="space-y-4">
          <div className="animate-pulse">
            <div className="h-8 w-48 bg-muted rounded mb-2"></div>
            <div className="h-4 w-64 bg-muted rounded"></div>
          </div>
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-10 bg-muted rounded animate-pulse"></div>
                ))}
              </div>
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-muted rounded animate-pulse"></div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold">Students</h2>
          <p className="text-muted-foreground">Manage student registrations and profiles</p>
        </div>
        <Button 
          onClick={() => setIsRegisterModalOpen(true)}
          data-testid="button-register-student-modal"
          className="bg-primary hover:bg-primary/90"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Register Student
        </Button>
      </div>

      {/* Search and Filters */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 md:space-x-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-students"
                />
              </div>
            </div>
            <div className="flex space-x-4">
              <Select value={selectedClass} onValueChange={setSelectedClass}>
                <SelectTrigger className="w-48" data-testid="select-class-filter">
                  <SelectValue placeholder="All Classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  {classes?.map((cls: any) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.courseCode}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" data-testid="button-filter">
                <Filter className="w-4 h-4 mr-2" />
                Filter
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Students Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Student ID</TableHead>
                <TableHead>Classes</TableHead>
                <TableHead>Attendance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.length > 0 ? (
                filteredStudents.map((student: any) => (
                  <TableRow key={student.id} className="hover:bg-muted/50">
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-10 h-10">
                          <AvatarFallback>
                            <User className="w-5 h-5" />
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium" data-testid={`student-${student.id}-name`}>
                            {student.firstName} {student.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {student.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell data-testid={`student-${student.id}-id`}>
                      {student.studentId}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {student.classes.map((cls: any) => (
                          <Badge key={cls.id} variant="secondary" className="text-xs">
                            {cls.courseCode}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell data-testid={`student-${student.id}-attendance`}>
                      <span className={`font-medium ${
                        student.attendancePercentage >= 80 
                          ? 'text-green-600 dark:text-green-400'
                          : student.attendancePercentage >= 60
                          ? 'text-yellow-600 dark:text-yellow-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {Math.round(student.attendancePercentage)}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={student.isActive ? "default" : "secondary"}
                        data-testid={`student-${student.id}-status`}
                      >
                        {student.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          data-testid={`button-edit-student-${student.id}`}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => deleteStudentMutation.mutate(student.id)}
                          disabled={deleteStudentMutation.isPending}
                          data-testid={`button-delete-student-${student.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-32">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                        <UserPlus className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">No Students Found</h3>
                      <p className="text-muted-foreground mb-4">
                        {searchQuery || selectedClass !== "all" 
                          ? "Try adjusting your search or filter criteria"
                          : "Get started by registering your first student"
                        }
                      </p>
                      {!searchQuery && selectedClass === "all" && (
                        <Button onClick={() => setIsRegisterModalOpen(true)}>
                          <UserPlus className="w-4 h-4 mr-2" />
                          Register Student
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <RegisterStudentModal
        open={isRegisterModalOpen}
        onOpenChange={setIsRegisterModalOpen}
      />
    </div>
  );
}
