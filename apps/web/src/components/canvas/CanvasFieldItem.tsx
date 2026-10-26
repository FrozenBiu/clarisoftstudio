import React, { useState, useEffect } from "react";
import {
  CiffField,
  TextField,
  BarcodeField,
  GraphicField,
  isPriceField,
  formatPriceValue,
} from "@claritysoft/ciff-engine";
import { FieldItemProps } from "../../types/canvas";
import { isTimeField, formatTime } from "../../lib/timeFormatter";
import {
  isDateField,
  formatDate,
  getOffsetDaysForDateConfig,
} from "../../lib/dateFormatter";

export const CanvasFieldItem: React.FC<FieldItemProps> = ({
  field,
  isSelected,
  isPrimary = true,
  isOutOfBounds,
  zoom,
  mmToPx,
  isCij,
  isCanvasInverse = false,
  barcodeImage,
  customCalculations,
  onSelect,
  onDoubleClick,
  onStartDrag,
}) => {
  const isPrice = isPriceField(field);
  const isDate = !isPrice && isDateField(field);
  const isTime = !isPrice && !isDate && isTimeField(field);
  const [, setTick] = useState<number>(0);

  useEffect(() => {
    if (!isTime) return;
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isTime]);
  const left = field.xMm * mmToPx * zoom;
  const top = field.yMm * mmToPx * zoom;
  const width = field.widthMm * mmToPx * zoom;
  const height = field.heightMm * mmToPx * zoom;

  const tf = field as TextField;
  let finalFontSize: number;
  if (isCij) {
    finalFontSize = Math.max(6, height * 0.92);
  } else {
    const pt = tf.fontSizePt || tf.pitch || 11;
    finalFontSize = pt * (25.4 / 72) * mmToPx * zoom;
  }

  const isNonPrinted = !!field.nonPrinted;
  const effectiveInverse = isCanvasInverse ? !field.inverse : !!field.inverse;

  const textColorClass = isOutOfBounds
    ? "text-[#dc2626]"
    : isNonPrinted
      ? "text-[#868F8A]"
      : effectiveInverse
        ? "text-white"
        : "text-slate-900";

  const outlineClass = isOutOfBounds
    ? isSelected
      ? "outline outline-1 outline-red-600 outline-dashed z-20"
      : ""
    : isSelected
      ? "outline outline-1 outline-blue-600 outline-dashed z-20"
      : "hover:outline hover:outline-1 hover:outline-slate-400";

  let rotationTransform = "none";
  if (field.rotation === 90) {
    rotationTransform = `translate(${height}px, 0px) rotate(90deg)`;
  } else if (field.rotation === 180) {
    rotationTransform = `translate(${width}px, ${height}px) rotate(180deg)`;
  } else if (field.rotation === 270) {
    rotationTransform = `translate(0px, ${width}px) rotate(270deg)`;
  }

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        const isMulti = e.ctrlKey || e.metaKey;
        if (!isMulti) {
          onSelect(field.id, false);
        }
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onSelect(field.id, false);
        onDoubleClick(field);
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        const isMulti = e.ctrlKey || e.metaKey;
        if (isMulti) {
          onSelect(field.id, true);
        } else if (!isSelected) {
          onSelect(field.id, false);
        }
        onStartDrag(field, e.clientX, e.clientY);
      }}
      style={{
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
        transform: rotationTransform,
        transformOrigin: "top left",
      }}
      className={`absolute cursor-move select-none ${
        field.inverse ? "bg-slate-900 p-0.5" : ""
      } ${textColorClass} ${outlineClass}`}
    >
      {/* Selection Handles (Solid blue for primary reference field, hollow for secondary fields) */}
      {isSelected && (
        <>
          <div
            className={`absolute -top-1 -left-1 w-2 h-2 ${
              isPrimary
                ? "bg-blue-600 border border-white"
                : "bg-white border-2 border-blue-600"
            } pointer-events-none z-30`}
          />
          <div
            className={`absolute -top-1 -right-1 w-2 h-2 ${
              isPrimary
                ? "bg-blue-600 border border-white"
                : "bg-white border-2 border-blue-600"
            } pointer-events-none z-30`}
          />
          <div
            className={`absolute -bottom-1 -left-1 w-2 h-2 ${
              isPrimary
                ? "bg-blue-600 border border-white"
                : "bg-white border-2 border-blue-600"
            } pointer-events-none z-30`}
          />
          <div
            className={`absolute -bottom-1 -right-1 w-2 h-2 ${
              isPrimary
                ? "bg-blue-600 border border-white"
                : "bg-white border-2 border-blue-600"
            } pointer-events-none z-30`}
          />
        </>
      )}

      {field.type === "BARCODE" ? (
        <div
          className={`w-full h-full flex flex-col items-center justify-center ${
            isOutOfBounds ? "border border-red-500" : ""
          }`}
        >
          {barcodeImage ? (
            <img
              src={barcodeImage}
              alt={field.name}
              className="w-full h-full object-fill pointer-events-none"
              style={{
                imageRendering: "pixelated",
                filter: isOutOfBounds
                  ? "sepia(1) hue-rotate(-50deg) saturate(300%)"
                  : isNonPrinted
                    ? "invert(55%)"
                    : effectiveInverse
                      ? "invert(100%)"
                      : undefined,
              }}
            />
          ) : (
            <div
              className={`w-full h-full ${
                isOutOfBounds
                  ? "bg-red-50 text-red-600"
                  : isNonPrinted
                    ? "bg-slate-100 text-[#868F8A]"
                    : "bg-slate-100 text-slate-800"
              } flex items-center justify-center text-[12px] font-mono`}
            >
              {(field as BarcodeField).dataContent}
            </div>
          )}
        </div>
      ) : field.type === "GRAPHIC" ? (
        <div className="w-full h-full">
          {(field as GraphicField).shape === "LINE" ? (
            <div
              className={`w-full ${
                isOutOfBounds
                  ? "bg-red-600"
                  : isNonPrinted
                    ? "bg-[#868F8A]"
                    : effectiveInverse
                      ? "bg-white"
                      : "bg-slate-900"
              }`}
              style={{
                height: `${(field as GraphicField).lineWidthDots || 2}px`,
              }}
            />
          ) : (
            <div
              className={`w-full h-full ${
                isOutOfBounds
                  ? "border-red-600"
                  : isNonPrinted
                    ? "border-[#868F8A]"
                    : effectiveInverse
                      ? "border-white"
                      : "border-slate-900"
              }`}
              style={{
                borderWidth: `${(field as GraphicField).lineWidthDots || 2}px`,
              }}
            />
          )}
        </div>
      ) : (
        (() => {
          const displayContent =
            isTime && tf.timeConfig
              ? formatTime(
                  new Date(),
                  tf.timeConfig.format || "HH:mm",
                  tf.timeConfig.separator || "Colon(:)",
                  tf.timeConfig.customFormat,
                  tf.timeConfig.isAdvanced
                    ? tf.timeConfig.selectedTokens
                    : undefined,
                )
              : isDate && tf.dateConfig
                ? tf.dateConfig.dateType === "User Entered Date" && tf.content
                  ? tf.content
                  : formatDate(
                      new Date(),
                      tf.dateConfig.format || "dd MM yyyy",
                      tf.dateConfig.separator || "Space( )",
                      tf.dateConfig.customFormat,
                      getOffsetDaysForDateConfig(
                        tf.dateConfig,
                        customCalculations,
                      ),
                      tf.dateConfig.isAdvanced
                        ? tf.dateConfig.selectedTokens
                        : undefined,
                    )
                : isPrice && tf.priceConfig
                  ? tf.content ||
                    formatPriceValue(
                      tf.priceConfig.defaultText || "0",
                      tf.priceConfig,
                    )
                  : tf.content;

          return (
            <div
              style={{
                fontFamily: isCij
                  ? "'Courier New', Courier, monospace"
                  : tf.fontFace || "Arial, sans-serif",
                fontSize: `${finalFontSize}px`,
                fontWeight: isCij ? "bold" : tf.bold ? "bold" : "normal",
                fontStyle: tf.italic ? "italic" : "normal",
                lineHeight: 1,
                letterSpacing: tf.doubleSpaced
                  ? "0.3em"
                  : isCij
                    ? "0.04em"
                    : "normal",
                display: "flex",
                alignItems: "center",
                transform:
                  tf.widthPercentage && tf.widthPercentage !== 100
                    ? `scaleX(${tf.widthPercentage / 100})`
                    : undefined,
                transformOrigin: "left center",
                color: isOutOfBounds
                  ? "#dc2626"
                  : isNonPrinted
                    ? "#868F8A"
                    : effectiveInverse
                      ? "#ffffff"
                      : undefined,
              }}
              className="w-full h-full overflow-visible whitespace-pre select-none"
            >
              {displayContent}
            </div>
          );
        })()
      )}
    </div>
  );
};
