import { CiffField } from '@claritysoft/ciff-engine';

/**
 * Tạo FieldName tự động kế tiếp: Field01, Field02, Field03,...
 * Đảm bảo số thứ tự luôn tăng dần và không trùng với bất kỳ trường nào đang có trong bản tin.
 */
export function generateNextFieldName(existingFields: CiffField[] = []): string {
  let counter = 1;
  while (counter < 1000) {
    const candidate = `Field${counter.toString().padStart(2, '0')}`;
    const exists = existingFields.some(
      f => f.name && f.name.trim().toLowerCase() === candidate.toLowerCase()
    );
    if (!exists) {
      return candidate;
    }
    counter++;
  }
  return `Field${Date.now().toString().slice(-4)}`;
}

/**
 * Kiểm tra xem FieldName có bị trùng với một trường khác trong bản tin hay không.
 */
export function isFieldNameDuplicate(
  name: string,
  currentFieldId: string,
  existingFields: CiffField[] = []
): boolean {
  const trimmed = name ? name.trim().toLowerCase() : '';
  if (!trimmed) return false;
  return existingFields.some(
    f => f.id !== currentFieldId && f.name && f.name.trim().toLowerCase() === trimmed
  );
}
