// Kiểm phiếu Bài 2 (giả thuyết cho báo lỗi doanh thu).
// Dùng (đứng trong thư mục ex2):  node check-sheet.js hypothesis-sheet.md
// Công cụ chạy lại từng lệnh ở Phần A trong thư mục laundry-api và so với số bạn ghi; các phần khác chỉ kiểm hình thức.
// Giả thuyết đúng hay sai vẫn do bạn và giảng viên đánh giá.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const HERE = __dirname;
const APP = path.join(HERE, 'laundry-api');
const file = process.argv[2] || 'hypothesis-sheet.md';
if (!fs.existsSync(file)) {
  console.log(`Không thấy tệp ${file}. Đứng trong thư mục ex2 rồi chạy: node check-sheet.js hypothesis-sheet.md`);
  process.exit(2);
}
const norm = s => (s || '').replace(/\r\n/g, '\n').normalize('NFC');
const md = norm(fs.readFileSync(file, 'utf8'));
const filled = s => s !== undefined && s.replace(/\.\.\./g, '').replace(/[\s|`*-]/g, '') !== '';
function cells(line) {
  const out = [];
  let cur = '';
  let code = false;
  for (const c of line.trim().replace(/^\|/, '').replace(/\|$/, '')) {
    if (c === '`') code = !code;
    if (c === '|' && !code) { out.push(cur.trim()); cur = ''; } else cur += c;
  }
  out.push(cur.trim());
  return out;
}
function table(firstCol) {
  const lines = md.split('\n');
  for (let i = 0; i < lines.length - 1; i++) {
    if (!lines[i].trim().startsWith('|') || !cells(lines[i])[0].startsWith(firstCol)) continue;
    if (!/^\|?\s*:?-{3,}/.test(lines[i + 1].trim())) continue;
    const rows = [];
    for (let j = i + 2; j < lines.length && lines[j].trim().startsWith('|'); j++) rows.push(cells(lines[j]));
    return rows;
  }
  return [];
}
// Giá trị sau dấu ":" của dòng "- <tên> (...): ..."; bỏ phần trong ngoặc của nhãn trước khi tìm dấu ":".
const bullet = name => { const line = md.split('\n').find(d => d.startsWith(`- ${name}`)); if (!line) return ''; const label = line.replace(/\([^)]*\)/g, ''); const i = label.indexOf(':'); return i === -1 ? '' : label.slice(i + 1).trim(); };
const results = [];
const check = (ok, text, hint = '') => results.push([!!ok, text, hint]);

// Chạy một lệnh báo cáo như sinh viên gõ, đọc JSON in ra.
function runReport(url) {
  const env = { ...process.env };
  delete env.LAUNDRY_API_NOW;
  delete env.LAUNDRY_API_DB;
  const r = spawnSync(process.execPath, ['scripts/try-api.js', 'GET', url], { cwd: APP, encoding: 'utf8', env });
  const out = r.stdout || '';
  const at = out.indexOf('{');
  try { return JSON.parse(out.slice(at)); } catch { return null; }
}
const numberIn = s => { const m = /-?\d[\d.,]*/.exec((s || '').replace(/`/g, '')); return m ? Number(m[0].replace(/[.,]/g, '')) : null; };
const idsIn = s => /không có/i.test(s || '') ? [] : ((s || '').match(/\d+/g) || []).map(Number);

// Phần A
const CMD = /^node scripts\/try-api\.js GET "(\/reports\/revenue\?from=(\d{4}-\d{2}-\d{2})&to=(\d{4}-\d{2}-\d{2}))"$/;
const rows = table('Lần').filter(r => filled(r[1]));
const parsed = rows.map(r => ({ r, m: CMD.exec(((/`([^`]+)`/.exec(r[1] || '') || [])[1] || '').trim()) }));
check(rows.length >= 3, `Phần A có ít nhất 3 lần chạy đã ghi lệnh (đang có ${rows.length})`);
const badCmd = parsed.filter(p => !p.m);
check(rows.length > 0 && badCmd.length === 0, 'Mỗi lệnh có dạng `node scripts/try-api.js GET "/reports/revenue?from=YYYY-MM-DD&to=YYYY-MM-DD"` trong dấu backtick',
  `Lần chưa đúng dạng: ${badCmd.map(p => p.r[0]).join(', ')}`);
