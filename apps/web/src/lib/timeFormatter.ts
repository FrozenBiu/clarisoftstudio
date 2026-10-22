import { CiffField, TextField, TimeSeparatorType } from '@claritysoft/ciff-engine';

export type { TimeSeparatorType };

export const SEPARATOR_CHAR_MAP: Record<TimeSeparatorType, string> = {
  'Colon(:)': ':',
  'None': '',
  'Space( )': ' ',
  'Full Stop(.)': '.',
  'Comma(,)': ',',
  'Dash(-)': '-',
  'Back Slash(\\)': '\\',
  'Slash(/)': '/'
};

export interface TimeFormatOption {
  id: string;
  label: string;
  supported: boolean;
  description?: string;
}

export const TIME_FORMAT_OPTIONS: TimeFormatOption[] = [
  { id: 'User Defined', label: 'User Defined', supported: true, description: 'Định dạng người dùng tự cấu hình' },
  { id: 'HH:mm', label: 'HH:mm', supported: true, description: '24h giờ:phút (09:46)' },
  { id: 'hh:mm', label: 'hh:mm', supported: true, description: '12h giờ:phút (09:46)' },
  { id: 'HH:mm:ss', label: 'HH:mm:ss', supported: true, description: '24h giờ:phút:giây (09:46:25)' },
  { id: 'hh:mm:ss', label: 'hh:mm:ss', supported: true, description: '12h giờ:phút:giây (09:46:25)' },
  { id: 'h', label: 'h', supported: true, description: '12h không số 0 đầu (9)' },
  { id: 'hh', label: 'hh', supported: true, description: '12h có số 0 đầu (09)' },
  { id: 'H', label: 'H', supported: true, description: '24h không số 0 đầu (9)' },
  { id: 'HH', label: 'HH', supported: true, description: '24h có số 0 đầu (09)' },
  { id: 'mm', label: 'mm', supported: true, description: 'Phút (46)' },
  { id: 'ss', label: 'ss', supported: true, description: 'Giây (25)' },
  { id: 'a/p', label: 'a/p', supported: true, description: 'Ký tự sáng/chiều (a/p)' },
  { id: 'am/pm', label: 'am/pm', supported: true, description: 'Sáng/Chiều (am/pm)' },
  { id: 'MinuteOfDay', label: 'MinuteOfDay', supported: true, description: 'Phút trong ngày (586)' },
  { id: 'MinuteOfDayZ', label: 'MinuteOfDayZ', supported: true, description: 'Phút trong ngày có số 0 (0586)' },
  { id: 'SecondOfDay', label: 'SecondOfDay', supported: true, description: 'Giây trong ngày (35185)' },
  { id: 'SecondOfDayZ', label: 'SecondOfDayZ', supported: true, description: 'Giây trong ngày có số 0 (035185)' },
  { id: 'Hour Code', label: 'Hour Code', supported: true, description: 'Mã giờ ký tự (A..X)' },
  { id: 'Shift Code', label: 'Shift Code', supported: true, description: 'Mã ca làm việc (1, 2, 3)' },
  { id: 'Minute Code', label: 'Minute Code', supported: true, description: 'Mã phút (00..59)' },
  { id: 'TenthsOfSecond', label: 'TenthsOfSecond', supported: false, description: '1/10 giây (Không hỗ trợ)' },
  { id: 'HundredthsOfSecond', label: 'HundredthsOfSecond', supported: false, description: '1/100 giây (Không hỗ trợ)' },
  { id: 'ThousandthsOfSecond', label: 'ThousandthsOfSecond', supported: false, description: '1/1000 giây (Không hỗ trợ)' }
];

export const TIME_SEPARATOR_OPTIONS: TimeSeparatorType[] = [
  'Colon(:)',
  'None',
  'Space( )',
  'Full Stop(.)',
  'Comma(,)',
  'Dash(-)',
  'Back Slash(\\)',
  'Slash(/)'
];

