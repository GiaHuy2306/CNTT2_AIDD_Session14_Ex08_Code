// Tự kiểm Bài 8 (so sánh với agent reviewer, phần Nâng cao) trên repo laundry-api và tệp reviewer-comparison.md.
// Dùng (đứng trong thư mục ex8):  node check-exercise.mjs laundry-api
// Công cụ kiểm hình thức bảng và đối chiếu hai mốc BASE_SHA, HEAD_SHA với repo. Quyết định Nhận / Bác có đúng không:
// giảng viên chấm.
import fs from 'node:fs';
import path from 'node:path';
import { Report, isRepo, listCommits, MAIN_ANCHOR, PR_BRANCHES, readTable, rowFilled, hasCommand, bulletValue, isFilled, git, normalize } from './check.mjs';

const repo = path.resolve(process.argv[2] || 'laundry-api');
const file = path.join(path.dirname(repo), 'reviewer-comparison.md');
const short = s => s.slice(0, 7);
const rep = new Report(`Tự kiểm Bài 8 (so sánh với agent reviewer): ${repo}`);
const shaOf = name => { try { return git(repo, ['rev-parse', '--verify', '-q', `${name}^{commit}`]).trim(); } catch { return null; } };
const plain = s => (s || '').replace(/[*`]/g, '').trim();

function run() {
  if (!rep.check(isRepo(repo), 'Thư mục là một repo git', `Không thấy repo ở ${repo}. Dựng bằng: node starter/setup-repo.js`)) return;
  const commits = listCommits(repo, 'main');
  const intact = Object.entries(PR_BRANCHES).every(([n, s]) => (shaOf(n) || '').startsWith(s));
  rep.check(intact && commits.length === 2 && short(commits[1].sha) === MAIN_ANCHOR, 'main và hai nhánh PR còn nguyên: reviewer và em chỉ đọc, không sửa, không commit, không merge');
  const branch = git(repo, ['branch', '--show-current']).trim();
  const st = git(repo, ['status', '--porcelain']).trim();
  rep.check(branch === 'main' && st === '', 'Đã quay về main và thư mục sạch sau lượt của reviewer', `Đang ở "${branch}"${st ? `; còn: ${st.split('\n').slice(0, 3).join('; ')}` : ''}`);

  const md = fs.existsSync(file) ? normalize(fs.readFileSync(file, 'utf8')) : null;
  if (!rep.check(md !== null, 'Có reviewer-comparison.md cạnh thư mục laundry-api', `Không thấy ${file}.`)) return;
  const source = plain(bulletValue(md, 'Nguồn phiếu reviewer'));
  rep.check(isFilled(source), 'Đã ghi nguồn phiếu reviewer (chạy thật hay phiếu minh họa)');
  if (/chạy thật/i.test(source)) {
    rep.check(fs.existsSync(path.join(path.dirname(repo), 'reviewer-sheet.md')), 'Chạy thật thì có reviewer-sheet.md (phiếu reviewer trả về, chép nguyên văn) cạnh laundry-api');
  }
  const base = plain(bulletValue(md, 'BASE_SHA'));
  const head = plain(bulletValue(md, 'HEAD_SHA'));
  const realBase = git(repo, ['merge-base', 'main', 'pr-1-find-customer']).trim();
  const realHead = shaOf('pr-1-find-customer') || '';
  rep.check(/^[0-9a-f]{7,40}$/.test(base) && realBase.startsWith(base) && /^[0-9a-f]{7,40}$/.test(head) && realHead.startsWith(head),
    'BASE_SHA là git merge-base main pr-1-find-customer, HEAD_SHA là git rev-parse pr-1-find-customer (từ 7 ký tự)', `Đang ghi: ${base || '...'}, ${head || '...'}`);
  const table = readTable(md, 'Góp ý của reviewer');
  const rows = table ? table.rows.filter(h => rowFilled(h, 6)) : [];
  rep.check(rows.length >= 3, `Bảng có ít nhất 3 góp ý của reviewer đã điền đủ 6 cột (đang có ${rows.length})`);
  rep.check(rows.length > 0 && rows.every(h => /[\w./-]+\.js(:\d+)?/.test(h[0])), 'Mỗi góp ý ghi tệp (và dòng nếu có) mà reviewer chỉ ra');
  rep.check(rows.length > 0 && rows.every(h => hasCommand(h[2]) && /^(nhận|bác)\b/i.test(plain(h[4]))), 'Mỗi góp ý có lệnh kiểm trong dấu backtick và quyết định Nhận hoặc Bác');
  const rejected = rows.filter(h => /^bác\b/i.test(plain(h[4])));
  rep.check(rejected.length >= 1, 'Có ít nhất một góp ý bị bác bằng lệnh (mức nghiêm trọng là nhận định, không phải bằng chứng)');
  rep.check(rejected.length > 0 && rejected.every(h => /dòng\s*\d+|\.js:\d+/i.test(h[5]) && h[5].length >= 20), 'Dòng Bác nào cũng có lý do kèm dòng mã (ví dụ "dòng 19" hoặc customers.js:19)');
  rep.check(isFilled(bulletValue(md, 'Một câu rút ra')), 'Có một câu rút ra');
}

run();
process.exit(rep.print());
