import * as XLSX from "xlsx";
import prisma from "../../../config/prisma.js";
import { CreateStudentInputDto } from "../validators/student.validator.js";
import { parseExcelBuffer } from "../../../utils/excel.parser.js";

export const createStudent = async (input: CreateStudentInputDto) => {
  const existingStudent = await prisma.student.findFirst({
    where: {
      roll: input.roll,
    },
  });

  if (existingStudent) {
    const error: any = new Error(
      "A student with this roll number already exists.",
    );
    error.statusCode = 409;
    throw error;
  }

  const student = await prisma.student.create({
    data: {
      academicBatchId: input.academicBatchId,
      fullName: input.fullName,
      roll: input.roll,
      phoneSelf: input.phoneSelf,
      phoneGuardian: input.phoneGuardian || null,
      bloodGroup: input.bloodGroup || null,
      schoolCollege: input.schoolCollege,
      photoUrl: input.photoUrl || null,
      createdBy: input.createdBy,
    },
  });

  return student;
};

export const getAllStudents = async () => {
  return await prisma.student.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });
};

export const generateImportTemplate = (): Buffer => {
  const data = [
    {
      fullName: "John Doe",
      roll: "101",
      phoneSelf: "01700000000",
      phoneGuardian: "01800000000",
      bloodGroup: "A+",
      schoolCollege: "Ideal College",
      academicBatchId: "batch-uuid-here",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(data);

  // Set appropriate column widths
  worksheet["!cols"] = [
    { wch: 20 }, // fullName
    { wch: 12 }, // roll
    { wch: 15 }, // phoneSelf
    { wch: 15 }, // phoneGuardian
    { wch: 12 }, // bloodGroup
    { wch: 25 }, // schoolCollege
    { wch: 20 }, // academicBatchId
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Students Template");

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
  return buffer;
};

export const previewBulkImport = async (
  fileBuffer: Buffer,
  filename: string,
) => {
  const rows = parseExcelBuffer(fileBuffer, filename);
  const existingRolls = new Set(
    (await prisma.student.findMany({ select: { roll: true } })).map(
      (s) => s.roll,
    ),
  );
  const seenRollsInFile = new Set<string>();

  const processedRows = await Promise.all(
    rows.map(async (row: any) => {
      const errors: string[] = [];
      const requiredFields = [
        "fullName",
        "roll",
        "phoneSelf",
        "schoolCollege",
        "academicBatchId",
      ];

      requiredFields.forEach((field) => {
        if (!row[field] || String(row[field]).trim() === "")
          errors.push(`${field} is required`);
      });

      let status = "VALID";
      if (errors.length > 0) {
        status = "INVALID";
      } else if (existingRolls.has(row.roll) || seenRollsInFile.has(row.roll)) {
        status = "DUPLICATE";
      } else {
        seenRollsInFile.add(row.roll);
      }

      return { ...row, status, errors };
    }),
  );

  return {
    rows: processedRows,
    totalRows: processedRows.length,
    validRows: processedRows.filter((r) => r.status === "VALID").length,
    invalidRows: processedRows.filter((r) => r.status === "INVALID").length,
    duplicateRows: processedRows.filter((r) => r.status === "DUPLICATE").length,
  };
};

export const confirmBulkImport = async (
  fileBuffer: Buffer,
  filename: string,
  createdBy: string,
) => {
  const preview = await previewBulkImport(fileBuffer, filename);
  const validRows = preview.rows.filter((r) => r.status === "VALID");
  const results = {
    totalRows: preview.totalRows,
    importedRows: 0,
    duplicateRows: preview.duplicateRows,
    invalidRows: preview.invalidRows,
    failedRows: 0,
    failures: [] as { roll: string; reason: string }[],
  };

  for (const row of validRows) {
    try {
      await prisma.$transaction(async (tx) => {
        const student = await tx.student.create({
          data: {
            academicBatchId: row.academicBatchId,
            fullName: row.fullName,
            roll: row.roll,
            phoneSelf: row.phoneSelf,
            phoneGuardian: row.phoneGuardian || null,
            bloodGroup: row.bloodGroup || null,
            schoolCollege: row.schoolCollege,
            createdBy: createdBy,
          },
        });
      });
      results.importedRows++;
    } catch (error: any) {
      results.failedRows++;
      results.failures.push({ roll: row.roll, reason: error.message });
    }
  }

  return results;
};

export const studentService = {
  createStudent,
  getAllStudents,
  generateImportTemplate,
  previewBulkImport,
  confirmBulkImport,
};

export default studentService;

