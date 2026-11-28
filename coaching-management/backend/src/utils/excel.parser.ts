import * as XLSX from 'xlsx';

export const parseExcelBuffer = (buffer: Buffer, filename: string) => {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Parse rows as strings to preserve roll and phone numbers
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
    defval: '', 
    raw: false,
    header: [
      'fullName', 
      'roll', 
      'phoneSelf', 
      'phoneGuardian', 
      'bloodGroup', 
      'schoolCollege', 
      'courseName', 
      'academicBatch'
    ],
    range: 1 // Skip header row
  });

  return jsonData;
};
