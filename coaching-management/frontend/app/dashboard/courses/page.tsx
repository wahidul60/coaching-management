"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Plus, Loader2, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const API_URL = "http://localhost:5000/api";

const inputClass =
  "border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]";
const selectClass =
  "flex h-10 w-full rounded-md border border-[#323843] bg-[#10151d] px-3 py-2 text-[13px] text-[#d8dce4] focus:outline-none focus:ring-1 focus:ring-[#5b52e8] [color-scheme:dark]";
const labelClass = "text-[12px] text-[#c3c7cf]";
const dialogClass = "border-[#2a3039] bg-[#151a21] text-[#dfe2e8]";
const cancelBtnClass =
  "border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630] hover:text-white";
const primaryBtnClass = "bg-[#5b52e8] text-white hover:bg-[#4b42d8]";

interface Course {
  id: string;
  name: string;
  category: string;
  academicBatchId: string;
  academicBatch?: { id: string; name: string };
  fee: number | string;
  description?: string | null;
  isActive: boolean;
  createdBy: string;
  createdAt?: string;
}

interface Batch {
  id?: string;
  name: string;
}

const EMPTY_FORM = {
  name: "",
  category: "",
  batch: "",
  fee: "",
  description: "",
  isActive: true,
  createdBy: "",
};

const COLUMNS: { key: keyof Course; label: string }[] = [
  { key: "name", label: "Course Name" },
  { key: "category", label: "Category" },
  { key: "academicBatchId", label: "Batch" },
  { key: "fee", label: "Fee (৳)" },
  { key: "isActive", label: "Status" },
];

// Shared fetch helper: adds auth header, parses JSON, throws on failure.
async function api(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem("token") || "";
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json();
  if (!res.ok || data.success === false) {
    const details = data.error?.details
      ?.map((d: { field: string; message: string }) => d.message)
      .join(" ");
    throw new Error(details || data.error?.message || "Request failed.");
  }
  return data;
}

