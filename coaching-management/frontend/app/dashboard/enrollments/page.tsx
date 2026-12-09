"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Plus,
  Loader2,
  CheckCircle2,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { STATUSES } from "@/types/enrollment";
import type {
  Enrollment,
  Student,
  Course,
  Batch,
  EnrollmentForm,
  EnrollmentStatus,
} from "@/types/enrollment";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const today = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const emptyForm = (): EnrollmentForm => ({
  studentId: "",
  courseId: "",
  academicBatchId: "",
  agreedFee: "",
  status: "ACTIVE",
  enrolledAt: today(),
});

const errMsg = (e: unknown, fallback: string) =>
  e instanceof Error ? e.message : fallback;

async function api(path: string, options: RequestInit = {}) {
  const method = options.method || "GET";
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok || data?.success === false) {
    const details = data?.error?.details;
    const detailText = Array.isArray(details)
      ? details
          .map((d: any) => (typeof d === "string" ? d : d?.message || d?.field))
          .filter(Boolean)
          .join(" ")
      : typeof details === "string"
      ? details
      : "";

    const errorMessage =
      detailText ||
      data?.error?.message ||
      (typeof data === "string" && data) ||
      `Request failed (${res.status})`;

    console.error(`API Error: ${method} ${path} - Status: ${res.status} - Message: ${errorMessage}`);

    throw new Error(errorMessage);
  }

  return data ?? { success: true };
}

// ---------- Small reusable UI pieces ----------

const controlClass =
  "border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d] [color-scheme:dark]";
const selectClass = `flex h-10 w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#5b52e8] ${controlClass}`;
const labelClass = "text-[12px] text-[#c3c7cf]";
const outlineBtn =
  "border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630] hover:text-white";

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  required,
}: SelectFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className={labelClass}>
        {label} {required && <span className="text-[#ef5a7a]">*</span>}
      </Label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={selectClass}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-[#10151d]">
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const statusStyle: Record<EnrollmentStatus, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-400",
  COMPLETED: "bg-blue-500/10 text-blue-400",
  DROPPED: "bg-zinc-500/10 text-zinc-400",
};

const statusOptions = STATUSES.map((s) => ({ value: s, label: s }));

type EnrollmentSortKey =
  | "student"
  | "course"
  | "batch"
  | "agreedFee"
  | "enrolledAt"
  | "status";

const enrollmentColumns: { key: EnrollmentSortKey; label: string }[] = [
  { key: "student", label: "Student Name" },
  { key: "course", label: "Course" },
  { key: "batch", label: "Academic Batch" },
  { key: "agreedFee", label: "Agreed Fee" },
  { key: "enrolledAt", label: "Enrollment Date" },
  { key: "status", label: "Status" },
];

// ---------- Main component ----------

