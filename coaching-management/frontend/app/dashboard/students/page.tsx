"use client";

import { useState, useEffect } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function StudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState<string>("fullName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const sortedStudents = [...students].sort((a, b) => {
    let aVal = a[sortKey];
    let bVal = b[sortKey];

    if (sortKey === "createdAt") {
      aVal = aVal ? new Date(aVal).getTime() : 0;
      bVal = bVal ? new Date(bVal).getTime() : 0;
    } else if (typeof aVal === "string") {
      aVal = aVal.toLowerCase();
      bVal = (bVal || "").toLowerCase();
    }

    if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
    if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        setFetching(true);
        setError(null);
        const token = localStorage.getItem("token") || "";
        const res = await fetch("http://localhost:5000/api/students/getAllStudent", {
          method: "GET",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setStudents(data.data.students || data.data || []);
        } else {
          throw new Error(data.error?.message || "Failed to fetch students.");
        }
      } catch (err: any) {
        setError(err.message || "An error occurred while fetching students.");
      } finally {
        setFetching(false);
      }
    };
    fetchStudents();
  }, []);
  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-bold text-[#dfe2e8]">
            Student Management
          </h1>
          <p className="text-[13px] text-[#858b96]">
            View and manage all registered student profiles and records.
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-[#2a3039] bg-[#151a21] p-5 shadow-lg shadow-black/10 md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#dfe2e8]">
              All Registered Students
            </h2>
            <p className="mt-1 text-[11px] text-[#858b96]">
              Complete list of student profiles registered in the system.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-[#50d598]">
            <CheckCircle2 size={16} /> Active Database Records
          </div>
        </div>

        {fetching ? (
          <div className="flex items-center justify-center p-8 text-[#858b96] text-[13px]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#5b52e8]" />{" "}
            Loading students...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-6 text-center text-[12px] text-red-400">
            {error}
          </div>
        ) : students.length === 0 ? (
          <div className="rounded-lg border border-[#252c36] bg-[#10151d] p-6 text-center text-[12px] text-[#858b96]">
            No student profiles found in the database.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] text-[#d8dce4]">
              <thead className="border-b border-[#252c36] bg-[#10151d] text-[11px] text-[#858b96] uppercase select-none">
                <tr>
                 
                  <th
                    className="p-3 cursor-pointer hover:text-white"
                    onClick={() => handleSort("fullName")}
                  >
                    Full Name{" "}
                    {sortKey === "fullName" &&
                      (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                  <th
                    className="p-3 cursor-pointer hover:text-white"
                    onClick={() => handleSort("roll")}
                  >
                    Roll{" "}
                    {sortKey === "roll" &&
                      (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                  <th
                    className="p-3 cursor-pointer hover:text-white"
                    onClick={() => handleSort("schoolCollege")}
                  >
                    School/College{" "}
                    {sortKey === "schoolCollege" &&
                      (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                  <th
                    className="p-3 cursor-pointer hover:text-white"
                    onClick={() => handleSort("phoneSelf")}
                  >
                    Phone (Self){" "}
                    {sortKey === "phoneSelf" &&
                      (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                  <th
                    className="p-3 cursor-pointer hover:text-white"
                    onClick={() => handleSort("createdAt")}
                  >
                    Registered At{" "}
                    {sortKey === "createdAt" &&
                      (sortDirection === "asc" ? "↑" : "↓")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252c36]">
                {sortedStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-[#1b222c]">
                   
                    <td className="p-3 font-medium text-[#dfe2e8]">
                      {student.fullName}
                    </td>
                    <td className="p-3 text-[#858b96]">{student.roll}</td>
                    <td className="p-3 text-[#858b96]">
                      {student.schoolCollege}
                    </td>
                    <td className="p-3 text-[#858b96]">{student.phoneSelf}</td>
                    <td className="p-3 text-[#858b96]">
                      {student.createdAt
                        ? new Date(student.createdAt).toLocaleDateString()
                        : "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}









