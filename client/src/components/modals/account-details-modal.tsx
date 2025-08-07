import { useState, useEffect } from "react";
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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { auth } from "../../../../firebase";
import { User, Save, Mail, GraduationCap } from "lucide-react";
import { z } from "zod";

const accountDetailsSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Please enter a valid email address"),
  department: z.string().min(1, "Department is required"),
});

interface AccountDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AccountDetailsModal({ open, onOpenChange }: AccountDetailsModalProps) {
  const { toast } = useToast();
  const user = auth.currentUser;
  const userId = user?.uid || 'faculty-1';

  const form = useForm({
    resolver: zodResolver(accountDetailsSchema),
    defaultValues: {
      name: "",
      email: "",
      department: "",
    },
  });

  // Fetch current user details
  const { data: userDetails, isLoading } = useQuery({
    queryKey: ['/api/users', userId],
    queryFn: () => apiRequest('GET', `/api/users/${userId}`).then(res => res.json()),
    enabled: !!userId && open,
  });

  // Update form when user details are loaded
  useEffect(() => {
    if (userDetails) {
      form.reset({
        name: userDetails.name || "",
        email: userDetails.email || "",
        department: userDetails.department || "",
      });
    }
  }, [userDetails, form]);

  const updateUserMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PUT", `/api/users/${userId}`, data);
      return response.json();
    },
    onSuccess: (updatedUser) => {
      // Invalidate user queries to refresh data across the app
      queryClient.invalidateQueries({ queryKey: ['/api/users', userId] });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      
      toast({
        title: "✅ Account Updated!",
        description: "Your account details have been updated successfully",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update account",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: any) => {
    await updateUserMutation.mutateAsync(data);
  };

  const handleClose = () => {
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <User className="w-5 h-5 text-blue-600" />
            <span>Account Details</span>
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Update your personal information
          </p>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4 animate-pulse">
            <div className="space-y-2">
              <div className="w-16 h-4 bg-muted rounded"></div>
              <div className="w-full h-10 bg-muted rounded"></div>
            </div>
            <div className="space-y-2">
              <div className="w-16 h-4 bg-muted rounded"></div>
              <div className="w-full h-10 bg-muted rounded"></div>
            </div>
            <div className="space-y-2">
              <div className="w-20 h-4 bg-muted rounded"></div>
              <div className="w-full h-10 bg-muted rounded"></div>
            </div>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-sm font-medium flex items-center space-x-1">
                <User className="w-4 h-4" />
                <span>Full Name *</span>
              </Label>
              <Input
                id="name"
                {...form.register("name")}
                data-testid="input-account-name"
                placeholder="Enter your full name"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="email" className="text-sm font-medium flex items-center space-x-1">
                <Mail className="w-4 h-4" />
                <span>Email Address *</span>
              </Label>
              <Input
                id="email"
                type="email"
                {...form.register("email")}
                data-testid="input-account-email"
                placeholder="Enter your email address"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="department" className="text-sm font-medium flex items-center space-x-1">
                <GraduationCap className="w-4 h-4" />
                <span>Department/Subject Domain *</span>
              </Label>
              <Input
                id="department"
                {...form.register("department")}
                data-testid="input-account-department"
                placeholder="e.g., Computer Science, Mathematics"
              />
              {form.formState.errors.department && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {form.formState.errors.department.message}
                </p>
              )}
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                data-testid="button-cancel-account"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateUserMutation.isPending}
                data-testid="button-save-account"
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                {updateUserMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}