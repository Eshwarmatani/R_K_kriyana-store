const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Prevent formula injection for non-numeric strings starting with =, +, @, or -
  if (/^[=+@]/.test(str) || (/^-/.test(str) && Number.isNaN(Number(str)))) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Downloads an RFC-4180 CSV file with UTF-8 BOM so Excel opens PKR/names cleanly.
 * @param {string} filename
 * @param {Array<{ label: string, getValue: (row: any) => any }>} columns
 * @param {Array<any>} rows
 */
export const exportToCsv = (filename, columns, rows) => {
  const headerLine = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const dataLines = (rows || []).map((row) =>
    columns.map((c) => escapeCsvCell(c.getValue(row))).join(',')
  );
  const csvContent = `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
