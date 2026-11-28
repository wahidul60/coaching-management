"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function CreateStudentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [fullName, setFullName] = useState("");
  const [roll, setRoll] = useState("");
  const [phoneSelf, setPhoneSelf] = useState("");
  const [phoneGuardian, setPhoneGuardian] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [schoolCollege, setSchoolCollege] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [createdBy, setCreatedBy] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!fullName.trim()) {
      toast.error("Full name is required.");
      return;
    }
    if (!roll.trim()) {
      toast.error("Roll is required.");
      return;
    }
    if (!phoneSelf.trim()) {
      toast.error("Phone (self) is required.");
      return;
    }
    if (!schoolCollege.trim()) {
      toast.error("School/College is required.");
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem("token") || "";

      const res = await fetch("http://localhost:5000/api/students/createStudent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          roll: roll.trim(),
          phoneSelf: phoneSelf.trim(),
          phoneGuardian: phoneGuardian.trim() ? phoneGuardian.trim() : null,
          bloodGroup: bloodGroup.trim() ? bloodGroup.trim() : null,
          schoolCollege: schoolCollege.trim(),
          photoUrl: photoUrl.trim() ? photoUrl.trim() : null,
          createdBy: createdBy.trim() ? createdBy.trim() : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to create student profile.");
      }

      toast.success("Student created successfully!");
      router.push("/dashboard/students");
    } catch (err: any) {
      toast.error(err.message || "An error occurred while creating the student.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="mx-auto max-w-[800px] space-y-6">
      <div>
        <h1 className="text-[18px] font-bold text-[#dfe2e8]">
          Add New Student
        </h1>
        <p className="mt-1 text-[11px] text-[#858b96]">
          Register a new student profile in the system database.
        </p>
      </div>

      <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-5 shadow-lg shadow-black/10 md:p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fullName" className="text-[12px] text-[#c3c7cf]">
              Full Name <span className="text-[#ef5a7a]">*</span>
            </Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={100}
              required
              className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="roll" className="text-[12px] text-[#c3c7cf]">
                Roll Number <span className="text-[#ef5a7a]">*</span>
              </Label>
              <Input
                id="roll"
                placeholder="e.g. 101"
                value={roll}
                onChange={(e) => setRoll(e.target.value)}
                maxLength={50}
                required
                className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="schoolCollege" className="text-[12px] text-[#c3c7cf]">
                School / College <span className="text-[#ef5a7a]">*</span>
              </Label>
              <Input
                id="schoolCollege"
                placeholder="e.g. Ideal College"
                value={schoolCollege}
                onChange={(e) => setSchoolCollege(e.target.value)}
                maxLength={150}
                required
                className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="phoneSelf" className="text-[12px] text-[#c3c7cf]">
                Phone (Self) <span className="text-[#ef5a7a]">*</span>
              </Label>
              <Input
                id="phoneSelf"
                placeholder="e.g. 01700000000"
                value={phoneSelf}
                onChange={(e) => setPhoneSelf(e.target.value)}
                maxLength={30}
                required
                className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phoneGuardian" className="text-[12px] text-[#c3c7cf]">
                Phone (Guardian)
              </Label>
              <Input
                id="phoneGuardian"
                placeholder="e.g. 01800000000"
                value={phoneGuardian}
                onChange={(e) => setPhoneGuardian(e.target.value)}
                maxLength={30}
                className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="bloodGroup" className="text-[12px] text-[#c3c7cf]">
                Blood Group
              </Label>
              <select
                id="bloodGroup"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="flex h-10 w-full rounded-md border border-[#323843] bg-[#10151d] px-3 py-2 text-[13px] text-[#d8dce4] focus:outline-none focus:ring-1 focus:ring-[#5b52e8]"
              >
                <option value="">Select Blood Group</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="createdBy" className="text-[12px] text-[#c3c7cf]">
                Created By (Name)
              </Label>
              <Input
                id="createdBy"
                placeholder="e.g. Admin / Helpdesk"
                value={createdBy}
                onChange={(e) => setCreatedBy(e.target.value)}
                maxLength={100}
                className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="photoUrl" className="text-[12px] text-[#c3c7cf]">
              Photo URL (Optional)
            </Label>
            <Input
              id="photoUrl"
              placeholder="https://example.com/photo.jpg"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              className="border-[#323843] bg-[#10151d] text-[13px] text-[#d8dce4] placeholder:text-[#777e8d]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#2a3039]">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/students")}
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
              <UserPlus className="mr-2 h-4 w-4" /> Save Student
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}



