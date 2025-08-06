import { useState, useEffect } from "react";
import { db, auth } from "../../../firebase";
import { collection, query, where, getDocs } from "firebase/firestore";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  GraduationCap, 
  Users, 
  Percent, 
  CalendarCheck,
  ClipboardCheck,
  UserPlus,
  TriangleAlert,
  Camera,
  Plus,
  Download
} from "lucide-react";
import { Link } from "wouter";

function StatCard({ title, value, icon: Icon, className }: {
  title: string;
  value: string | number;
  icon: any;
  className?: string;
}) {
  return (
    <Card className={`stats-card ${className}`}>
      <CardContent className="flex items-center p-6">
        <div className={`p-3 rounded-lg mr-4 ${className}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold text-foreground" data-testid={`stat-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const user = auth.currentUser;

  const [stats, setStats] = useState<any>({});
  const [statsLoading, setStatsLoading] = useState(true);
  const [classes, setClasses] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    setStatsLoading(true);

    const fetchClasses = async () => {
      const q = query(collection(db, "classes"), where("facultyId", "==", user.uid));
      const querySnapshot = await getDocs(q);
      const classArray = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setClasses(classArray);

      setStats({
        activeClasses: classArray.length,
        totalStudents: classArray.reduce((acc, cur: any) => acc + (cur.enrollmentCount || 0), 0),
        averageAttendance: 
          classArray.length > 0 
            ? Math.round(
                classArray.reduce((acc, cur: any) => acc + (cur.averageAttendance || 0), 0) / classArray.length
              )
            : 0,
        classesToday: classArray.filter((cls: any) => {
          // adjust this for your weekday format if needed
          const today = new Date().toLocaleDateString('en-US', { weekday: 'short' });
          return cls.days && cls.days.includes(today);
        }).length,
      });

      setStatsLoading(false);
    };

    fetchClasses();
  }, [user]);


  if (statsLoading) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-muted rounded-lg mr-4"></div>
                  <div className="space-y-2">
                    <div className="w-20 h-4 bg-muted rounded"></div>
                    <div className="w-12 h-6 bg-muted rounded"></div>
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
    <div className="p-6 space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          title="Active Classes"
          value={stats?.activeClasses || 0}
          icon={GraduationCap}
          className="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
        />
        <StatCard
          title="Total Students"
          value={stats?.totalStudents || 0}
          icon={Users}
          className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
        />
        <StatCard
          title="Avg. Attendance"
          value={`${stats?.averageAttendance || 0}%`}
          icon={Percent}
          className="bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400"
        />
        <StatCard
          title="Classes Today"
          value={stats?.classesToday || 0}
          icon={CalendarCheck}
          className="bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <Card className="xl:col-span-2">
          <div className="p-6 border-b border-border">
            <h3 className="text-lg font-semibold">Recent Activity</h3>
          </div>
          <CardContent className="p-6 space-y-6">
            <div className="flex items-start space-x-4">
              <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center justify-center flex-shrink-0">
                <ClipboardCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Attendance recorded for CS101</p>
                <p className="text-sm text-muted-foreground">28 out of 30 students present</p>
                <p className="text-xs text-muted-foreground mt-1">2 hours ago</p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="w-10 h-10 bg-green-50 dark:bg-green-900/20 rounded-lg flex items-center justify-center flex-shrink-0">
                <UserPlus className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">New student registered</p>
                <p className="text-sm text-muted-foreground">Alex Thompson joined CS102</p>
                <p className="text-xs text-muted-foreground mt-1">4 hours ago</p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="w-10 h-10 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg flex items-center justify-center flex-shrink-0">
                <TriangleAlert className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Low attendance alert</p>
                <p className="text-sm text-muted-foreground">CS205 has attendance below 70%</p>
                <p className="text-xs text-muted-foreground mt-1">1 day ago</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions & Today's Schedule */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold">Quick Actions</h3>
            </div>
            <CardContent className="p-6 space-y-4">
              <Link href="/recognition">
                <Button className="w-full justify-start bg-primary hover:bg-primary/90" data-testid="button-take-attendance">
                  <Camera className="w-4 h-4 mr-3" />
                  Take Attendance
                </Button>
              </Link>
              
              <Link href="/classes">
                <Button variant="outline" className="w-full justify-start" data-testid="button-create-class">
                  <Plus className="w-4 h-4 mr-3" />
                  Create New Class
                </Button>
              </Link>
              
              <Link href="/students">
                <Button variant="outline" className="w-full justify-start" data-testid="button-register-student">
                  <UserPlus className="w-4 h-4 mr-3" />
                  Register Student
                </Button>
              </Link>
              
              <Link href="/attendance">
                <Button variant="outline" className="w-full justify-start" data-testid="button-export-reports">
                  <Download className="w-4 h-4 mr-3" />
                  Export Reports
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Today's Schedule */}
          <Card>
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold">Today's Schedule</h3>
            </div>
            <CardContent className="p-6 space-y-4">
              {classes && classes.length > 0 ? (
                classes.slice(0, 3).map((cls: any, index: number) => (
                  <div key={cls.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div>
                      <p className="font-medium text-foreground" data-testid={`class-${index}-name`}>
                        {cls.courseCode}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {cls.startTime} - {cls.endTime}
                      </p>
                    </div>
                    <Badge variant="secondary" data-testid={`class-${index}-status`}>
                      {index === 0 ? "Active" : index === 1 ? "Upcoming" : "Scheduled"}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-center py-4">
                  No classes scheduled for today
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
