import fs from 'fs';
import path from 'path';
import { CiffSerializer } from '../packages/ciff-engine/src/serializer';

const oldAppPath = path.resolve(__dirname, '../source/compare/OldApp.ciff');
const newAppPath = path.resolve(__dirname, '../source/compare/NewApp.ciff');
const fixedAppPath = path.resolve(__dirname, '../source/compare/NewApp_Fixed.ciff');

// 1. Đọc NewApp.ciff
const newRaw = fs.readFileSync(newAppPath);
let newText: string;
if (newRaw[0] === 0xff && newRaw[1] === 0xfe) {
  newText = newRaw.subarray(2).toString('utf16le');
} else {
  newText = newRaw.toString('utf8');
}

console.log('--- 1. DESERIALIZING NewApp.ciff ---');
const doc = CiffSerializer.deserialize(newText);
console.log('Doc designedFor:', doc.targetPrinter.designedFor);
console.log('Doc model:', doc.targetPrinter.model);
console.log('Doc DPI:', doc.targetPrinter.dpi);
console.log('Doc xRes:', doc.targetPrinter.xRes);

// 2. Serialize lại bằng CiffSerializer mới
console.log('\n--- 2. SERIALIZING WITH UPDATED SERIALIZER ---');
const fixedXml = CiffSerializer.serialize(doc);

// Ghi file UTF-16LE có BOM 0xFF, 0xFE
const bom = Buffer.from([0xff, 0xfe]);
const bodyBuf = Buffer.from(fixedXml, 'utf16le');
const fullBuf = Buffer.concat([bom, bodyBuf]);
fs.writeFileSync(fixedAppPath, fullBuf);
console.log('Saved to:', fixedAppPath, 'Total bytes:', fullBuf.length);

// 3. Đọc OldApp.ciff để đối soát
const oldRaw = fs.readFileSync(oldAppPath);
const oldText = oldRaw.subarray(2).toString('utf16le');

console.log('\n--- 3. COMPARISON RESULTS ---');
// A. Số dòng
const fixedLines = fixedXml.split('\r\n');
const oldLines = oldText.split('\r\n');
console.log('OldApp lines (CRLF split):', oldLines.length);
console.log('FixedApp lines (CRLF split):', fixedLines.length);
console.log('Line 1 match (XML declaration):', fixedLines[0] === oldLines[0], `("${fixedLines[0]}")`);

// B. XRes
const oldXResMatch = oldText.match(/<XRes>([^<]+)<\/XRes>/);
const fixedXResMatch = fixedXml.match(/<XRes>([^<]+)<\/XRes>/);
console.log('OldApp XRes:', oldXResMatch ? oldXResMatch[1] : 'NOT FOUND');
console.log('FixedApp XRes:', fixedXResMatch ? fixedXResMatch[1] : 'NOT FOUND');

// C. ClStVersionInfo
const oldVerMatch = oldText.match(/<ClStVersionInfo>([^<]+)<\/ClStVersionInfo>/);
const fixedVerMatch = fixedXml.match(/<ClStVersionInfo>([^<]+)<\/ClStVersionInfo>/);
console.log('OldApp ClStVersionInfo (first 30):', oldVerMatch ? oldVerMatch[1].substring(0, 30) : 'NOT FOUND');
console.log('FixedApp ClStVersionInfo (first 30):', fixedVerMatch ? fixedVerMatch[1].substring(0, 30) : 'NOT FOUND');
console.log('ClStVersionInfo starts with PyOA!:', fixedVerMatch && fixedVerMatch[1].startsWith('PyOA!'));
console.log('ClStVersionInfo length:', fixedVerMatch ? fixedVerMatch[1].length : 0);

// D. CDATA newlines check
const cdataMatches = fixedXml.match(/<!\[CDATA\[[\s\S]*?\]\]>/g) || [];
console.log('Total CDATA sections in FixedApp:', cdataMatches.length);
const cdataWithNewlines = cdataMatches.filter(c => c.includes('\n') || c.includes('\r'));
console.log('CDATA sections containing rogue newlines:', cdataWithNewlines.length);

console.log('\n>>> KIỂM TRA ĐỐI SOÁT HOÀN TẤT <<<');