export default function EnrollmentsClient() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterBatch, setFilterBatch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [sortKey, setSortKey] = useState<EnrollmentSortKey | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<EnrollmentForm>(emptyForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [studentRoll, setStudentRoll] = useState("");
  const [verifiedStudent, setVerifiedStudent] = useState<Student | null>(null);
  const [verifying, setVerifying] = useState(false);

  const setField = <K extends keyof EnrollmentForm>(
    key: K,
    value: EnrollmentForm[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Load dropdown data once
  useEffect(() => {
    let mounted = true;

    const load = async <T,>(
      path: string,
      pick: (data: any) => T[],
      set: (items: T[]) => void,
      name: string
    ) => {
      try {
        const res = await api(path);
        if (mounted) set(pick(res.data) || []);
      } catch (e) {
        console.error(`Failed to load ${name} from GET ${path}:`, e);
        if (mounted) toast.error(`Failed to load ${name}: ${errMsg(e, "")}`);
      }
    };

    load("/students/getAllStudent", (d) => d?.students, setStudents, "students");
    load("/courses", (d) => d?.courses, setCourses, "courses");
    load("/batches", (d) => d?.batches, setBatches, "batches");

    return () => {
      mounted = false;
    };
  }, []);

  // Load enrollments
  const fetchEnrollments = useCallback(async () => {
    try {
      setFetching(true);
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (filterBatch) params.set("academicBatchId", filterBatch);
      if (filterStatus) params.set("status", filterStatus);

      const path = `/enrollments?${params}`;
      const res = await api(path);
      setEnrollments(res.data?.enrollments || res.data?.data || []);
    } catch (e) {
      console.error("Failed to fetch enrollments:", e);
      toast.error(errMsg(e, "Failed to load enrollments."));
    } finally {
      setFetching(false);
    }
  }, [debouncedSearch, filterBatch, filterStatus]);

  useEffect(() => {
    fetchEnrollments();
  }, [fetchEnrollments]);

  // ---------- Handlers ----------

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setStudentRoll("");
    setVerifiedStudent(null);
    setOpen(true);
  };

  const openEdit = (item: Enrollment) => {
    setEditingId(item.id);
    setForm({
      studentId: item.studentId,
      courseId: item.courseId,
      academicBatchId: item.academicBatchId,
      agreedFee: String(item.agreedFee),
      status: item.status,
      enrolledAt: item.enrolledAt
        ? String(item.enrolledAt).slice(0, 10)
        : today(),
    });
    const student = students.find((s) => s.id === item.studentId) || (item.student ? {
      id: item.studentId,
      fullName: item.student.fullName,
      roll: item.student.roll,
      academicBatchId: item.academicBatchId,
    } : null);
    setStudentRoll(student?.roll || "");
    setVerifiedStudent(student);
    setOpen(true);
  };

  const handleCourseChange = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    setForm((prev) => ({
      ...prev,
      courseId,
      agreedFee: course ? String(course.fee) : "",
      academicBatchId: course?.academicBatchId || prev.academicBatchId,
    }));
  };

  const handleBatchChange = (batchId: string) => {
    setForm((prev) => ({
      ...prev,
      academicBatchId: batchId,
      studentId: "",
    }));
    setStudentRoll("");
    setVerifiedStudent(null);
  };

  useEffect(() => {
    if (verifiedStudent && verifiedStudent.roll !== studentRoll) {
      setVerifiedStudent(null);
      setField("studentId", "");
    }
  }, [studentRoll, verifiedStudent]);
  const handleVerifyStudent = async () => {
    const roll = studentRoll.trim();
    if (!roll || verifying) return;

    try {
      setVerifying(true);
      const res = await api("/students/getAllStudent");
      const studentsList: Student[] = res.data?.students || [];
      const found = studentsList.find(
        (s) => String(s.roll).trim().toLowerCase() === roll.toLowerCase()
      );

      if (!found) {
        setVerifiedStudent(null);
        setField("studentId", "");
        toast.error("Student with this roll number does not exist.");
        return;
      }

      if (form.academicBatchId && found.academicBatchId !== form.academicBatchId) {
        setVerifiedStudent(null);
        setField("studentId", "");
        toast.error("Student does not belong to the selected academic batch.");
        return;
      }

      setVerifiedStudent(found);
      setField("studentId", found.id);
      toast.success(`Student verified: ${found.fullName}`);
    } catch (e) {
      toast.error(errMsg(e, "Failed to verify student roll."));
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const { studentId, courseId, academicBatchId, agreedFee, status, enrolledAt } =
      form;

    if (!verifiedStudent || !studentId || verifiedStudent.id !== studentId) {
      return toast.error("Please verify student roll first.");
    }

    if (!courseId || !academicBatchId) {
      return toast.error("Please complete all required fields.");
    }

    const fee = Number(agreedFee);
    if (agreedFee.trim() === "" || !Number.isFinite(fee) || fee < 0) {
      return toast.error("Please enter a valid agreed fee.");
    }

    try {
      setSaving(true);
      await api(editingId ? `/enrollments/${editingId}` : "/enrollments", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify({
          studentId,
          roll: verifiedStudent.roll,
          courseId,
          academicBatchId,
          agreedFee: fee,
          status,
          enrolledAt: enrolledAt
            ? new Date(`${enrolledAt}T00:00:00.000Z`).toISOString()
            : undefined,
        }),
      });

      toast.success(
        editingId
          ? "Enrollment updated successfully!"
          : "Student enrolled successfully!"
      );
      setOpen(false);
      setEditingId(null);
      setForm(emptyForm());
      setStudentRoll("");
      setVerifiedStudent(null);
      await fetchEnrollments();
    } catch (e) {
      toast.error(errMsg(e, "Failed to save enrollment."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId || deleting) return;

    try {
      setDeleting(true);
      await api(`/enrollments/${deleteId}`, { method: "DELETE" });
      toast.success("Enrollment deleted successfully!");
      setDeleteId(null);
      await fetchEnrollments();
    } catch (e) {
      toast.error(errMsg(e, "Failed to delete enrollment."));
    } finally {
      setDeleting(false);
    }
  };

  const handleSort = (key: EnrollmentSortKey) => {
    if (sortKey === key) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
      return;
    }

    setSortKey(key);
    setSortDirection("asc");
  };

  // ---------- Derived data ----------

  const courseOptions = courses.map((c) => ({
    value: c.id,
    label: `${c.name} (৳${Number(c.fee).toLocaleString()})`,
  }));

  const batchOptions = batches.map((b) => ({ value: b.id, label: b.name }));

  const hasFilters = !!(search || filterBatch || filterStatus);
  const sortedEnrollments = useMemo(() => {
    if (!sortKey) return enrollments;

    const collator = new Intl.Collator(undefined, {
      numeric: true,
      sensitivity: "base",
    });

    return [...enrollments].sort((a, b) => {
      let comparison = 0;

      switch (sortKey) {
        case "student": {
          const aRoll =
            a.student?.roll ||
            students.find((student) => student.id === a.studentId)?.roll ||
            "";
          const bRoll =
            b.student?.roll ||
            students.find((student) => student.id === b.studentId)?.roll ||
            "";
          comparison = collator.compare(aRoll, bRoll);
          break;
        }
        case "course": {
          const aName =
            a.course?.name ||
            courses.find((course) => course.id === a.courseId)?.name ||
            "";
          const bName =
            b.course?.name ||
            courses.find((course) => course.id === b.courseId)?.name ||
            "";
          comparison = collator.compare(aName, bName);
          break;
        }
        case "batch": {
          const aName =
            a.academicBatch?.name ||
            batches.find((batch) => batch.id === a.academicBatchId)?.name ||
            "";
          const bName =
            b.academicBatch?.name ||
            batches.find((batch) => batch.id === b.academicBatchId)?.name ||
            "";
          comparison = collator.compare(aName, bName);
          break;
        }
        case "agreedFee":
          comparison = Number(a.agreedFee) - Number(b.agreedFee);
          break;
        case "enrolledAt":
          comparison =
            new Date(a.enrolledAt).getTime() - new Date(b.enrolledAt).getTime();
          break;
        case "status":
          comparison = collator.compare(a.status, b.status);
          break;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [enrollments, sortKey, sortDirection, students, courses, batches]);

  // ---------- Render ----------

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-bold text-[#dfe2e8]">Enrollments</h1>
          <p className="mt-1 text-[11px] text-[#858b96]">
            Manage student course enrollments
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="flex items-center gap-2 bg-[#5b52e8] text-white hover:bg-[#4b42d8]"
        >
          <Plus size={16} /> New Enrollment
        </Button>
      </div>

      {/* Search and filters */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#2a3039] bg-[#151a21] p-4 shadow-lg shadow-black/10 sm:grid-cols-3">
        <div>
          <Label htmlFor="search" className={`${labelClass} mb-1.5 block`}>
            Search Enrollments
          </Label>
          <Input
            id="search"
            placeholder="Search student name, roll, course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={controlClass}
          />
        </div>

        <SelectField
          id="filterBatch"
          label="Academic Batch"
          value={filterBatch}
          onChange={setFilterBatch}
          options={batchOptions}
          placeholder="All Batches"
        />

        <SelectField
          id="filterStatus"
          label="Status"
          value={filterStatus}
          onChange={setFilterStatus}
          options={statusOptions}
          placeholder="All Statuses"
        />
      </div>

      {/* Table */}
      <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-5 shadow-lg shadow-black/10 md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#dfe2e8]">
              Enrollment Records
            </h2>
            <p className="mt-1 text-[11px] text-[#858b96]">
              All student course enrollments and agreed financial agreements.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-[#50d598]">
            <CheckCircle2 size={16} /> Live Data
          </div>
        </div>

        {fetching ? (
          <div className="flex items-center justify-center p-8 text-[13px] text-[#858b96]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#5b52e8]" />
            Loading enrollments...
          </div>
        ) : enrollments.length === 0 ? (
          <div className="rounded-lg border border-[#252c36] bg-[#10151d] p-6 text-center text-[12px] text-[#858b96]">
            {hasFilters
              ? "No enrollments match your search or filter criteria."
              : 'No enrollments found. Click "New Enrollment" above to add one.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] text-[#d8dce4]">
              <thead className="select-none border-b border-[#252c36] bg-[#10151d] text-[11px] uppercase text-[#858b96]">
                <tr>
                  {enrollmentColumns.map(({ key, label }) => (
                    <th
                      key={key}
                      className="p-3"
                      aria-sort={
                        sortKey === key
                          ? sortDirection === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(key)}
                        className="inline-flex items-center gap-1 hover:text-white"
                        aria-label={`Sort by ${
                          key === "student" ? "student roll" : label
                        }${
                          sortKey === key
                            ? sortDirection === "asc"
                              ? " descending"
                              : " ascending"
                            : ""
                        }`}
                      >
                        {label}
                        {sortKey === key ? (
                          sortDirection === "asc" ? (
                            <ArrowUp size={12} />
                          ) : (
                            <ArrowDown size={12} />
                          )
                        ) : (
                          <ArrowUpDown size={12} />
                        )}
                      </button>
                    </th>
                  ))}
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252c36]">
                {sortedEnrollments.map((item) => {
                  const student =
                    item.student || students.find((s) => s.id === item.studentId);
                  const course =
                    item.course || courses.find((c) => c.id === item.courseId);
                  const batch =
                    item.academicBatch ||
                    batches.find((b) => b.id === item.academicBatchId);

                  return (
                    <tr key={item.id} className="hover:bg-[#1b222c]">
                      <td className="p-3 font-medium text-[#dfe2e8]">
                        <div>{student?.fullName || "N/A"}</div>
                        <div className="text-[11px] text-[#858b96]">
                          Roll: {student?.roll || "N/A"}
                        </div>
                      </td>
                      <td className="p-3 font-medium text-[#dfe2e8]">
                        {course?.name || "N/A"}
                      </td>
                      <td className="p-3 text-[#858b96]">
                        {batch?.name || "N/A"}
                      </td>
                      <td className="p-3 font-semibold text-[#50d598]">
                        ৳{Number(item.agreedFee).toLocaleString()}
                      </td>
                      <td className="p-3 text-[#858b96]">
                        {item.enrolledAt
                          ? new Date(item.enrolledAt).toLocaleDateString()
                          : "N/A"}
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${statusStyle[item.status]}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(item)}
                            className="h-8 px-2 text-[#858b96] hover:bg-[#252c36] hover:text-white"
                          >
                            <Pencil size={14} className="mr-1" /> Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteId(item.id)}
                            className="h-8 px-2 text-red-400 hover:bg-[#252c36] hover:text-red-300"
                          >
                            <Trash2 size={14} className="mr-1" /> Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create / Edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-[#2a3039] bg-[#151a21] text-[#dfe2e8] sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-[#dfe2e8]">
              {editingId ? "Edit Enrollment" : "Create New Enrollment"}
            </DialogTitle>
            <DialogDescription className="text-[#858b96]">
              {editingId
                ? "Update student enrollment details below."
                : "Enroll a student into a course and academic batch."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <SelectField
              id="courseId"
              label="Course"
              value={form.courseId}
              onChange={handleCourseChange}
              options={courseOptions}
              placeholder="Select a course"
              required
            />

            <SelectField
              id="academicBatchId"
              label="Academic Batch"
              value={form.academicBatchId}
              onChange={handleBatchChange}
              options={batchOptions}
              placeholder="Select a batch"
              required
            />

            <div className="space-y-1.5">
              <Label htmlFor="studentRoll" className={labelClass}>
                Student Roll <span className="text-[#ef5a7a]">*</span>
              </Label>
              <div className="flex gap-2">
                <Input
                  id="studentRoll"
                  placeholder="Enter student roll"
                  value={studentRoll}
                  onChange={(e) => setStudentRoll(e.target.value)}
                  className={controlClass}
                />
                <Button
                  type="button"
                  disabled={verifying || !studentRoll.trim()}
                  onClick={handleVerifyStudent}
                  className="border-[#323843] bg-[#202630] text-[#c3c7cf] hover:bg-[#2a3039] hover:text-white"
                >
                  {verifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Verify
                </Button>
              </div>
              {verifiedStudent && (
                <div className="flex items-center gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-400">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span>
                    Verified: <strong className="font-semibold">{verifiedStudent.fullName}</strong> (Roll: {verifiedStudent.roll})
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="agreedFee" className={labelClass}>
                Agreed Fee (৳) <span className="text-[#ef5a7a]">*</span>
              </Label>
              <Input
                id="agreedFee"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g. 1000"
                value={form.agreedFee}
                onChange={(e) => setField("agreedFee", e.target.value)}
                required
                className={controlClass}
              />
            </div>

            <SelectField
              id="status"
              label="Status"
              value={form.status}
              onChange={(v) => setField("status", v as EnrollmentStatus)}
              options={statusOptions}
              required
            />

            <div className="space-y-1.5">
              <Label htmlFor="enrolledAt" className={labelClass}>
                Enrollment Date <span className="text-[#ef5a7a]">*</span>
              </Label>
              <Input
                id="enrolledAt"
                type="date"
                value={form.enrolledAt}
                onChange={(e) => setField("enrolledAt", e.target.value)}
                required
                className={controlClass}
              />
            </div>

            <DialogFooter className="mt-4 border-t border-[#2a3039] pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className={outlineBtn}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#5b52e8] text-white hover:bg-[#4b42d8]"
              >
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingId ? "Update Enrollment" : "Save Enrollment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteId}
        onOpenChange={(isOpen) => !isOpen && setDeleteId(null)}
      >
        <DialogContent className="border-[#2a3039] bg-[#151a21] text-[#dfe2e8] sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-[#dfe2e8]">Delete Enrollment</DialogTitle>
            <DialogDescription className="text-[#858b96]">
              Are you sure you want to delete this enrollment? This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 border-t border-[#2a3039] pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteId(null)}
              className={outlineBtn}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="bg-red-600 text-white hover:bg-red-500"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Enrollment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}