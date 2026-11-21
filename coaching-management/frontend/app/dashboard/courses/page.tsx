"use client";

import { useState } from "react";
import { Plus, Loader2, CheckCircle2 } from "lucide-react";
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
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [fee, setFee] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [createdBy, setCreatedBy] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!name.trim()) {
      toast.error("Course name is required.");
      return;
    }
    if (!categoryId.trim()) {
      toast.error("Category ID UUID is required.");
      return;
    }
    if (fee === "" || Number(fee) < 0) {
      toast.error("Valid non-negative fee is required.");
      return;
    }
    if (!createdBy.trim()) {
      toast.error("Created By User UUID is required.");
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem("token") || "";

      const res = await fetch("http://localhost:5000/api/courses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: name.trim(),
          categoryId: categoryId.trim(),
          fee: Number(fee),
          description: description.trim() ? description.trim() : null,
          isActive,
          createdBy: createdBy.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to create course.");
      }

      toast.success("Course created successfully!");
      setName("");
      setCategoryId("");
      setFee("");
      setDescription("");
      setIsActive(true);
      setCreatedBy("");
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message || "An error occurred while creating the course.");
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
          <DialogContent className="border-[#2a3039] bg-[#151a21] text-[#dfe2e8] sm:max-w-[500px]">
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
                <Label htmlFor="categoryId" className="text-[12px] text-[#c3c7cf]">
                  Category UUID <span className="text-[#ef5a7a]">*</span>
                </Label>
                <Input
                  id="categoryId"
                  placeholder="Enter Course Category UUID"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fee" className="text-[12px] text-[#c3c7cf]">
                  Baseline Fee ($) <span className="text-[#ef5a7a]">*</span>
                </Label>
                <Input
                  id="fee"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 250.00"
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
                  Admin User UUID (Created By) <span className="text-[#ef5a7a]">*</span>
                </Label>
                <Input
                  id="createdBy"
                  placeholder="Enter Admin User UUID"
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

              <DialogFooter className="pt-4">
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
                  Save Course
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
        <div className="rounded-lg border border-[#252c36] bg-[#10151d] p-6 text-center text-[12px] text-[#858b96]">
          Click "Create Course" above to add new courses to the database catalog.
        </div>
      </section>
    </div>
  );
}

