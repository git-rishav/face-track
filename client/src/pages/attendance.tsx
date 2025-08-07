import { useState } from "react";
import { auth } from "../../../firebase";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Download,
  Camera,
  Eye,
  Trash2,
  Calendar
} from "lucide-react";
import { Link } from "wouter";
import { exportAttendanceData } from "@/lib/csv-export";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function Attendance() {
  const [classFilter, setClassFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const { toast } = useToast();

  const user = auth.currentUser;


  const userId = user?.uid || 'faculty-1';

  // Build API query parameters
  const getQueryParams = () => {
    const params = new URLSearchParams({ facultyId: userId });
    if (classFilter !== 'all') params.append('classId', classFilter);
    if (fromDate) params.append('fromDate', fromDate);
    if (toDate) params.append('toDate', toDate);
    return params.toString();
  };

  // Fetch attendance records using API
  const { data: attendanceRecords, isLoading: loading } = useQuery({
    queryKey: ['/api/attendance', userId, classFilter, fromDate, toDate],
    queryFn: () => apiRequest('GET', `/api/attendance?${getQueryParams()}`).then(res => res.json()),
    enabled: !!userId,
    refetchOnWindowFocus: true,
  });

  // Fetch classes using API
  const { data: classes } = useQuery({
    queryKey: ['/api/classes', userId],
    queryFn: () => apiRequest('GET', `/api/classes?facultyId=${userId}`).then(res => res.json()),
    enabled: !!userId,
  });

  const handleExportCSV = async () => {
    try {
      // Use the server CSV export endpoint for better data formatting
      const queryParams = getQueryParams();
      const response = await fetch(`/api/attendance/export/csv?${queryParams}`);
      
      if (!response.ok) {
        throw new Error('Export failed');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `attendance-report-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "✅ Export Successful!",
        description: "Detailed attendance report with student data has been downloaded",
      });
    } catch (error) {
      toast({
        title: "Export failed",
        description: "Failed to export attendance data",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="space-y-4">
          <div className="animate-pulse">
            <div className="h-8 w-48 bg-muted rounded mb-2"></div>
            <div className="h-4 w-64 bg-muted rounded"></div>
          </div>
          {[...Array(2)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {[...Array(4)].map((_, j) => (
                    <div key={j} className="h-20 bg-muted rounded animate-pulse"></div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 dark:from-gray-900 dark:via-blue-900 dark:to-purple-900 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Attendance Records</h2>
          <p className="text-muted-foreground text-lg">View and manage attendance data</p>
        </div>
        <div className="flex space-x-3">
          <Button 
            onClick={handleExportCSV}
            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg transition-all duration-200 transform hover:scale-105"
            data-testid="button-export-csv"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Link href="/recognition">
            <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg transition-all duration-200 transform hover:scale-105" data-testid="button-take-attendance-main">
              <Camera className="w-4 h-4 mr-2" />
              Take Attendance
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-6 bg-white/90 dark:bg-gray-900/90 backdrop-blur-lg border-0 shadow-xl">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="class-filter" className="text-sm font-medium mb-2 block">
                Class
              </Label>
              <Select value={classFilter} onValueChange={setClassFilter}>
                <SelectTrigger data-testid="select-class-filter">
                  <SelectValue placeholder="All Classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  {classes?.map((cls: any) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.courseCode} - {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="from-date" className="text-sm font-medium mb-2 block">
                Date From
              </Label>
              <Input
                id="from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                data-testid="input-from-date"
              />
            </div>
            
            <div>
              <Label htmlFor="to-date" className="text-sm font-medium mb-2 block">
                Date To
              </Label>
              <Input
                id="to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                data-testid="input-to-date"
              />
            </div>
            
            <div className="flex items-end">
              <Button 
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
                onClick={() => {/* Filters are automatically applied through React Query */}}
                data-testid="button-apply-filters"
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attendance Records Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Present</TableHead>
                <TableHead>Absent</TableHead>
                <TableHead>Percentage</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attendanceRecords && attendanceRecords.length > 0 ? (
                attendanceRecords.map((record: any) => {
                  const percentage = record.totalStudents > 0 
                    ? Math.round((record.presentCount / record.totalStudents) * 100)
                    : 0;
                  
                  return (
                    <TableRow key={record.id} className="hover:bg-muted/50">
                      <TableCell data-testid={`record-${record.id}-date`}>
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span>
                            {record.date ? format(new Date(record.date), 'MMM dd, yyyy') : 'N/A'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" data-testid={`record-${record.id}-class`}>
                          {record.courseCode}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-green-600 dark:text-green-400 font-medium" data-testid={`record-${record.id}-present`}>
                          {record.presentCount}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-red-600 dark:text-red-400 font-medium" data-testid={`record-${record.id}-absent`}>
                          {record.absentCount}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium" data-testid={`record-${record.id}-percentage`}>
                            {percentage}%
                          </span>
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-300 ${
                                percentage >= 80 ? 'bg-green-500' : 
                                percentage >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`record-${record.id}-location`}>
                        {record.location || 'N/A'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            data-testid={`button-view-details-${record.id}`}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            data-testid={`button-delete-record-${record.id}`}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-32">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                        <Camera className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">No Attendance Records</h3>
                      <p className="text-muted-foreground mb-4">
                        Start by taking attendance for your classes
                      </p>
                      <Link href="/recognition">
                        <Button>
                          <Camera className="w-4 h-4 mr-2" />
                          Take Attendance
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
