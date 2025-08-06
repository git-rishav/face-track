import { useState, useEffect } from "react";
import { db, auth } from "../../../firebase"; // adjust path if needed
import { collection, query, where, getDocs } from "firebase/firestore";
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


  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    // Fetch attendance records
    const fetchAttendance = async () => {
      let attendanceQuery = query(
        collection(db, "attendance"),
        where("facultyId", "==", user.uid)
      );

      // Optionally filter by class
      if (classFilter !== "all") {
        attendanceQuery = query(attendanceQuery, where("classId", "==", classFilter));
      }

      // Optionally filter by date
      let records = [];
      const querySnapshot = await getDocs(attendanceQuery);
      records = querySnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        // Now filter by date in JS (date filtering in Firestore for ranges requires compound indexes)
        .filter((record: any) => {
          const recordDate = record.date ? new Date(record.date) : null;
          const from = fromDate ? new Date(fromDate) : null;
          const to = toDate ? new Date(toDate) : null;
          if (from && recordDate && recordDate < from) return false;
          if (to && recordDate && recordDate > to) return false;
          return true;
        });
      setAttendanceRecords(records);
      setLoading(false);
    };

    // Fetch classes
    const fetchClasses = async () => {
      const q = query(collection(db, "classes"), where("facultyId", "==", user?.uid));
      const querySnapshot = await getDocs(q);
      setClasses(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };

    fetchAttendance();
    fetchClasses();
    // Re-fetch attendance when filters change
  // eslint-disable-next-line
  }, [user, classFilter, fromDate, toDate]);

  const handleExportCSV = async () => {
    try {
      // Create CSV content
      const csvContent = attendanceRecords.map((record: any) => {
        const classData = classes.find((c: any) => c.id === record.classId);
        return [
          new Date(record.date).toLocaleDateString(),
          classData?.courseCode || 'Unknown',
          record.presentCount || 0,
          record.totalStudents || 0,
          `${Math.round(((record.presentCount || 0) / (record.totalStudents || 1)) * 100)}%`
        ].join(',');
      });
      
      const csvHeader = 'Date,Class,Present,Total,Attendance Rate\n';
      const csvData = csvHeader + csvContent.join('\n');
      
      // Download CSV
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'attendance-report.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Export successful",
        description: "Attendance data has been downloaded as CSV",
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
                className="w-full"
                onClick={() => window.location.reload()} // Simple filter refresh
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
