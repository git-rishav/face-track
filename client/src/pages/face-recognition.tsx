import { useState, useCallback } from "react";
import { useState, useCallback, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WebcamCapture } from "@/components/ui/webcam-capture";
import { 
  Camera,
  CheckCircle,
  HelpCircle,
  MapPin,
  Users,
  Save
} from "lucide-react";
import { detectFaces, matchFacesToStudents, type RecognitionMatch } from "@/lib/face-recognition";
import { useGeolocation } from "@/hooks/use-geolocation";
import { useToast } from "@/hooks/use-toast";
import { db, auth } from "../../firebase";
import { collection, query, where, getDocs,addDoc } from "firebase/firestore"

export default function FaceRecognition() {
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [recognitionResults, setRecognitionResults] = useState<RecognitionMatch[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string>("");
  
  const { toast } = useToast();
  const location = useGeolocation();
  const user = auth.currentUser;


  cconst [classes, setClasses] = useState<any[]>([]);
    useEffect(() => {
      if (!user) return;
      const fetchClasses = async () => {
        const q = query(collection(db, "classes"), where("facultyId", "==", user.uid));
        const querySnapshot = await getDocs(q);
        setClasses(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      };
      fetchClasses();
    }, [user]);


  const [enrollments, setEnrollments] = useState<any[]>([]);
  useEffect(() => {
    if (!user || !selectedClassId) return;
    const fetchEnrollments = async () => {
      const q = query(collection(db, "enrollments"), where("classId", "==", selectedClassId));
      const querySnapshot = await getDocs(q);
      setEnrollments(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchEnrollments();
  }, [user, selectedClassId]);

  
  const handleCapturePhoto = useCallback(async (imageData: string) => {
    if (!selectedClassId) {
      toast({
        title: "No class selected",
        description: "Please select a class before taking attendance",
        variant: "destructive",
      });
      return;
    }

    setCapturedImage(imageData);
    setIsProcessing(true);

    try {
      // Mock face detection and recognition
      const faces = await detectFaces(imageData);
      const matches = matchFacesToStudents(faces, enrollments || []);
      
      setRecognitionResults(matches);
      
      toast({
        title: "Face recognition complete",
        description: `Detected ${faces.length} face(s), recognized ${matches.filter(m => m.status === 'present').length} student(s)`,
      });
    } catch (error) {
      toast({
        title: "Recognition failed",
        description: "Failed to process image for face recognition",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [selectedClassId, enrollments, toast]);

  const handleSaveAttendance = async () => {
    if (!selectedClassId || recognitionResults.length === 0) {
      toast({
        title: "Cannot save attendance",
        description: "Please capture attendance data first",
        variant: "destructive",
      });
      return;
    }

    try {
      const selectedClass = classes?.find((c: any) => c.id === selectedClassId);
      const totalStudents = enrollments?.length || 0;
      const presentStudents = recognitionResults.filter(r => r.status === 'present');
      const presentCount = presentStudents.length;
      const absentCount = totalStudents - presentCount;

      // Create attendance record
      // Create attendance record in Firestore
      const attendanceDoc = await addDoc(collection(db, "attendance"), {
        classId: selectedClassId,
        facultyId: user.uid,
        date: new Date().toISOString(),
        location: location.latitude && location.longitude 
          ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`
          : selectedClass?.location || 'Unknown',
        totalStudents,
        presentCount,
        absentCount,
        recognitionData: recognitionResults,
      });

      // Prepare entries for present and absent students
      const presentStudents = recognitionResults.filter(r => r.status === 'present');
      const entries = presentStudents.map(r => ({
        attendanceId: attendanceDoc.id,
        studentId: r.student.id,
        status: 'present',
        confidence: r.confidence,
      }));

      if (enrollments) {
        const presentStudentIds = new Set(presentStudents.map(s => s.student.id));
        const absentEntries = enrollments
          .filter((e: any) => !presentStudentIds.has(e.student.id))
          .map((e: any) => ({
            attendanceId: attendanceDoc.id,
            studentId: e.student.id,
            status: 'absent',
            confidence: null,
          }));
        entries.push(...absentEntries);
      }

      // Save entries to Firestore
      for (const entry of entries) {
        await addDoc(collection(db, "attendanceEntries"), entry);
      }


      // Add absent entries for students not detected
      if (enrollments) {
        const presentStudentIds = new Set(presentStudents.map(s => s.student.id));
        const absentEntries = enrollments
          .filter((e: any) => !presentStudentIds.has(e.student.id))
          .map((e: any) => ({
            studentId: e.student.id,
            status: 'absent',
            confidence: null,
          }));
        
        entries.push(...absentEntries);
      }

      await createAttendanceEntriesMutation.mutateAsync({
        recordId: attendanceRecord.id,
        entries,
      });

      toast({
        title: "Attendance saved",
        description: `Recorded attendance for ${presentCount} present and ${absentCount} absent students`,
      });

      // Reset form
      setRecognitionResults([]);
      setCapturedImage("");
      
    } catch (error) {
      toast({
        title: "Failed to save attendance",
        description: "There was an error saving the attendance record",
        variant: "destructive",
      });
    }
  };

  const selectedClass = classes?.find((c: any) => c.id === selectedClassId);

  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Camera Interface */}
        <div className="xl:col-span-2">
          <Card>
            <div className="p-6 border-b border-border">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Camera Feed</h3>
                <div className="flex items-center space-x-2 text-sm">
                  {isProcessing ? (
                    <>
                      <div className="w-2 h-2 bg-yellow-500 rounded-full recognition-pulse"></div>
                      <span className="text-yellow-600 dark:text-yellow-400">Processing...</span>
                    </>
                  ) : recognitionResults.length > 0 ? (
                    <>
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-green-600 dark:text-green-400">Recognition Complete</span>
                    </>
                  ) : (
                    <>
                      <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                      <span className="text-muted-foreground">Ready</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <CardContent className="p-0">
              <WebcamCapture 
                onCapture={handleCapturePhoto}
                data-testid="webcam-capture"
              />
              
              {/* Recognition Controls */}
              <div className="p-6 bg-muted/50 border-t border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
                      <span className="text-sm text-muted-foreground">Recognition Active</span>
                    </div>
                    {selectedClass && (
                      <div className="text-sm text-muted-foreground">
                        Class: <span className="font-medium">{selectedClass.courseCode}</span>
                      </div>
                    )}
                  </div>
                  <Button
                    onClick={() => handleCapturePhoto(capturedImage)}
                    disabled={!selectedClassId || isProcessing}
                    className="bg-green-600 hover:bg-green-700"
                    data-testid="button-capture-attendance"
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    {isProcessing ? "Processing..." : "Capture Attendance"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Controls and Results */}
        <div className="space-y-6">
          {/* Class Selection */}
          <Card>
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold">Class Selection</h3>
            </div>
            <CardContent className="p-6 space-y-4">
              <div>
                <Label htmlFor="class-select" className="text-sm font-medium mb-2 block">
                  Select Class
                </Label>
                <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                  <SelectTrigger data-testid="select-class">
                    <SelectValue placeholder="Choose a class..." />
                  </SelectTrigger>
                  <SelectContent>
                    {classes?.map((cls: any) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.courseCode} - {cls.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {selectedClass && (
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Enrolled Students:</span>
                    <span className="font-medium text-foreground" data-testid="enrolled-count">
                      {enrollments?.length || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Location:</span>
                    <span className="font-medium text-foreground">
                      {selectedClass.location}
                    </span>
                  </div>
                  {location.latitude && location.longitude && (
                    <div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
                      <MapPin className="w-3 h-3" />
                      <span className="text-xs">GPS: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</span>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recognition Results */}
          <Card>
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold">Recognition Results</h3>
            </div>
            <CardContent className="p-6">
              {recognitionResults.length === 0 ? (
                <div className="text-center py-8">
                  <Camera className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    No recognition data yet. Capture a photo to start.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recognitionResults.map((result, index) => (
                    <div
                      key={index}
                      className={`flex items-center justify-between p-3 rounded-lg border ${
                        result.status === 'present'
                          ? 'recognition-result-present'
                          : 'recognition-result-unknown'
                      }`}
                      data-testid={`recognition-result-${index}`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          result.status === 'present'
                            ? 'bg-green-100 dark:bg-green-900/30'
                            : 'bg-yellow-100 dark:bg-yellow-900/30'
                        }`}>
                          {result.status === 'present' ? (
                            <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                          ) : (
                            <HelpCircle className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium" data-testid={`student-name-${index}`}>
                            {result.student.name}
                          </p>
                          <p className="text-xs opacity-75">
                            Confidence: {result.confidence}%
                          </p>
                        </div>
                      </div>
                      <Badge 
                        variant={result.status === 'present' ? 'default' : 'secondary'}
                        data-testid={`status-badge-${index}`}
                      >
                        {result.status === 'present' ? 'Present' : 'Review'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}

              {/* Summary */}
              {recognitionResults.length > 0 && (
                <div className="mt-6 pt-4 border-t border-border">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-foreground" data-testid="detected-faces">
                        {recognitionResults.length}
                      </p>
                      <p className="text-xs text-muted-foreground">Detected</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400" data-testid="recognized-students">
                        {recognitionResults.filter(r => r.status === 'present').length}
                      </p>
                      <p className="text-xs text-muted-foreground">Recognized</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400" data-testid="unknown-faces">
                        {recognitionResults.filter(r => r.status === 'unknown').length}
                      </p>
                      <p className="text-xs text-muted-foreground">Unknown</p>
                    </div>
                  </div>
                </div>
              )}

              {recognitionResults.length > 0 && (
                <Button
                  onClick={handleSaveAttendance}
                  disabled={createAttendanceMutation.isPending}
                  className="w-full mt-4"
                  data-testid="button-save-attendance"
                >
                  {createAttendanceMutation.isPending ? (
                    "Saving..."
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Attendance Record
                    </>
                  )}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
