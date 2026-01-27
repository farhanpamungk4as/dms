import * as XLSX from 'xlsx';

interface CustomerExportData {
  id: number;
  customer_mapping: string;
  name: string;
  branch: {
    id: number;
    code: string;
    name: string;
    address: string;
  };
  address: string;
  territory: string;
  disable: boolean;
  customer_coverages?: any[];
}

interface ExportOptions {
  filename?: string;
  sheetName?: string;
  includeTimestamp?: boolean;
}

/**
 * Export customer data to Excel file
 * @param customers - Array of customer data to export
 * @param options - Export configuration options
 */
export const exportCustomersToExcel = (
  customers: CustomerExportData[],
  options: ExportOptions = {}
) => {
  const {
    filename = 'Customer_List',
    sheetName = 'Customers',
    includeTimestamp = true,
  } = options;

  // Transform data untuk Excel
  const excelData = customers.map((customer, index) => ({
    'No': index + 1,
    'Customer Code': customer.customer_mapping || '-',
    'Customer Name': customer.name || '-',
    'Branch Code': customer.branch?.code || '-',
    'Branch Name': customer.branch?.name || '-',
    'Territory': customer.territory || '-',
    'Address': customer.address || '-',
    'Status': customer.disable ? 'Inactive' : 'Active',
  }));

  // Buat workbook dan worksheet
  const worksheet = XLSX.utils.json_to_sheet(excelData);
  const workbook = XLSX.utils.book_new();

  // Set column widths
  const columnWidths = [
    { wch: 5 },  // No
    { wch: 18 }, // Customer Code
    { wch: 25 }, // Customer Name
    { wch: 15 }, // Branch Code
    { wch: 20 }, // Branch Name
    { wch: 15 }, // Territory
    { wch: 35 }, // Address
    { wch: 12 }, // Status
  ];
  worksheet['!cols'] = columnWidths;

  // Tambahkan worksheet ke workbook
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  // Generate filename dengan timestamp jika diperlukan
  const timestamp = includeTimestamp
    ? `_${new Date().toISOString().split('T')[0]}_${new Date().getTime()}`
    : '';
  const finalFilename = `${filename}${timestamp}.xlsx`;

  // Export file
  XLSX.writeFile(workbook, finalFilename);
};

/**
 * Export customer data with custom columns
 * @param customers - Array of customer data
 * @param columns - Custom column configuration
 * @param filename - Output filename
 */
export const exportCustomersToExcelCustom = (
  customers: CustomerExportData[],
  columns: { header: string; key: string; width?: number }[],
  filename: string = 'Customer_Export'
) => {
  const excelData = customers.map((customer, index) => {
    const row: any = {};
    columns.forEach((col) => {
      // Handle nested properties seperti branch.name
      const keys = col.key.split('.');
      let value: any = customer;
      
      for (const key of keys) {
        value = value?.[key];
      }
      
      row[col.header] = value || '-';
    });
    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(excelData);
  const workbook = XLSX.utils.book_new();

  // Set column widths jika ada
  if (columns.some(col => col.width)) {
    worksheet['!cols'] = columns.map(col => ({ wch: col.width || 15 }));
  }

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers');
  
  const timestamp = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `${filename}_${timestamp}.xlsx`);
};

/**
 * Export all customer data including coverage areas
 * @param customers - Array of customer data with coverage
 * @param filename - Output filename
 */
export const exportCustomersWithCoverage = (
  customers: CustomerExportData[],
  filename: string = 'Customer_List_With_Coverage'
) => {
  const excelData: any[] = [];

  customers.forEach((customer, index) => {
    if (customer.customer_coverages && customer.customer_coverages.length > 0) {
      // Jika ada coverage, buat row untuk setiap coverage
      customer.customer_coverages.forEach((coverage, covIndex) => {
        excelData.push({
          'No': covIndex === 0 ? index + 1 : '',
          'Customer Code': covIndex === 0 ? customer.customer_mapping || '-' : '',
          'Customer Name': covIndex === 0 ? customer.name || '-' : '',
          'Branch Name': covIndex === 0 ? customer.branch?.name || '-' : '',
          'Address': covIndex === 0 ? customer.address || '-' : '',
          'Status': covIndex === 0 ? (customer.disable ? 'Inactive' : 'Active') : '',
          'Coverage Area': coverage.area || coverage.name || '-',
        });
      });
    } else {
      // Jika tidak ada coverage, buat row biasa
      excelData.push({
        'No': index + 1,
        'Customer Code': customer.customer_mapping || '-',
        'Customer Name': customer.name || '-',
        'Branch Name': customer.branch?.name || '-',
        'Address': customer.address || '-',
        'Status': customer.disable ? 'Inactive' : 'Active',
        'Coverage Area': '-',
      });
    }
  });

  const worksheet = XLSX.utils.json_to_sheet(excelData);
  const workbook = XLSX.utils.book_new();

  worksheet['!cols'] = [
    { wch: 5 },
    { wch: 18 },
    { wch: 25 },
    { wch: 20 },
    { wch: 35 },
    { wch: 12 },
    { wch: 25 },
  ];

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers');
  
  const timestamp = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `${filename}_${timestamp}.xlsx`);
};

export default exportCustomersToExcel;