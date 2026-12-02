// One-off: apply the KVKK sanitizer to already-saved samples (same regexes as lib/extract.ts sanitizeDump/stripPII).
import { readdirSync, readFileSync, writeFileSync } from "fs";
const dir = process.argv[2];
const strip = (s) => s
  .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[e-posta]")
  .replace(/(\+?90[\s-]?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/g, "[telefon]")
  .replace(/@[A-Za-z0-9_.]{3,}/g, "[kullanıcı]")
  .replace(/\b[A-ZÇĞİÖŞÜ][a-zçğıöşü]?\*{2,}(\s+[A-ZÇĞİÖŞÜ][a-zçğıöşü]?\*{2,})*/g, "[müşteri]");
const re = /"(author|authorName|userFullName|userName|username|nickname|nickName|reviewer|reviewerName|customerName|displayName|fullName|firstName|lastName|profileUrl|profileImage|avatar|userImage|userId)"\s*:\s*("(?:[^"\\]|\\.)*"|\{[^{}]*\}|\d+)/g;
let n = 0;
for (const f of readdirSync(dir)) {
  const p = `${dir}/${f}`;
  const b = readFileSync(p, "utf8");
  const out = strip(b.replace(re, '"$1":"[gizlendi]"'));
  if (out !== b) { writeFileSync(p, out); n++; }
}
console.log(`sanitized ${n} files`);
