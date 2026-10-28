import { CiffDocument, CiffSerializer, UsbExporter } from '@claritysoft/ciff-engine';
import JSZip from 'jszip';
import { toast } from 'sonner';

import { useStudioStore } from '../store/useStudioStore';

export function useCiffFileIO() {
  const saveCiff = async (doc?: CiffDocument | null, saveAs = false) => {
    const { document: storeDoc, currentFilePath, markSaved } = useStudioStore.getState();
    const targetDoc = doc || storeDoc;

    if (!targetDoc) {
      toast.info('Chưa có bản tin nào để lưu. Vui lòng tạo mới (Ctrl+N)');
      return;
    }

    try {
      // Đồng bộ fields hiện tại của canvas vào đúng subImage đang active trước khi serialize
      let docToSerialize = targetDoc;
      if (targetDoc.subImages && targetDoc.subImages.length > 0) {
        const activeIdx = targetDoc.activeSubImageIndex ?? 0;
        const syncedSubImages = targetDoc.subImages.map((sub, i) =>
          i === activeIdx ? { ...sub, fields: targetDoc.fields } : sub
        );
        docToSerialize = {
          ...targetDoc,
          subImages: syncedSubImages
        };
      }

      const xml = CiffSerializer.serialize(docToSerialize);
      if (window.electronAPI) {
        // Nếu file đã có đường dẫn sẵn và không phải Save As -> Ghi đè trực tiếp không hỏi lại
        const hasExistingFile = Boolean(currentFilePath && !saveAs);

        const res = await window.electronAPI.saveCiff({
          defaultName: `${targetDoc.jobMetadata.jobCode || 'TEMPLATE'}.ciff`,
          content: xml,
          filePath: hasExistingFile ? (currentFilePath as string) : undefined,
          saveAs
        });

        if (res.success && res.filePath) {
          markSaved(res.filePath);
          if (hasExistingFile) {
            toast.success(`Đã lưu đè: ${res.filePath}`);
          } else {
            toast.success(`Đã lưu bản tin tại: ${res.filePath}`);
          }
        } else if (res.error) {
          toast.error(`Lỗi lưu CIFF: ${res.error}`);
        }
        return;
      }

      // Browser fallback download
      const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = `${targetDoc.jobMetadata.jobCode || 'TEMPLATE'}.ciff`;
      a.click();
      URL.revokeObjectURL(url);
      markSaved();
      toast.success(`Đã xuất file ${targetDoc.jobMetadata.jobCode}.ciff`);
    } catch (err: any) {
      toast.error(`Lỗi lưu CIFF: ${err.message}`);
    }
  };

  const openCiff = async (onLoad?: (parsed: CiffDocument, filePath?: string) => void) => {
    if (window.electronAPI) {
      try {
        const { currentFilePath } = useStudioStore.getState();
        const res = await window.electronAPI.openCiff(
          currentFilePath ? { defaultPath: currentFilePath } : undefined
        );
        if (res.success && res.content) {
          const parsed = CiffSerializer.deserialize(res.content);
          if (res.fileName) {
            parsed.jobMetadata.jobCode = res.fileName.replace(/\.(ciff|xml)$/i, '');
          }
          if (onLoad) {
            onLoad(parsed, res.filePath);
          } else {
            useStudioStore.getState().loadDocument(parsed, res.filePath);
          }
          toast.success(`Đã nạp bản tin: ${res.fileName} (${parsed.fields.length} phần tử)`);
        }
      } catch (err: any) {
        toast.error(`Lỗi mở file: ${err.message}`);
      }
    } else {
      const input = window.document.createElement('input');
      input.type = 'file';
      input.accept = '.ciff,.xml';
      input.onchange = (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
          try {
            const buffer = evt.target?.result as ArrayBuffer;
            const uint8 = new Uint8Array(buffer);
            let text = '';
            if (uint8.length >= 2 && uint8[0] === 0xff && uint8[1] === 0xfe) {
              text = new TextDecoder('utf-16le').decode(uint8);
            } else if (uint8.length >= 2 && uint8[0] === 0xfe && uint8[1] === 0xff) {
              text = new TextDecoder('utf-16be').decode(uint8);
            } else {
              text = new TextDecoder('utf-8').decode(uint8);
            }
            if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
            const parsed = CiffSerializer.deserialize(text);
            if (file.name) {
              parsed.jobMetadata.jobCode = file.name.replace(/\.(ciff|xml)$/i, '');
            }
            if (onLoad) {
              onLoad(parsed, file.name);
            } else {
              useStudioStore.getState().loadDocument(parsed, file.name);
            }
            toast.success(`Đã nạp bản tin: ${file.name} (${parsed.fields.length} phần tử)`);
          } catch (err: any) {
            toast.error(`Lỗi phân tích file CIFF: ${err.message}`);
          }
        };
        reader.readAsArrayBuffer(file);
      };
      input.click();
    }
  };

  const exportUsb = async (doc: CiffDocument | null) => {
    if (!doc) {
      toast.info('Chưa có bản tin nào để xuất USB.');
      return;
    }
    try {
      let docToSerialize = doc;
      if (doc.subImages && doc.subImages.length > 0) {
        const activeIdx = doc.activeSubImageIndex ?? 0;
        const syncedSubImages = doc.subImages.map((sub, i) =>
          i === activeIdx ? { ...sub, fields: doc.fields } : sub
        );
        docToSerialize = {
          ...doc,
          subImages: syncedSubImages
        };
      }

      const xml = CiffSerializer.serialize(docToSerialize);
      if (window.electronAPI) {
        const drives = await window.electronAPI.detectUsbDrives();
        if (drives && drives.length > 0) {
          const target = drives[0];
          const res = await window.electronAPI.writeToUsb({
            driveLetter: target.letter,
            jobCode: doc.jobMetadata.jobCode,
            ciffContent: xml
          });
          if (res.success) {
            toast.success(
              `Đã xuất thẳng vào USB (${target.letter}) thành công! (Thư mục gốc & /JOBS/)`,
              { duration: 5000 }
            );
            return;
          }
        }
      }

      // Fallback ZIP for browser
      const files = UsbExporter.generateUsbPackage(doc);
      const zip = new JSZip();
      files.forEach((f) => zip.file(f.relativePath, f.content));
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = `USB_${doc.jobMetadata.jobCode || 'JOB'}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Đã tải gói USB ZIP');
    } catch (err: any) {
      toast.error(`Lỗi xuất USB: ${err.message}`);
    }
  };

  return {
    saveCiff,
    openCiff,
    exportUsb
  };
}
