import * as XLSX from 'xlsx';

type ExportRow = Record<string, unknown>;

export const COLUMN_DEFINITIONS = [
  { key: 'slNo', label: 'SL. NO' },
  { key: 'incubateeName', label: 'Incubatee Name (Startup)' },
  { key: 'contactName', label: 'Contact Person Name' },
  { key: 'contactEmail', label: 'Active Email ID' },
  { key: 'contactMobile', label: 'Active Mobile Number' },
  { key: 'mouStatus', label: 'MoU status' },
  { key: 'mouStartDate', label: 'MoU Starting Date' },
  { key: 'mouEndDate', label: 'MoU Ending Date' },
  { key: 'dateOfJoining', label: 'Date of Joining Incubator' },
  { key: 'dateOfRegistration', label: 'Date of Registration' },
  { key: 'address', label: 'Address for Communication' },
  { key: 'websiteUrl', label: 'Incubatee Website URL' },
  { key: 'fundsReceived', label: 'Funds Received' },
  { key: 'sanctionOrder', label: 'Sanction Order' },
  { key: 'stage', label: 'Stage' },
  { key: 'isOperational', label: 'Active/Inactive' },
  { key: 'sector', label: 'Sector of Startups' },
  { key: 'sdgGoals', label: 'SDG goals' },
  { key: 'cinNumber', label: 'Corporate Identification Number (CIN)' },
  { key: 'gstNumber', label: 'GST NO' },
  { key: 'gstProof', label: 'GST Proof' },
  { key: 'externalInvestmentLakh', label: 'External Investment (INR Lakhs)' },
  { key: 'sectorDetail', label: 'Sector Detail' },
  { key: 'isOperationalAsOnDate', label: 'Is the Incubatee operational as on date' },
  { key: 'yearsSurvived', label: 'Years survived by Incubatee from joining' },
  { key: 'whatsappGroup', label: 'Whatsapp group' },
  { key: 'hasGraduated', label: 'Has the Incubatee Graduated from Incubator' },
  { key: 'dateOfGraduation', label: 'Date of Graduation' },
  { key: 'incubatorInvested', label: 'Has the Incubator Invested in Incubatee?' },
  { key: 'hasInvestmentAgreement', label: 'Has incubator signed investment agreement?' },
  { key: 'investmentAmountLakh', label: 'Quantum of Investment made by Incubator' },
  { key: 'investmentProof', label: 'Quantum of investment proof' },
  { key: 'investmentSource', label: 'Source of Investment made by Incubator' },
  { key: 'hasFollowonInvestment', label: 'Has Incubatee raised follow on investment?' },
  { key: 'flagCollegeFunding', label: 'COLLEGE Funding' },
  { key: 'flagGrant', label: 'GRANT' },
  { key: 'flagAward', label: 'AWARD' },
  { key: 'flagWomen', label: 'WOMEN' },
  { key: 'flagOutsideInvestment', label: 'Investement OUTSIDE' },
  { key: 'crossed1CrRevenue', label: 'Crossed revenue of INR 1 Cr (last 1 year)' },
  { key: 'revenue1CrFy', label: 'Financial Year crossed INR 1 Cr' },
  { key: 'patentsCount', label: 'No. of Patents' },
  { key: 'patentsProof', label: 'Patents proof' },
  { key: 'copyrightsCount', label: 'No. of Copyrights' },
  { key: 'copyrightsProof', label: 'Copyrights proof' },
  { key: 'trademarksCount', label: 'No. of Trademarks' },
  { key: 'trademarksProof', label: 'Trademark proof' },
  { key: 'iprInstitute', label: 'IPR Institute' },
  { key: 'founderType', label: 'Faculty /Student/Founder' },
  { key: 'founderCommunity', label: 'FOUNDER Community' },
];

const formatCellValue = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value instanceof Date) return value.toISOString().split('T')[0];
  return String(value);
};

export const exportToExcel = (
  selectedRows: ExportRow[],
  selectedColumns: string[],
  filename: string = 'export.xlsx'
) => {
  const columnsToExport = selectedColumns.length > 0 
    ? selectedColumns 
    : COLUMN_DEFINITIONS.map(col => col.key);

  const headers = columnsToExport.map(key => {
    const col = COLUMN_DEFINITIONS.find(c => c.key === key);
    return col?.label || key;
  });

  const data = selectedRows.map(row =>
    columnsToExport.map(key => formatCellValue(row[key]))
  );

  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');

  // Set column widths
  const columnWidths = columnsToExport.map(key => {
    const col = COLUMN_DEFINITIONS.find(c => c.key === key);
    const label = col?.label || key;
    return Math.max(label.length + 2, 15);
  });
  worksheet['!cols'] = columnWidths.map(width => ({ wch: width }));

  XLSX.writeFile(workbook, filename);
};

export const exportToPdf = async (
  selectedRows: ExportRow[],
  selectedColumns: string[],
  filename: string = 'export.pdf'
) => {
  const columnsToExport = selectedColumns.length > 0 
    ? selectedColumns 
    : COLUMN_DEFINITIONS.map(col => col.key);

  const headers = columnsToExport.map(key => {
    const col = COLUMN_DEFINITIONS.find(c => c.key === key);
    return col?.label || key;
  });

  // Create CSV content and convert to PDF using browser print or a simple HTML table
  let htmlContent = '<table style="width:100%; border-collapse: collapse; font-size: 10px;">';
  htmlContent += '<thead><tr style="background-color: #f0f0f0;">';
  
  headers.forEach(header => {
    htmlContent += `<th style="border: 1px solid #999; padding: 5px; text-align: left;">${escapeHtml(header)}</th>`;
  });
  htmlContent += '</tr></thead><tbody>';

  selectedRows.forEach((row, idx) => {
    const bgColor = idx % 2 === 0 ? '#ffffff' : '#f9f9f9';
    htmlContent += `<tr style="background-color: ${bgColor};">`;
    columnsToExport.forEach(key => {
      const cellValue = formatCellValue(row[key]);
      htmlContent += `<td style="border: 1px solid #999; padding: 5px;">${escapeHtml(cellValue)}</td>`;
    });
    htmlContent += '</tr>';
  });

  htmlContent += '</tbody></table>';

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(`
      <html>
      <head>
        <title>${filename}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 10px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #999; padding: 5px; text-align: left; font-size: 10px; }
          th { background-color: #f0f0f0; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9f9f9; }
        </style>
      </head>
      <body>
        ${htmlContent}
        <script>
          window.print();
          window.close();
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  }
};

const escapeHtml = (text: string): string => {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, char => map[char]);
};
