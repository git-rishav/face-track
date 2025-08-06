export interface AttendanceExportData {
  date: string;
  className: string;
  courseCode: string;
  studentId: string;
  studentName: string;
  status: string;
  confidence?: number;
}

export function generateAttendanceCSV(data: AttendanceExportData[]): string {
  const headers = [
    'Date',
    'Class',
    'Course Code', 
    'Student ID',
    'Student Name',
    'Status',
    'Confidence'
  ];

  const csvRows = [
    headers.join(','),
    ...data.map(row => [
      row.date,
      `"${row.className}"`,
      row.courseCode,
      row.studentId,
      `"${row.studentName}"`,
      row.status,
      row.confidence?.toString() || ''
    ].join(','))
  ];

  return csvRows.join('\n');
}

export function downloadCSV(csvContent: string, filename: string = 'attendance-export.csv'): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export async function exportAttendanceData(params: {
  facultyId: string;
  classId?: string;
  fromDate?: string;
  toDate?: string;
}): Promise<void> {
  try {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) queryParams.append(key, value);
    });

    const response = await fetch(`/api/attendance/export/csv?${queryParams}`);
    
    if (!response.ok) {
      throw new Error('Failed to export attendance data');
    }

    const csvContent = await response.text();
    const timestamp = new Date().toISOString().split('T')[0];
    downloadCSV(csvContent, `attendance-export-${timestamp}.csv`);
  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
}
