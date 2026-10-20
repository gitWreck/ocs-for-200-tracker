/**
 * FOR 200 Tracker - Google Apps Script Backend
 * 
 * Instructions:
 * 1. Open your private Google Sheet:
 *    https://docs.google.com/spreadsheets/d/1tgYXbj5NY_GPK76CbHPp4RT6H0y-p1s1qthFI0A0KGI/edit
 * 2. In the top menu, go to Extensions > Apps Script.
 * 3. Replace any code in the editor with this script.
 * 4. Click "Deploy" > "New deployment".
 * 5. Choose type: "Web app".
 *    - Description: "FOR 200 Tracker API"
 *    - Execute as: "Me" (your Google account)
 *    - Who has access: "Anyone"
 * 6. Click "Deploy", authorize permissions when prompted, and copy the Web App URL.
 *    (e.g., https://script.google.com/macros/s/AKfycbx.../exec)
 */

const DEFAULT_SHEET_NAME = "FOR 200";

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    
    // Parse tracker number (e.g., "202512345-AN" or split into studentNumber and code)
    let studentNumber = (params.studentNumber || "").trim();
    let firstNameCode = (params.code || "").trim().toUpperCase();

    if (params.trackerNumber) {
      const parts = String(params.trackerNumber).trim().split("-");
      if (parts.length >= 2) {
        studentNumber = parts.slice(0, -1).join("-").trim();
        firstNameCode = parts[parts.length - 1].trim().toUpperCase();
      }
    }

    if (!studentNumber || firstNameCode.length < 2) {
      return jsonResponse({
        success: false,
        error: "Invalid parameters. Please provide trackerNumber (e.g. 202512345-AN) or studentNumber and code.",
        data: []
      });
    }

    const targetCode = firstNameCode.slice(0, 2);
    const targetStudentNumClean = cleanId(studentNumber);

    const sheetName = params.sheetName || DEFAULT_SHEET_NAME;
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      return jsonResponse({
        success: false,
        error: "Sheet not found: " + sheetName,
        data: []
      });
    }

    const values = sheet.getDataRange().getDisplayValues();
    if (!values || values.length <= 1) {
      return jsonResponse([]);
    }

    const headers = values[0].map(h => String(h || "").trim());

    // Resolve column indexes flexibly
    const colDate = findColIndex(headers, ["Date", "Timestamp"]);
    const colTerm = findColIndex(headers, ["Term and Semester", "Term & Semester", "Semester", "Term"]);
    const colStudentNo = findColIndex(headers, ["Student Number", "Student No", "StudentNo", "Student No."]);
    const colCategory = findColIndex(headers, ["Category", "Classification", "Type"]);
    const colRemarks = findColIndex(headers, ["Remarks", "Status", "Remark"]);
    const colFirstName = findColIndex(headers, ["First Name", "FirstName", "Given Name", "Name"]);

    const matches = [];

    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const rowStudentNo = colStudentNo !== -1 ? String(row[colStudentNo] || "").trim() : "";
      const rowFirstName = colFirstName !== -1 ? String(row[colFirstName] || "").trim().toUpperCase() : "";

      const rowStudentNoClean = cleanId(rowStudentNo);

      // Match student number (exact or stripped dashes) and first 2 letters of first name
      const isStudentMatch = (rowStudentNo === studentNumber) || (rowStudentNoClean === targetStudentNumClean);
      const isNameMatch = rowFirstName.slice(0, 2) === targetCode;

      if (isStudentMatch && isNameMatch) {
        matches.push({
          "Date": colDate !== -1 ? row[colDate] : "",
          "Term and Semester": colTerm !== -1 ? row[colTerm] : "",
          "Student Number": rowStudentNo,
          "Category": colCategory !== -1 ? row[colCategory] : "",
          "Remarks": colRemarks !== -1 ? row[colRemarks] : ""
        });
      }
    }

    // Return the matches directly as array (compatible with frontend expectations)
    return jsonResponse(matches);

  } catch (err) {
    return jsonResponse({
      success: false,
      error: err.toString(),
      data: []
    });
  }
}

function cleanId(id) {
  return String(id || "").replace(/[^a-zA-Z0-9]/g, "");
}

function findColIndex(headers, candidates) {
  for (let c = 0; c < candidates.length; c++) {
    const candidate = candidates[c].toLowerCase();
    for (let i = 0; i < headers.length; i++) {
      if (headers[i].toLowerCase() === candidate) {
        return i;
      }
    }
  }
  return -1;
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Test function to verify the script inside the Apps Script editor without deploying.
 */
function testSearch() {
  const mockEvent = {
    parameter: {
      trackerNumber: "202512345-AN"
    }
  };
  const result = doGet(mockEvent);
  Logger.log(result.getContent());
}