function getSortValue(course: Course, key: keyof Course) {
  if (key === "academicBatchId") return String(course.academicBatch?.name ?? "").toLowerCase();
  const value = course[key];
  if (key === "fee") return Number(value);
  if (key === "createdAt") return value ? new Date(value as string).getTime() : 0;
  if (key === "isActive") return value ? 1 : 0;
  return String(value ?? "").toLowerCase();
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [academicBatches, setAcademicBatches] = useState<Batch[]>([]);
  const [fetching, setFetching] = useState(true);

  // Course form
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Batch modal
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [newBatchName, setNewBatchName] = useState("");
  const [creatingBatch, setCreatingBatch] = useState(false);

  // Delete dialog
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Sorting
  const [sortKey, setSortKey] = useState<keyof Course>("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const setField = <K extends keyof typeof EMPTY_FORM>(
    key: K,
    value: (typeof EMPTY_FORM)[K],
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const fetchCourses = useCallback(async () => {
    try {
      const data = await api("/courses");
      setCourses(data.data.courses || data.data || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load data.");
    } finally {
      setFetching(false);
    }
  }, []);

  const fetchBatches = useCallback(async () => {
    try {
      const data = await api("/batches");
      setAcademicBatches(data.data.batches || data.data || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load data.");
    }
  }, []);

  useEffect(() => {
    fetchCourses();
    fetchBatches();
  }, [fetchCourses, fetchBatches]);

  const sortedCourses = useMemo(() => {
    return [...courses].sort((a, b) => {
      const aVal = getSortValue(a, sortKey);
      const bVal = getSortValue(b, sortKey);
      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [courses, sortKey, sortDirection]);

  const handleSort = (key: keyof Course) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const handleOpenCreate = () => {
    setEditingCourseId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const handleOpenEdit = (course: Course) => {
    setEditingCourseId(course.id);
    setForm({
      name: course.name,
      category: course.category,
      batch: course.academicBatchId,
      fee: String(course.fee),
      description: course.description || "",
      isActive: course.isActive,
      createdBy: course.createdBy,
    });
    setOpen(true);
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const batchName = newBatchName.trim();
    if (!batchName) {
      toast.error("Batch name cannot be empty.");
      return;
    }
    try {
      setCreatingBatch(true);
      const data = await api("/batches", {
        method: "POST",
        body: JSON.stringify({ name: batchName }),
      });
      toast.success("Academic batch created successfully!");
      setField("batch", data.data.batch?.id || data.data?.id || "");
      setNewBatchName("");
      setBatchModalOpen(false);
      fetchBatches();
    } catch (err: any) {
      toast.error(err.message || "An error occurred while creating the batch.");
    } finally {
      setCreatingBatch(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleteLoading(true);
      await api(`/courses/${deleteId}`, { method: "DELETE" });
      toast.success("Course deleted successfully!");
      setDeleteId(null);
      fetchCourses();
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const { name, category, batch, fee, description, isActive, createdBy } = form;

    if (!name.trim()) return toast.error("Course name is required.");
    if (!category.trim()) return toast.error("Category name is required.");
    if (!batch.trim()) return toast.error("Academic batch is required.");
    if (fee === "" || Number(fee) < 0)
      return toast.error("Valid non-negative fee is required.");
    if (!createdBy.trim()) return toast.error("Created By is required.");

    try {
      setLoading(true);
      const payload: any = {
        name: name.trim(),
        category: category.trim(),
        fee: Number(fee),
        description: description.trim() || null,
        isActive,
      };
      if (!editingCourseId) {
        payload.academicBatchId = batch;
        payload.createdBy = createdBy.trim();
      } else {
        if (batch) payload.academicBatchId = batch;
      }

      await api(editingCourseId ? `/courses/${editingCourseId}` : "/courses", {
        method: editingCourseId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      toast.success(
        editingCourseId
          ? "Course updated successfully!"
          : "Course created successfully!",
      );
      setForm(EMPTY_FORM);
      setEditingCourseId(null);
      setOpen(false);
      fetchCourses();
    } catch (err: any) {
      toast.error(err.message || "An error occurred while saving the course.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-bold text-[#dfe2e8]">
            Course Management
          </h1>
          <p className="mt-1 text-[11px] text-[#858b96]">
            Create and manage academic courses, categories, and baseline fees.
          </p>
        </div>

        <Button
          onClick={handleOpenCreate}
          className={`flex items-center gap-2 ${primaryBtnClass}`}
        >
          <Plus size={16} /> Create Course
        </Button>
      </div>

      {/* Create / Edit Course Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className={`${dialogClass} sm:max-w-[500px] max-h-[90vh] overflow-y-auto`}
        >
          <DialogHeader>
            <DialogTitle className="text-[#dfe2e8]">
              {editingCourseId ? "Edit Course" : "Create New Course"}
            </DialogTitle>
            <DialogDescription className="text-[#858b96]">
              {editingCourseId
                ? "Update the course details below."
                : "Add a new course to the catalog. Ensure all required fields are filled correctly."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="name" className={labelClass}>
                Course Name <span className="text-[#ef5a7a]">*</span>
              </Label>
              <Input
                id="name"
                placeholder="e.g. Advanced Physics & Mechanics"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                maxLength={150}
                required
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="batch" className={labelClass}>
                  Academic Batch <span className="text-[#ef5a7a]">*</span>
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setBatchModalOpen(true)}
                  className="h-auto p-0 text-[11px] text-[#5b52e8] hover:text-[#4b42d8] hover:bg-transparent"
                >
                  + Create New Batch
                </Button>
              </div>
              <select
                id="batch"
                value={form.batch}
                onChange={(e) => setField("batch", e.target.value)}
                required
                disabled={!!editingCourseId}
                className={selectClass}
              >
                <option value="" className="bg-[#10151d] text-[#d8dce4]">Select a batch</option>
                {academicBatches.map((b) => (
                  <option key={b.id || b.name} value={b.id} className="bg-[#10151d] text-[#d8dce4]">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category" className={labelClass}>
                Category <span className="text-[#ef5a7a]">*</span>
              </Label>
              <select
                id="category"
                value={form.category}
                onChange={(e) => setField("category", e.target.value)}
                required
                className={selectClass}
              >
                <option value="" className="bg-[#10151d] text-[#d8dce4]">Select a category</option>
                <option value="Academic" className="bg-[#10151d] text-[#d8dce4]">Academic</option>
                <option value="Admission" className="bg-[#10151d] text-[#d8dce4]">Admission</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fee" className={labelClass}>
                Baseline Fee (৳) <span className="text-[#ef5a7a]">*</span>
              </Label>
              <Input
                id="fee"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g. 1200"
                value={form.fee}
                onChange={(e) => setField("fee", e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className={labelClass}>
                Description (Optional)
              </Label>
              <Textarea
                id="description"
                placeholder="Course details and syllabus summary..."
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="createdBy" className={labelClass}>
                Created By (Name) <span className="text-[#ef5a7a]">*</span>
              </Label>
              <Input
                id="createdBy"
                placeholder="Enter course creator name"
                value={form.createdBy}
                onChange={(e) => setField("createdBy", e.target.value)}
                required
                disabled={!!editingCourseId}
                className={inputClass}
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="isActive"
                checked={form.isActive}
                onChange={(e) => setField("isActive", e.target.checked)}
                className="h-4 w-4 rounded border-[#323843] bg-[#10151d] text-[#5b52e8] focus:ring-0"
              />
              <Label
                htmlFor="isActive"
                className={`${labelClass} cursor-pointer`}
              >
                Active Course Status
              </Label>
            </div>

            <DialogFooter className="pt-4 mt-4 border-t border-[#2a3039]">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className={cancelBtnClass}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className={primaryBtnClass}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingCourseId ? "Update Course" : "Save Course"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Batch Dialog */}
      <Dialog open={batchModalOpen} onOpenChange={setBatchModalOpen}>
        <DialogContent className={`${dialogClass} sm:max-w-[400px]`}>
          <DialogHeader>
            <DialogTitle className="text-[#dfe2e8]">
              Create New Academic Batch
            </DialogTitle>
            <DialogDescription className="text-[#858b96]">
              Add a new batch name to the system database.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateBatch} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="newBatchName" className={labelClass}>
                Batch Name <span className="text-[#ef5a7a]">*</span>
              </Label>
              <Input
                id="newBatchName"
                placeholder="e.g. HSC-30"
                value={newBatchName}
                onChange={(e) => setNewBatchName(e.target.value)}
                maxLength={150}
                required
                className={inputClass}
              />
            </div>
            <DialogFooter className="pt-4 mt-4 border-t border-[#2a3039]">
              <Button
                type="button"
                variant="outline"
                disabled={creatingBatch}
                onClick={() => setBatchModalOpen(false)}
                className={cancelBtnClass}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creatingBatch}
                className={primaryBtnClass}
              >
                {creatingBatch && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Create Batch
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Course Catalog */}
      <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-5 shadow-lg shadow-black/10 md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#dfe2e8]">
              Active Course Catalog
            </h2>
            <p className="mt-1 text-[11px] text-[#858b96]">
              Admin-managed courses with baseline pricing and category
              associations.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-[#50d598]">
            <CheckCircle2 size={16} /> Ready for Enrollments
          </div>
        </div>

        {fetching ? (
          <div className="flex items-center justify-center p-8 text-[#858b96] text-[13px]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#5b52e8]" />{" "}
            Loading courses...
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-lg border border-[#252c36] bg-[#10151d] p-6 text-center text-[12px] text-[#858b96]">
            Click "Create Course" above to add new courses to the database
            catalog.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] text-[#d8dce4]">
              <thead className="border-b border-[#252c36] bg-[#10151d] text-[11px] text-[#858b96] uppercase select-none">
                <tr>
                  {COLUMNS.map(({ key, label }) => (
                    <th
                      key={key}
                      className="p-3 cursor-pointer hover:text-white"
                      onClick={() => handleSort(key)}
                    >
                      {label}{" "}
                      {sortKey === key && (sortDirection === "asc" ? "↑" : "↓")}
                    </th>
                  ))}
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252c36]">
                {sortedCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-[#1b222c]">
                    <td className="p-3 font-medium text-[#dfe2e8]">
                      <div>{course.name}</div>
                      {course.description && (
                        <div className="text-[11px] text-[#858b96] truncate max-w-[250px]">
                          {course.description}
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <span className="inline-flex rounded-full bg-[#5b52e8]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#5b52e8]">
                        {course.category}
                      </span>
                    </td>
                    <td className="p-3 text-[#858b96]">
                      {course.academicBatch?.name}
                    </td>
                    <td className="p-3 font-semibold text-[#50d598]">
                      ৳{Number(course.fee).toLocaleString()}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          course.isActive
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-zinc-500/10 text-zinc-400"
                        }`}
                      >
                        {course.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(course)}
                          className="h-8 px-2 text-[#858b96] hover:text-white hover:bg-[#252c36]"
                        >
                          <Pencil size={14} className="mr-1" /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteId(course.id)}
                          className="h-8 px-2 text-red-400 hover:text-red-300 hover:bg-[#252c36]"
                        >
                          <Trash2 size={14} className="mr-1" /> Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteId}
        onOpenChange={(isOpen) => !isOpen && setDeleteId(null)}
      >
        <DialogContent className={`${dialogClass} sm:max-w-[400px]`}>
          <DialogHeader>
            <DialogTitle className="text-[#dfe2e8]">Delete Course</DialogTitle>
            <DialogDescription className="text-[#858b96]">
              Are you sure you want to delete this course? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-4 mt-4 border-t border-[#2a3039]">
            <Button
              type="button"
              variant="outline"
              disabled={deleteLoading}
              onClick={() => setDeleteId(null)}
              className={cancelBtnClass}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={deleteLoading}
              onClick={handleDelete}
              className="bg-red-600 text-white hover:bg-red-500"
            >
              {deleteLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}