export const AVAILABLE_TIME_TOKENS: string[] = [
  'a/p',
  'am/pm',
  'H',
  'h',
  'HH',
  'hh',
  'Hour Code',
  'HourOfWeek',
  'HourOfWeekWithOffset',
  'HourOfWeekZ',
  'HourOfWeekZWithOffset',
  'HundredthsOfSecond',
  'm',
  'Minute Code',
  'MinuteOfDay',
  'MinuteOfDayZ',
  'mm',
  's',
  'SecondOfDay',
  'SecondOfDayZ',
  'Shift Code',
  'ss',
  'TenthsOfSecond',
  'ThousandthsOfSecond'
];

/**
 * Đánh giá giá trị của một token hoặc chuỗi ký tự cố định
 */
export function evaluateToken(token: string, date: Date = new Date()): string {
  const hours24 = date.getHours();
  const hours12 = hours24 % 12 || 12;
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  const ms = date.getMilliseconds();
  const dayOfWeek = date.getDay(); // 0: CN, 1: Thứ 2, ... 6: Thứ 7
  const hourOfWeek = dayOfWeek * 24 + hours24;

  let shiftCode = '1';
  if (hours24 >= 6 && hours24 < 14) shiftCode = '1';
  else if (hours24 >= 14 && hours24 < 22) shiftCode = '2';
  else shiftCode = '3';

  switch (token) {
    case 'a/p':
      return hours24 >= 12 ? 'p' : 'a';
    case 'am/pm':
      return hours24 >= 12 ? 'pm' : 'am';
    case 'H':
      return String(hours24);
    case 'h':
      return String(hours12);
    case 'HH':
      return String(hours24).padStart(2, '0');
    case 'hh':
      return String(hours12).padStart(2, '0');
    case 'Hour Code':
      return String.fromCharCode(65 + (hours24 % 26));
    case 'HourOfWeek':
      return String(hourOfWeek);
    case 'HourOfWeekWithOffset':
      return String(hourOfWeek);
    case 'HourOfWeekZ':
      return String(hourOfWeek).padStart(3, '0');
    case 'HourOfWeekZWithOffset':
      return String(hourOfWeek).padStart(3, '0');
    case 'HundredthsOfSecond':
      return String(Math.floor(ms / 10)).padStart(2, '0');
    case 'm':
      return String(minutes);
    case 'Minute Code':
      return String(minutes).padStart(2, '0');
    case 'MinuteOfDay':
      return String(hours24 * 60 + minutes);
    case 'MinuteOfDayZ':
      return String(hours24 * 60 + minutes).padStart(4, '0');
    case 'mm':
      return String(minutes).padStart(2, '0');
    case 's':
      return String(seconds);
    case 'SecondOfDay':
      return String(hours24 * 3600 + minutes * 60 + seconds);
    case 'SecondOfDayZ':
      return String(hours24 * 3600 + minutes * 60 + seconds).padStart(5, '0');
    case 'Shift Code':
      return shiftCode;
    case 'ss':
      return String(seconds).padStart(2, '0');
    case 'TenthsOfSecond':
      return String(Math.floor(ms / 100));
    case 'ThousandthsOfSecond':
      return String(ms).padStart(3, '0');
    default:
      return token;
  }
}

/**
 * Định dạng danh sách các token thành chuỗi kết quả
 */
export function formatTokens(tokens: string[], date: Date = new Date()): string {
  if (!tokens || tokens.length === 0) return '';
  return tokens.map(t => evaluateToken(t, date)).join('');
}

/**
 * Định dạng thời gian theo format token và dấu phân cách đã chọn
 */
