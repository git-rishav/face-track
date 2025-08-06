// Mock face recognition utilities for MVP
// In production, this would integrate with actual ML models

export interface FaceRecognitionResult {
  studentId?: string;
  confidence: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface RecognitionMatch {
  student: {
    id: string;
    name: string;
    studentId: string;
  };
  confidence: number;
  status: 'present' | 'unknown';
}

// Mock face detection function
export function detectFaces(imageData: string): Promise<FaceRecognitionResult[]> {
  return new Promise((resolve) => {
    // Simulate processing time
    setTimeout(() => {
      // Mock detection results
      const mockResults: FaceRecognitionResult[] = [
        {
          studentId: 'student-1',
          confidence: 96,
          boundingBox: { x: 100, y: 50, width: 150, height: 150 }
        },
        {
          studentId: 'student-2',
          confidence: 92,
          boundingBox: { x: 300, y: 80, width: 140, height: 140 }
        },
        {
          confidence: 45, // Unknown face
          boundingBox: { x: 500, y: 120, width: 130, height: 130 }
        }
      ];
      
      resolve(mockResults);
    }, 1500);
  });
}

// Mock face matching function
export function matchFacesToStudents(
  results: FaceRecognitionResult[],
  enrolledStudents: any[]
): RecognitionMatch[] {
  return results.map(result => {
    if (result.studentId && result.confidence > 80) {
      const student = enrolledStudents.find(s => s.id === result.studentId);
      if (student) {
        return {
          student: {
            id: student.id,
            name: `${student.firstName} ${student.lastName}`,
            studentId: student.studentId,
          },
          confidence: result.confidence,
          status: 'present' as const,
        };
      }
    }
    
    return {
      student: {
        id: 'unknown',
        name: 'Unknown Face',
        studentId: 'N/A',
      },
      confidence: result.confidence,
      status: 'unknown' as const,
    };
  });
}

// Generate mock face data for new student registration
export function generateFaceData(imageData: string): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
      // In a real implementation, this would extract facial features
      // For now, just return a mock face encoding
      const mockFaceData = btoa(`face_encoding_${Date.now()}_${Math.random()}`);
      resolve(mockFaceData);
    }, 500);
  });
}

// Simulate face registration process
export async function registerStudentFace(imageData: string): Promise<{
  success: boolean;
  faceData?: string;
  error?: string;
}> {
  try {
    // Detect faces in the image
    const faces = await detectFaces(imageData);
    
    if (faces.length === 0) {
      return { success: false, error: "No face detected in the image" };
    }
    
    if (faces.length > 1) {
      return { success: false, error: "Multiple faces detected. Please ensure only one face is visible" };
    }
    
    const face = faces[0];
    if (face.confidence < 70) {
      return { success: false, error: "Face quality too low. Please try again with better lighting" };
    }
    
    // Generate face data
    const faceData = await generateFaceData(imageData);
    
    return { success: true, faceData };
  } catch (error) {
    return { success: false, error: "Face registration failed" };
  }
}
