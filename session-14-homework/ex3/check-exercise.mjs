// Tự kiểm Bài 3 (tái hiện, sửa đúng gốc, chống quay lại) trên repo laundry-api và tệp debug-log.md.
// Dùng (đứng trong thư mục ex3):  node check-exercise.mjs laundry-api
// Công cụ đọc lịch sử commit, lấy từng commit ra thư mục tạm và chạy test ở đó; không sửa repo của bạn.
// Máy không biết bản sửa của bạn có đúng gốc không: việc đó giảng viên chấm.
import fs from 'node:fs';
import path from 'node:path';
import {
  Report, isRepo, readHistory, BASE_TITLES, MAIN_ANCHOR, EXISTING_TESTS, readFileAt, isTestFile, testsIn, extractCommit,
  runTests, redReason, summary, isGreen, lineCounts, changedFiles, git, cleanTemp, readTable, rowFilled, hasCommand, isFilled, normalize,
} from './check.mjs';

const repo = path.resolve(process.argv[2] || 'laundry-api');
const logFile = path.join(path.dirname(repo), 'debug-log.md');
const short = s => s.slice(0, 7);
const rep = new Report(`Tự kiểm Bài 3 (tái hiện, sửa, chống quay lại): ${repo}`);

function run() {
  if (!rep.check(isRepo(repo), 'Thư mục là một repo git', `Không thấy repo ở ${repo}. Dựng bằng: node starter/setup-repo.js`)) return;
  const { commit, anchor, after } = readHistory(repo);
  rep.check(anchor && commit[0].title === BASE_TITLES[0] && short(anchor.sha) === MAIN_ANCHOR,
    `Hai commit đầu của main còn nguyên (mốc ${MAIN_ANCHOR})`, 'Không sửa lịch sử cũ; dựng lại bằng node starter/setup-repo.js --name <tên khác>.');
  if (!anchor) return;
  const head = commit.at(-1).sha;
  const odd = after.filter(c => !['reproduce', 'fix'].includes(c.kind));
  rep.check(odd.length === 0, 'Sau mốc chỉ có commit "Tái hiện: ..." và "Sửa lỗi: ..."', `Commit lạ: ${odd.map(c => `${short(c.sha)} "${c.title}"`).join('; ')}`);
  const forbidden = changedFiles(repo, anchor.sha, head).filter(t => /^(data|scripts)\//.test(t) || ['package.json', 'AGENTS.md', '.gitignore', '.env.example', ...EXISTING_TESTS].includes(t));
  rep.check(forbidden.length === 0, 'Không đổi data/, scripts/, package.json, AGENTS.md, test có sẵn', `Đã đổi: ${forbidden.join(', ')}`);
  const st = git(repo, ['status', '--porcelain']).trim();
  rep.check(st === '', '`git status` sạch, mọi thay đổi đã commit', `Còn: ${st.split('\n').slice(0, 4).join('; ')}`);

  const iRepro = after.findIndex(c => c.kind === 'reproduce');
  const iFix = after.findIndex((c, i) => c.kind === 'fix' && iRepro !== -1 && i > iRepro);
  const cRepro = after[iRepro];
  const cFix = after[iFix];
  const reproFiles = cRepro ? cRepro.added.filter(isTestFile) : [];
  const reproTests = reproFiles.flatMap(t => testsIn(readFileAt(repo, cRepro.sha, t) || ''));
  rep.check(cRepro && reproFiles.length > 0 && cRepro.changed.every(t => cRepro.added.includes(t) && isTestFile(t)) && reproTests.length > 0 && reproTests.every(x => x.hasAssert),
    `Commit "Tái hiện ..." chỉ thêm tệp test mới trong test/, test nào cũng có assert (đang có ${reproTests.length} test)`,
    !cRepro ? 'Chưa có commit "Tái hiện: ...".' : `Commit Tái hiện đổi: ${cRepro.changed.join(', ')}`);
  if (cRepro && reproFiles.length) {
    const red = runTests(extractCommit(repo, cRepro.sha), reproFiles);
    const reason = redReason(red.output);
    rep.check(red.failed > 0 && reason.right, `Test tái hiện đỏ trên chính commit Tái hiện, đỏ đúng lý do (${summary(red)}${red.failed ? `; ${reason.line}` : ''})`,
      red.failed ? `Đỏ vì ${reason.explain}: sửa tệp test.` : 'Test xanh ngay trên mã lỗi: chưa dùng đúng đầu vào gây lỗi, hoặc đã sửa mã trước khi commit test.');
    rep.write(`Tái hiện ${short(cRepro.sha)}: ${reproFiles.join(', ')}; ${summary(red)}`);
  } else rep.check(false, 'Test tái hiện đỏ trên chính commit Tái hiện, đỏ đúng lý do', 'Chưa có commit Tái hiện.');
  if (cFix) {
    const src = cFix.changed.filter(t => t.startsWith('src/'));
    const counts = lineCounts(repo, cFix.parents[0], cFix.sha, ...src);
    const added = counts.reduce((s, x) => s + x.added, 0);
    const removed = counts.reduce((s, x) => s + x.removed, 0);
    rep.check(src.length === 1 && cFix.changed.length === 1 && added <= 3 && removed <= 3,
      `Commit "Sửa lỗi ..." sau Tái hiện đổi đúng một tệp trong src/, không quá 3 dòng thêm, 3 dòng bớt (${cFix.changed.join(', ')}: +${added} -${removed})`,
      'Sửa đúng gốc chỉ vài dòng; không sửa test, không dọn tiện tay.');
    const dir = extractCommit(repo, cFix.sha);
    const green = reproFiles.length ? runTests(dir, reproFiles) : null;
    const all = runTests(dir);
    rep.check(green && isGreen(green) && isGreen(all), `Trên commit Sửa lỗi: test tái hiện xanh và npm test xanh (${green ? summary(green) : '-'}; npm test ${summary(all)})`);
    rep.write(`Sửa lỗi ${short(cFix.sha)}: đổi ${cFix.changed.join(', ')}`);
  } else {
    rep.check(false, 'Commit "Sửa lỗi ..." sau Tái hiện đổi đúng một tệp trong src/, không quá 3 dòng', 'Chưa có commit "Sửa lỗi: ..." sau commit Tái hiện.');
    rep.check(false, 'Trên commit Sửa lỗi: test tái hiện xanh và npm test xanh', 'Chưa có commit Sửa lỗi.');
  }

  // Nhật ký (ngoài repo, cạnh thư mục laundry-api)
  const md = fs.existsSync(logFile) ? normalize(fs.readFileSync(logFile, 'utf8')) : null;
  const table = md ? readTable(md, 'Bước', 'Việc đã làm') : null;
  const rows = table ? table.rows.filter(h => rowFilled(h, 4)) : [];
  rep.check(rows.length >= 4 && rows.every(h => hasCommand(h[2])), `debug-log.md: bảng đủ bốn bước, mỗi bước có lệnh trong dấu backtick và kết quả (đang có ${rows.length} dòng)`,
    md === null ? `Không thấy ${logFile}.` : '');
  const step4 = rows.find(h => /^4/.test(h[0]));
  rep.check(step4 && /stash|restore|checkout/.test(step4[2]) && /fail\s*[1-9]|đỏ/i.test(step4[3]) && /fail\s*0|xanh/i.test(step4[3]),
    'Bước 4 ghi lệnh cất bản sửa (git stash hoặc tương tự) và cả hai kết quả: cất thì đỏ, lấy lại thì xanh');
  const guess = md ? ((/^- Lời đoán[^\n]*?:\s*(.*)$/m.exec(md.replace(/\([^)\n]*\)/g, '')) || [])[1] || '') : '';
  rep.check(isFilled(guess) && /(đúng|sai)/i.test(guess), 'debug-log.md: dòng "Lời đoán ..." ghi đúng hay sai và lệnh cho thấy');
}

try { run(); } finally { cleanTemp(); }
process.exit(rep.print());
