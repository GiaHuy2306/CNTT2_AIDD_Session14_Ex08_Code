// Kiểm máy của bạn đã sẵn sàng làm BTVN Session 14 chưa.  Chạy:  node check-environment.js
const { spawnSync } = require('node:child_process');

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32' });
  return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}`.trim() };
}

let failed = 0;
function report(ok, task, hint) {
  console.log(`${ok ? 'ĐẠT ' : 'HỎNG'} ${task}`);
  if (!ok) { failed += 1; console.log(`     -> ${hint}`); }
}

const [major, minor] = process.versions.node.split('.').map(Number);
report(major > 22 || (major === 22 && minor >= 5), `Node từ 22.5 trở lên, có node:sqlite (đang là ${process.versions.node})`,
  'Cài Node 22 bản mới từ nodejs.org rồi mở lại terminal (xem SETUP.md).');
let sqliteOk = false;
try { require('node:sqlite'); sqliteOk = true; } catch { /* Node cũ */ }
report(sqliteOk, 'Node có module node:sqlite (repo laundry-api cần)', 'Cài Node 22.5 trở lên.');

const git = run('git', ['--version']);
report(git.ok, `Có Git (${git.out || 'không thấy'})`, 'Cài Git từ git-scm.com rồi mở lại terminal (xem SETUP.md).');
if (git.ok) {
  const name = run('git', ['config', 'user.name']);
  const mail = run('git', ['config', 'user.email']);
  report(name.ok && name.out !== '', 'Git đã có tên (user.name)', 'Chạy: git config --global user.name "Họ và tên của bạn"');
  report(mail.ok && mail.out !== '', 'Git đã có email (user.email)', 'Chạy: git config --global user.email "email-cua-ban@example.com"');
}

// Python chỉ cần cho Bài 7 (công cụ tự kiểm check.py); thiếu thì vẫn làm được các bài khác.
const py = ['python', 'python3', 'py'].map(c => [c, run(c, ['--version'])]).find(([, r]) => r.ok && /Python 3\.(1\d|[2-9]\d)/.test(r.out));
console.log(py ? `ĐẠT  Có Python từ 3.10 (${py[1].out}, lệnh "${py[0]}") cho Bài 7` : 'LƯU Ý Không thấy Python từ 3.10: chỉ Bài 7 cần (python check.py). Các bài khác vẫn làm được.');

console.log(failed === 0 ? '\nMáy đã sẵn sàng.' : `\nCòn ${failed} mục cần xử lý trước khi làm bài.`);
console.log('Antigravity cần cài và đăng nhập riêng (chỉ Bài 6 và Bài 8 dùng tới); công cụ này không kiểm được.');
process.exit(failed === 0 ? 0 : 1);
