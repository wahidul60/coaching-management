
export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  academicBatchId: string;
  agreedFee: number | string;
  status: EnrollmentStatus;
  enrolledAt: string;
  student?: {
    fullName: string;
    roll: string;
  };
  course?: {
    name: string;
  };
  academicBatch?: {
    name: string;
  };
}

export interface Student {
  id: string;
  fullName: string;
  roll: string;
  academicBatchId: string;
}

export interface Course {
  id: string;
  name: string;
  fee: number | string;
  academicBatchId?: string;
}

export interface Batch {
  id: string;
  name: string;
}

export interface EnrollmentForm {
  studentId: string;
  courseId: string;
  academicBatchId: string;
  agreedFee: string;
  status: EnrollmentStatus;
  enrolledAt: string;
}


export const STATUSES = ["ACTIVE", "COMPLETED", "DROPPED"] as const;
export type EnrollmentStatus = (typeof STATUSES)[number];