export function formatTime(
  date: Date = new Date(),
  format: string = 'HH:mm',
  separator: TimeSeparatorType = 'Colon(:)',
  customPattern?: string,
  tokens?: string[]
): string {
  if (tokens && tokens.length > 0) {
    return formatTokens(tokens, date);
  }

  const sep = SEPARATOR_CHAR_MAP[separator] ?? ':';
  let pattern = customPattern || format;
  if (pattern === 'User Defined') {
    pattern = 'HH:mm';
  }

  const hours24 = date.getHours();
  const hours12 = hours24 % 12 || 12;
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();

  const HH = String(hours24).padStart(2, '0');
  const H = String(hours24);
  const hh = String(hours12).padStart(2, '0');
  const h = String(hours12);
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  const ap = hours24 >= 12 ? 'p' : 'a';
  const ampm = hours24 >= 12 ? 'pm' : 'am';

  const minuteOfDay = hours24 * 60 + minutes;
  const minuteOfDayZ = String(minuteOfDay).padStart(4, '0');
  const secondOfDay = hours24 * 3600 + minutes * 60 + seconds;
  const secondOfDayZ = String(secondOfDay).padStart(5, '0');

  // Hour Code: A=00h, B=01h ... X=23h
  const hourCode = String.fromCharCode(65 + (hours24 % 26));

  // Shift Code: Ca 1: 06h-14h, Ca 2: 14h-22h, Ca 3: 22h-06h
  let shiftCode = '1';
  if (hours24 >= 6 && hours24 < 14) shiftCode = '1';
  else if (hours24 >= 14 && hours24 < 22) shiftCode = '2';
  else shiftCode = '3';

  // Xử lý các mẫu phổ biến trực tiếp
  switch (pattern) {
    case 'HH:mm':
      return `${HH}${sep}${mm}`;
    case 'hh:mm':
      return `${hh}${sep}${mm}`;
    case 'HH:mm:ss':
      return `${HH}${sep}${mm}${sep}${ss}`;
    case 'hh:mm:ss':
      return `${hh}${sep}${mm}${sep}${ss}`;
    case 'h':
      return h;
    case 'hh':
      return hh;
    case 'H':
      return H;
    case 'HH':
      return HH;
    case 'mm':
      return mm;
    case 'ss':
      return ss;
    case 'a/p':
      return ap;
    case 'am/pm':
      return ampm;
    case 'MinuteOfDay':
      return String(minuteOfDay);
    case 'MinuteOfDayZ':
      return minuteOfDayZ;
    case 'SecondOfDay':
      return String(secondOfDay);
    case 'SecondOfDayZ':
      return secondOfDayZ;
    case 'Hour Code':
      return hourCode;
    case 'Shift Code':
      return shiftCode;
    case 'Minute Code':
      return mm;
    case 'TenthsOfSecond':
    case 'HundredthsOfSecond':
    case 'ThousandthsOfSecond':
      return '00';
    default:
      break;
  }

  // Đối với Custom Pattern
  let result = pattern;

  result = result
    .replace(/MinuteOfDayZ/g, minuteOfDayZ)
    .replace(/MinuteOfDay/g, String(minuteOfDay))
    .replace(/SecondOfDayZ/g, secondOfDayZ)
    .replace(/SecondOfDay/g, String(secondOfDay))
    .replace(/Hour Code/g, hourCode)
    .replace(/Shift Code/g, shiftCode)
    .replace(/Minute Code/g, mm)
    .replace(/am\/pm/g, ampm)
    .replace(/AM\/PM/g, ampm.toUpperCase())
    .replace(/a\/p/g, ap)
    .replace(/A\/P/g, ap.toUpperCase())
    .replace(/HH/g, HH)
    .replace(/hh/g, hh)
    .replace(/H/g, H)
    .replace(/h/g, h)
    .replace(/mm/g, mm)
    .replace(/ss/g, ss);

  if (sep !== ':') {
    result = result.replace(/:/g, sep);
  }

  return result;
}

/**
 * Kiểm tra xem một field có phải là Time field (trường thời gian tự động) hay không
 */
export function isTimeField(field: CiffField | null | undefined): boolean {
  if (!field) return false;
  if (field.type !== 'TEXT_VARIABLE' && field.type !== 'TEXT_FIXED') return false;
  const tf = field as TextField;
  if (tf.fieldType === 'date' || !!tf.dateConfig || tf.id.startsWith('DATE_')) return false;
  if (tf.fieldType === 'time') return true;
  if (tf.timeConfig) return true;
  if (tf.id.startsWith('TIME_')) return true;
  if (tf.variableConfig?.source === 'CLOCK') {
    const fmt = tf.variableConfig.formatString || '';
    if (/[YyDd]/.test(fmt)) return false;
    return true;
  }
  return false;
}
