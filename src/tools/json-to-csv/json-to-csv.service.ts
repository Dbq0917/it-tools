export { getHeaders, convertArrayToCsv };

function getHeaders({ array }: { array: Record<string, unknown>[] }): string[] {
  const headers = new Set<string>();

  array.forEach(item => Object.keys(item).forEach(key => headers.add(key)));

  return Array.from(headers);
}

function serializeValue(value: unknown): string {
  if (value === null) {
    return 'null';
  }

  if (value === undefined) {
    return '';
  }

  const valueAsString = String(value).replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/"/g, '\\"');

  if (valueAsString.includes(',')) {
    return `"${valueAsString}"`;
  }

  return valueAsString;
}

function convertArrayToCsv({ array }: { array: Record<string, unknown>[] }): string {
  const headers = getHeaders({ array });

  const lines = [headers.join(',')];

  for (let rowIndex = 0; rowIndex < array.length; rowIndex++) {
    let row = '';

    if (rowIndex in array) {
      const item = array[rowIndex];

      for (let i = 0; i < headers.length; i++) {
        if (i > 0) {
          row += ',';
        }

        row += serializeValue(item[headers[i]]);
      }
    }

    lines.push(row);
  }

  return lines.join('\n');
}