const ranges = new Set(parsed.filter(p => p.m).map(p => p.m[1]));
check(ranges.size >= 3, `Ba lần chạy dùng ba khoảng ngày khác nhau (đang có ${ranges.size})`);
const wrongNumbers = [];
for (const p of parsed.filter(x => x.m)) {
  const real = runReport(p.m[1]);
  if (!real || real.error) { wrongNumbers.push(`lần ${p.r[0]}: lệnh không trả báo cáo (${real && real.error ? real.error.code : 'không đọc được đầu ra'})`); continue; }
  const ids = real.orders.map(d => d.id);
  const errs = [];
  if (numberIn(p.r[2]) !== real.order_count) errs.push(`order_count ghi ${p.r[2]}`);
  if (numberIn(p.r[3]) !== real.total_amount) errs.push(`total_amount ghi ${p.r[3]}`);
  if (idsIn(p.r[4]).join(',') !== ids.join(',')) errs.push(`id ghi ${p.r[4]}`);
  if (errs.length) wrongNumbers.push(`lần ${p.r[0]}: ${errs.join(', ')} (chạy lại thấy ${real.order_count}, ${real.total_amount}, [${ids.join(', ')}])`);
}
check(parsed.length > 0 && wrongNumbers.length === 0, 'Số ở Phần A khớp với lần chạy lại lệnh (order_count, total_amount, các id)', wrongNumbers.join('; '));
// Ngày cuối của khoảng có đơn trả buổi sáng (trước 12:00): thử đúng chỗ phân biệt "đơn buổi tối" với "mọi đơn ngày cuối".
const data = JSON.parse(fs.readFileSync(path.join(APP, 'data', 'sample-data.json'), 'utf8'));
const morningDays = new Set(data.orders.filter(d => d.returned_at && d.returned_at.slice(11, 13) < '12').map(d => d.returned_at.slice(0, 10)));
check(parsed.some(p => p.m && morningDays.has(p.m[3])), 'Có ít nhất một lần chạy mà ngày cuối (to) là ngày có đơn trả buổi sáng',
  `Xem returned_at trong data/sample-data.json; các ngày có đơn trả trước 12:00: ${[...morningDays].sort().join(', ')}`);

// Phần B
const guess = bullet('Lời đoán').replace(/[*`]/g, '').trim();
check(/^(đúng|sai)\b/i.test(guess), 'Phần B ghi lời đoán là Đúng hoặc Sai', `Đang ghi: "${guess}"`);
const proof = numberIn(bullet('Lần chạy chứng minh'));
check(proof !== null && rows.some(r => numberIn(r[0]) === proof), 'Phần B chỉ ra một lần chạy có trong bảng Phần A');
check(filled(bullet('Vì sao')) && /\d{1,2}:\d{2}/.test(bullet('Vì sao')), 'Phần B có câu "Vì sao" nhắc giờ trả của một đơn (dạng HH:MM)');

// Phần C
const loc = /src\/routes\/report\.js:(\d+)/.exec(bullet('Dòng mã'));
const reportLines = norm(fs.readFileSync(path.join(APP, 'src', 'routes', 'report.js'), 'utf8')).replace(/\n$/, '').split('\n').length;
check(loc && Number(loc[1]) >= 1 && Number(loc[1]) <= reportLines, `Phần C có dòng mã dạng src/routes/report.js:N với N từ 1 đến ${reportLines}`);
check(filled(bullet('Giả thuyết')) && bullet('Giả thuyết').length >= 30, 'Phần C có một câu giả thuyết (từ 30 ký tự)');
check(idsIn(bullet('Các đơn bị mất')).length >= 1, 'Phần C ghi số id các đơn bị mất ở lần 1');

let bad = 0;
for (const [ok, text, hint] of results) {
  console.log(`${ok ? 'ĐẠT ' : 'HỎNG'} ${text}`);
  if (!ok) { bad++; if (hint) console.log(`     -> ${hint}`); }
}
console.log(bad === 0 ? '\nPhiếu ổn về hình thức và số liệu. Nhớ tự kiểm phần nội dung theo danh sách cuối phiếu.' : `\nCòn ${bad} mục cần sửa.`);
process.exit(bad === 0 ? 0 : 1);
