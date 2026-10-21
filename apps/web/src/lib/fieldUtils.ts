import { CiffField, TextField } from '@claritysoft/ciff-engine';
import { isCijCoder } from './coderProfiles';
import { calculateFieldTextBounds } from './cijFonts';

/**
 * Tạo FieldName tự động kế tiếp: Field01, Field02, Field03,...
 * Đảm bảo số thứ tự luôn tăng dần và không trùng với bất kỳ trường nào đang có trong bản tin.
 */
export function generateNextFieldName(existingFields: CiffField[] = []): string {
  let counter = 1;
  while (counter < 1000) {
    const candidate = `Field${counter.toString().padStart(2, '0')}`;
    const exists = existingFields.some(
      (f) => f.name && f.name.trim().toLowerCase() === candidate.toLowerCase()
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
    (f) => f.id !== currentFieldId && f.name && f.name.trim().toLowerCase() === trimmed
  );
}

/**
 * Đánh giá nội dung của Merge Field dựa trên danh sách các trường được ghép (sourceFieldIds).
 * Hỗ trợ đệ quy kèm cycle detection để tránh vòng lặp vô hạn.
 */
export function evaluateMergeField(
  field: TextField,
  allFields: CiffField[],
  visited: Set<string> = new Set()
): string {
  if (field.textCategory !== 'Merge Field' || !field.mergeConfig?.sourceFieldIds?.length) {
    return field.content || '';
  }

  if (visited.has(field.id)) {
    return '';
  }
  visited.add(field.id);

  const parts = field.mergeConfig.sourceFieldIds.map((sourceId) => {
    const src = allFields.find((f) => f.id === sourceId || f.name === sourceId);
    if (!src) return '';
    if (src.type === 'BARCODE') {
      return (src as any).dataContent || '';
    }
    if (src.type === 'GRAPHIC') {
      return '';
    }
    const txt = src as TextField;
    if (txt.textCategory === 'Merge Field') {
      return evaluateMergeField(txt, allFields, new Set(visited));
    }
    return txt.content || '';
  });

  return parts.join('');
}

/**
 * Tự động cập nhật lại nội dung và tính toán lại toạ độ/kích thước (widthMm, heightMm)
 * của tất cả các Merge Fields trong danh sách khi có bất kỳ trường nguồn nào thay đổi.
 */
export function syncAllMergeFields(fields: CiffField[], coderModel?: string): CiffField[] {
  const hasMerge = fields.some((f) => (f as TextField).textCategory === 'Merge Field');
  if (!hasMerge) return fields;

  return fields.map((f) => {
    if ((f as TextField).textCategory === 'Merge Field') {
      const tf = f as TextField;
      const evaluated = evaluateMergeField(tf, fields);

      const isCij = isCijCoder(coderModel);
      const currentFont = tf.fontFace || (isCij ? '5 high International' : 'Arial');
      const currentPtOrDots = isCij
        ? tf.fontSizeDots || 5
        : tf.fontSizePt || tf.pitch || 11;
      const bounds = calculateFieldTextBounds(
        evaluated,
        currentFont,
        currentPtOrDots,
        isCij,
        !!tf.bold,
        tf.widthPercentage || 100
      );

      // Cập nhật khi nội dung HOẶC kích thước bị thay đổi
      if (
        evaluated !== tf.content ||
        bounds.widthMm !== tf.widthMm ||
        bounds.heightMm !== tf.heightMm
      ) {
        return {
          ...tf,
          content: evaluated,
          defaultText: evaluated,
          widthMm: bounds.widthMm,
          heightMm: bounds.heightMm,
          ...(isCij ? { fontSizeDots: bounds.dots } : {})
        };
      }
    }
    return f;
  });
}
