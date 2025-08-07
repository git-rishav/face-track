import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertStudentSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { WebcamCapture } from "@/components/ui/webcam-capture";
import { registerStudentFace } from "@/lib/face-recognition";
import { auth } from "../../../../firebase";
import { 
  Camera,
  Upload,
  User,
  CheckCircle,
  XCircle
} from "lucide-react";

interface RegisterStudentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function RegisterStudentModal({ open, onOpenChange }: RegisterStudentModalProps) {
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [photoData, setPhotoData] = useState<string>("");
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [faceData, setFaceData] = useState<string>("");
  const [showCamera, setShowCamera] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  
  const { toast } = useToast();
  const user = auth.currentUser;
  const facultyId = user?.uid || 'faculty-1';

  const form = useForm({
    resolver: zodResolver(insertStudentSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      studentId: "",
      email: "",
      photo: "",
      faceData: "",
      isActive: true,
    },
  });

  const { data: classes } = useQuery({
    queryKey: ['/api/classes', facultyId],
    queryFn: () => apiRequest('GET', `/api/classes?facultyId=${facultyId}`).then(res => res.json()),
  });

  const createStudentMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/students", data);
      return response.json();
    },
    onSuccess: async (newStudent) => {
      // Enroll student in selected classes
      for (const classId of selectedClasses) {
        try {
          await apiRequest("POST", "/api/enrollments", {
            classId,
            studentId: newStudent.id,
          });
        } catch (error) {
          console.error("Failed to enroll student in class:", error);
        }
      }
      
      // Invalidate all related queries with better specificity
      queryClient.invalidateQueries({ queryKey: ['/api/students', facultyId] });
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/classes', facultyId] });
      
      // Force refetch immediately to show new data
      queryClient.refetchQueries({ queryKey: ['/api/students', facultyId] });
      
      toast({
        title: "🎉 Student Registered Successfully!",
        description: `${newStudent.firstName} ${newStudent.lastName} has been enrolled in ${selectedClasses.length} class(es)`,
      });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to register student",
        description: error.message || "Please check your input and try again",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    form.reset();
    setSelectedClasses([]);
    setPhotoData("");
    setPhotoPreview("");
    setFaceData("");
    setShowCamera(false);
    setProcessingPhoto(false);
    onOpenChange(false);
  };

  const handleClassChange = (classId: string, checked: boolean) => {
    setSelectedClasses(prev =>
      checked 
        ? [...prev, classId]
        : prev.filter(id => id !== classId)
    );
  };

  const handlePhotoCapture = async (imageData: string) => {
    setProcessingPhoto(true);
    try {
      // Process face registration
      const result = await registerStudentFace(imageData);
      
      if (result.success && result.faceData) {
        setPhotoData(imageData);
        setPhotoPreview(imageData);
        setFaceData(result.faceData);
        setShowCamera(false);
        
        toast({
          title: "Photo captured",
          description: "Face has been successfully registered",
        });
      } else {
        toast({
          title: "Photo registration failed",
          description: result.error || "Please try again with better lighting",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Processing failed",
        description: "Failed to process the captured photo",
        variant: "destructive",
      });
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    // Check file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    setProcessingPhoto(true);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const imageData = e.target?.result as string;
      
      try {
        const result = await registerStudentFace(imageData);
        
        if (result.success && result.faceData) {
          setPhotoData(imageData);
          setPhotoPreview(imageData);
          setFaceData(result.faceData);
          
          toast({
            title: "Photo uploaded",
            description: "Face has been successfully registered",
          });
        } else {
          toast({
            title: "Photo registration failed",
            description: result.error || "Please try again with a clearer image",
            variant: "destructive",
          });
        }
      } catch (error) {
        toast({
          title: "Processing failed",
          description: "Failed to process the uploaded photo",
          variant: "destructive",
        });
      } finally {
        setProcessingPhoto(false);
      }
    };

    reader.readAsDataURL(file);
  };

  const onSubmit = async (data: any) => {
    if (!photoData) {
      toast({
        title: "Photo required",
        description: "Please capture or upload a student photo",
        variant: "destructive",
      });
      return;
    }

    const studentData = {
      ...data,
      photo: photoData,
      faceData,
    };
    
    await createStudentMutation.mutateAsync(studentData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Register New Student</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Add a new student with photo registration
          </p>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Photo Upload Section */}
          <div>
            <Label className="text-sm font-medium mb-2 block">
              Student Photo *
            </Label>
            <div className="flex items-center space-x-4">
              <div className="w-24 h-24 bg-muted rounded-lg flex items-center justify-center border-2 border-dashed border-border overflow-hidden">
                {photoPreview ? (
                  <img 
                    src={photoPreview} 
                    alt="Student" 
                    className="w-full h-full object-cover rounded-lg"
                    data-testid="photo-preview"
                  />
                ) : (
                  <User className="w-8 h-8 text-muted-foreground" />
                )}
              </div>
              
              <div className="flex-1 space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCamera(true)}
                  disabled={processingPhoto}
                  className="w-full"
                  data-testid="button-take-photo"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  {processingPhoto ? "Processing..." : "Take Photo"}
                </Button>
                
                <div className="relative">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={processingPhoto}
                    className="w-full"
                    data-testid="button-upload-photo"
                    onClick={() => document.getElementById('photo-upload')?.click()}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Photo
                  </Button>
                  <input
                    id="photo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    data-testid="input-photo-upload"
                  />
                </div>
              </div>
            </div>
            
            {faceData && (
              <div className="flex items-center space-x-2 mt-2 text-green-600 dark:text-green-400">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm">Face successfully registered</span>
              </div>
            )}
          </div>

          {/* Camera Modal */}
          {showCamera && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-background rounded-lg p-6 max-w-2xl w-full mx-4">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">Capture Student Photo</h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowCamera(false)}
                    data-testid="button-close-camera"
                  >
                    <XCircle className="w-5 h-5" />
                  </Button>
                </div>
                <WebcamCapture onCapture={handlePhotoCapture} />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName" className="text-sm font-medium">
                First Name *
              </Label>
              <Input
                id="firstName"
                {...form.register("firstName")}
                data-testid="input-first-name"
              />
              {form.formState.errors.firstName && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {form.formState.errors.firstName.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="lastName" className="text-sm font-medium">
                Last Name *
              </Label>
              <Input
                id="lastName"
                {...form.register("lastName")}
                data-testid="input-last-name"
              />
              {form.formState.errors.lastName && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {form.formState.errors.lastName.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="studentId" className="text-sm font-medium">
              Student ID *
            </Label>
            <Input
              id="studentId"
              placeholder="e.g., S2024001"
              {...form.register("studentId")}
              data-testid="input-student-id"
            />
            {form.formState.errors.studentId && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {form.formState.errors.studentId.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="email" className="text-sm font-medium">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              {...form.register("email")}
              data-testid="input-email"
            />
          </div>

          <div>
            <Label className="text-sm font-medium mb-3 block">
              Select Classes
            </Label>
            <ScrollArea className="h-32 border border-border rounded-lg p-2">
              <div className="space-y-2">
                {classes?.map((cls: any) => (
                  <label
                    key={cls.id}
                    className="flex items-center space-x-3 p-2 hover:bg-muted/50 rounded cursor-pointer"
                  >
                    <Checkbox
                      checked={selectedClasses.includes(cls.id)}
                      onCheckedChange={(checked) => handleClassChange(cls.id, !!checked)}
                      data-testid={`checkbox-class-${cls.id}`}
                    />
                    <div className="flex-1">
                      <span className="text-sm font-medium">
                        {cls.courseCode} - {cls.name}
                      </span>
                      <p className="text-xs text-muted-foreground">
                        {cls.days?.join(', ')} • {cls.startTime}-{cls.endTime}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </ScrollArea>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              data-testid="button-cancel-register-student"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createStudentMutation.isPending || processingPhoto}
              data-testid="button-submit-register-student"
            >
              {createStudentMutation.isPending ? "Registering..." : "Register Student"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
