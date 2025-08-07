import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertClassSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { auth } from "../../../../firebase";
import { z } from "zod";

const days = [
  { id: "Monday", label: "Mon" },
  { id: "Tuesday", label: "Tue" },
  { id: "Wednesday", label: "Wed" },
  { id: "Thursday", label: "Thu" },
  { id: "Friday", label: "Fri" },
  { id: "Saturday", label: "Sat" },
  { id: "Sunday", label: "Sun" },
];

interface CreateClassModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateClassModal({ open, onOpenChange }: CreateClassModalProps) {
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const { toast } = useToast();
  const user = auth.currentUser;
  const facultyId = user?.uid || 'faculty-1';

  const form = useForm({
    resolver: zodResolver(insertClassSchema),
    defaultValues: {
      facultyId: facultyId,
      name: "",
      courseCode: "",
      section: "",
      startTime: "",
      endTime: "",
      days: [],
      location: "",
      semester: "Fall 2024",
      isActive: true,
    },
  });

  const createClassMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/classes", data);
      return response.json();
    },
    onSuccess: (newClass) => {
      // Invalidate all related queries with better specificity
      queryClient.invalidateQueries({ queryKey: ['/api/classes', facultyId] });
      queryClient.invalidateQueries({ queryKey: ['/api/classes'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      
      // Force refetch immediately to show new data
      queryClient.refetchQueries({ queryKey: ['/api/classes', facultyId] });
      
      toast({
        title: "✅ Class Created Successfully!",
        description: `${newClass.courseCode} - ${newClass.name} has been added to your classes`,
      });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create class",
        description: error.message || "Please check your input and try again",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    form.reset();
    setSelectedDays([]);
    onOpenChange(false);
  };

  const handleDayChange = (dayId: string, checked: boolean) => {
    const newSelectedDays = checked
      ? [...selectedDays, dayId]
      : selectedDays.filter(d => d !== dayId);
    
    setSelectedDays(newSelectedDays);
    form.setValue('days', newSelectedDays as any);
  };

  const onSubmit = async (data: any) => {
    const classData = {
      ...data,
      days: selectedDays,
    };
    
    await createClassMutation.mutateAsync(classData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Class</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Add a new class to your schedule
          </p>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="name" className="text-sm font-medium">
              Class Name
            </Label>
            <Input
              id="name"
              placeholder="e.g., Introduction to Programming"
              {...form.register("name")}
              data-testid="input-class-name"
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="courseCode" className="text-sm font-medium">
              Course Code
            </Label>
            <Input
              id="courseCode"
              placeholder="e.g., CS101"
              {...form.register("courseCode")}
              data-testid="input-course-code"
            />
            {form.formState.errors.courseCode && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {form.formState.errors.courseCode.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="section" className="text-sm font-medium">
              Section
            </Label>
            <Input
              id="section"
              placeholder="e.g., Section A"
              {...form.register("section")}
              data-testid="input-section"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startTime" className="text-sm font-medium">
                Start Time
              </Label>
              <Input
                id="startTime"
                type="time"
                {...form.register("startTime")}
                data-testid="input-start-time"
              />
            </div>
            <div>
              <Label htmlFor="endTime" className="text-sm font-medium">
                End Time
              </Label>
              <Input
                id="endTime"
                type="time"
                {...form.register("endTime")}
                data-testid="input-end-time"
              />
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium mb-3 block">Days</Label>
            <div className="grid grid-cols-4 gap-2">
              {days.map((day) => (
                <label key={day.id} className="flex items-center space-x-2">
                  <Checkbox
                    checked={selectedDays.includes(day.id)}
                    onCheckedChange={(checked) => handleDayChange(day.id, !!checked)}
                    data-testid={`checkbox-${day.id.toLowerCase()}`}
                  />
                  <span className="text-sm">{day.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="location" className="text-sm font-medium">
              Location
            </Label>
            <Input
              id="location"
              placeholder="e.g., Room 201, Science Building"
              {...form.register("location")}
              data-testid="input-location"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              data-testid="button-cancel-create-class"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createClassMutation.isPending}
              data-testid="button-submit-create-class"
            >
              {createClassMutation.isPending ? "Creating..." : "Create Class"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
