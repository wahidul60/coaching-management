"use client";

import { useState, useEffect } from "react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export default function CoursesPage() {
  const [open, setOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [batch, setBatch] = useState("");
  const [fee, setFee] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [createdBy, setCreatedBy] = useState("");

  const [courses, setCourses] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [sortKey, setSortKey] = useState<string>("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const sortedCourses = [...courses].sort((a, b) => {
    let aVal = a[sortKey];
    let bVal = b[sortKey];

    if (sortKey === "fee") {
      aVal = Number(aVal);
      bVal = Number(bVal);
    } else if (sortKey === "createdAt") {
      aVal = aVal ? new Date(aVal).getTime() : 0;
      bVal = bVal ? new Date(bVal).getTime() : 0;
    } else if (sortKey === "isActive") {
      aVal = aVal ? 1 : 0;
      bVal = bVal ? 1 : 0;
    } else if (typeof aVal === "string") {
      aVal = aVal.toLowerCase();
      bVal = (bVal || "").toLowerCase();
    }

    if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
    if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setFetching(true);
        const token = localStorage.getItem("token") || "";
        const res = await fetch("http://localhost:5000/api/courses", {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setCourses(data.data.courses || data.data || []);
        }
      } catch (err) {
        // ignore
      } finally {
        setFetching(false);
      }
    };
    fetchCourses();
  }, [refreshTrigger]);

  const handleOpenCreate = () => {
    setEditingCourseId(null);
    setName("");
    setCategory("");
    setBatch("");
    setFee("");
    setDescription("");
    setIsActive(true);
    setCreatedBy("");
    setOpen(true);
  };

  const handleOpenEdit = (course: any) => {
    setEditingCourseId(course.id);
    setName(course.name);
    setCategory(course.category);
    setBatch(course.academicBatch);
    setFee(String(course.fee));
    setDescription(course.description || "");
    setIsActive(course.isActive);
    setCreatedBy(course.createdBy);
    setOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleteLoading(true);
      const token = localStorage.getItem("token") || "";
      const res = await fetch(`http://localhost:5000/api/courses/${deleteId}`, {
        method: "DELETE",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();
      if (res.ok && data.success !== false) {
        toast.success("Course deleted successfully!");
        setRefreshTrigger((prev) => prev + 1);
        setDeleteId(null);
      } else {
        throw new Error(data.error?.message || "Failed to delete course.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    } finally {
      setDeleteLoading(false);
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!name.trim()) {
      toast.error("Course name is required.");
      return;
    }
    if (!category.trim()) {
      toast.error("Category name is required.");
      return;
    }
    if (!batch.trim()) {
      toast.error("Academic batch is required.");
      return;
    }
    if (fee === "" || Number(fee) < 0) {
      toast.error("Valid non-negative fee is required.");
      return;
    }
    if (!createdBy.trim()) {
      toast.error("Created By is required.");
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem("token") || "";

      const url = editingCourseId
        ? `http://localhost:5000/api/courses/${editingCourseId}`
        : "http://localhost:5000/api/courses";
      const method = editingCourseId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: name.trim(),
          category: category.trim(),
          academicBatch: batch.trim(),
          fee: Number(fee),
          description: description.trim() ? description.trim() : null,
          isActive,
          createdBy: createdBy.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error?.message || (editingCourseId ? "Failed to update course." : "Failed to create course."));
      }

      if (editingCourseId) {
        toast.success("Course updated successfully!");
      } else {
        toast.success("Course created successfully!");
      }
      setName("");
      setCategory("");
      setBatch("");
      setFee("");
      setDescription("");
      setIsActive(true);
      setCreatedBy("");
      setEditingCourseId(null);
      setOpen(false);
      setRefreshTrigger((prev) => prev + 1);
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
          <h1 className="text-[18px] font-bold text-[#dfe2e8]">Course Management</h1>
          <p className="mt-1 text-[11px] text-[#858b96]">
            Create and manage academic courses, categories, and baseline fees.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2 bg-[#5b52e8] text-white hover:bg-[#4b42d8]">
              <Plus size={16} /> Create Course
            </Button>
          </DialogTrigger>
          <DialogContent className="border-[#2a3039] bg-[#151a21] text-[#dfe2e8] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-[#dfe2e8]">Create New Course</DialogTitle>
              <DialogDescription className="text-[#858b96]">
                Add a new course to the catalog. Ensure all required fields are filled correctly.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-[12px] text-[#c3c7cf]">
                  Course Name <span className="text-[#ef5a7a]">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="e.g. Advanced Physics & Mechanics"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={150}
                  required
                  className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="batch" className="text-[12px] text-[#c3c7cf]">
                  Academic Batch <span className="text-[#ef5a7a]">*</span>
                </Label>
                <select
                  id="batch"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  required
                  className="flex h-10 w-full rounded-md border border-[#323843] bg-[#10151d] px-3 py-2 text-[13px] text-[#d8dce4] focus:outline-none focus:ring-1 focus:ring-[#5b52e8]"
                >
                  <option value="">Select a batch</option>
                  <option value="HSC-25">HSC-25</option>
                  <option value="HSC-26">HSC-26</option>
                  <option value="HSC-27">HSC-27</option>
                  <option value="HSC-28">HSC-28</option>
                  <option value="HSC-29">HSC-29</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="category" className="text-[12px] text-[#c3c7cf]">
                  Category <span className="text-[#ef5a7a]">*</span>
                </Label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  className="flex h-10 w-full rounded-md border border-[#323843] bg-[#10151d] px-3 py-2 text-[13px] text-[#d8dce4] focus:outline-none focus:ring-1 focus:ring-[#5b52e8]"
                >
                  <option value="">Select a category</option>
                  <option value="Academic">Academic</option>
                  <option value="Admission">Admission</option>
                </select>
              </div>


              <div className="space-y-1.5">
                <Label htmlFor="fee" className="text-[12px] text-[#c3c7cf]">
                  Baseline Fee (৳) <span className="text-[#ef5a7a]">*</span>
                </Label>
                <Input
                  id="fee"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 1200/-"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  required
                  className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-[12px] text-[#c3c7cf]">
                  Description (Optional)
                </Label>
                <Textarea
                  id="description"
                  placeholder="Course details and syllabus summary..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="createdBy" className="text-[12px] text-[#c3c7cf]">
                  Created By (Name) <span className="text-[#ef5a7a]">*</span>
                </Label>
                <Input
                  id="createdBy"
                  placeholder="Enter course creator name"
                  value={createdBy}
                  onChange={(e) => setCreatedBy(e.target.value)}
                  required
                  className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-[#323843] bg-[#10151d] text-[#5b52e8] focus:ring-0"
                />
                <Label htmlFor="isActive" className="text-[12px] text-[#c3c7cf] cursor-pointer">
                  Active Course Status
                </Label>
              </div>

              <DialogFooter className="pt-4 mt-4 border-t border-[#2a3039]">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630] hover:text-white"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-[#5b52e8] text-white hover:bg-[#4b42d8]"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingCourseId ? "Update Course" : "Save Course"}
                </Button>
                
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-5 shadow-lg shadow-black/10 md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#dfe2e8]">
              Active Course Catalog
            </h2>
            <p className="mt-1 text-[11px] text-[#858b96]">
              Admin-managed courses with baseline pricing and category associations.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-[#50d598]">
            <CheckCircle2 size={16} /> Ready for Enrollments
          </div>
        </div>
        {fetching ? (
          <div className="flex items-center justify-center p-8 text-[#858b96] text-[13px]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#5b52e8]" /> Loading courses...
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-lg border border-[#252c36] bg-[#10151d] p-6 text-center text-[12px] text-[#858b96]">
            Click "Create Course" above to add new courses to the database catalog.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] text-[#d8dce4]">
              <thead className="border-b border-[#252c36] bg-[#10151d] text-[11px] text-[#858b96] uppercase select-none">
                <tr>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort("name")}>
                    Course Name {sortKey === "name" && (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort("category")}>
                    Category {sortKey === "category" && (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort("academicBatch")}>
                    Batch {sortKey === "academicBatch" && (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort("fee")}>
                    Fee (৳) {sortKey === "fee" && (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort("isActive")}>
                    Status {sortKey === "isActive" && (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252c36]">
                {sortedCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-[#1b222c]">
                    <td className="p-3 font-medium text-[#dfe2e8]">
                      <div>{course.name}</div>
                      {course.description && (
                        <div className="text-[11px] text-[#858b96] truncate max-w-[250px]">{course.description}</div>
                      )}
                    </td>
                    <td className="p-3">
                      <span className="inline-flex rounded-full bg-[#5b52e8]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#5b52e8]">
                        {course.category}
                      </span>
                    </td>
                    <td className="p-3 text-[#858b96]">{course.academicBatch}</td>
                    <td className="p-3 font-semibold text-[#50d598]">৳{Number(course.fee).toLocaleString()}</td>
                    <td className="p-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${course.isActive ? "bg-emerald-500/10 text-emerald-400" : "bg-zinc-500/10 text-zinc-400"}`}>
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
        {/* Delete Confirmation Dialog */}
        <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
          <DialogContent className="border-[#2a3039] bg-[#151a21] text-[#dfe2e8] sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle className="text-[#dfe2e8]">Delete Course</DialogTitle>
              <DialogDescription className="text-[#858b96]">
                Are you sure you want to delete this course? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="pt-4 mt-4 border-t border-[#2a3039]">
              <Button
                type="button"
                variant="outline"
                disabled={deleteLoading}
                onClick={() => setDeleteId(null)}
                className="border-[#323843] bg-transparent text-[#c3c7cf] hover:bg-[#202630] hover:text-white"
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
      </section>
    </div>
  );
}


