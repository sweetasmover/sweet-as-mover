// Builds the raw email Gmail's API expects. Pure (no network), so it can be tested on its own.
export type MailMessage = { from: string; fromName: string; to: string; subject: string; text: string; html?: string; replyTo?: string };

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const body = (s: string) => b64(s).replace(/.{76}/g, "$&\r\n");
/** Header values must stay on one line, or typed text could add extra headers (such as Bcc). */
const oneLine = (s: string) => s.replace(/[\r\n\t\0]+/g, " ").trim();

/** Non-English letters (e.g. macrons) in headers are sent as encoded words of at most 75 characters. */
function headerText(value: string): string {
  const s = oneLine(value);
  if (/^[\x20-\x7e]*$/.test(s)) return s;
  const words: string[] = [];
  let chunk = "";
  for (const ch of s) {
    if (Buffer.byteLength(chunk + ch) > 42) { words.push(chunk); chunk = ""; }
    chunk += ch;
  }
  return [...words, chunk].map((w) => `=?UTF-8?B?${b64(w)}?=`).join("\r\n ");
}

export function buildMime(m: MailMessage, boundary = `sam-${crypto.randomUUID()}`): string {
  const part = (type: string, content: string) => `Content-Type: ${type}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${body(content)}`;
  const head = [
    `From: ${headerText(m.fromName)} <${oneLine(m.from)}>`, `To: ${oneLine(m.to)}`,
    ...(m.replyTo ? [`Reply-To: ${oneLine(m.replyTo)}`] : []),
    `Subject: ${headerText(m.subject)}`, "MIME-Version: 1.0",
  ].join("\r\n");
  if (!m.html) return `${head}\r\n${part("text/plain", m.text)}`;
  return `${head}\r\nContent-Type: multipart/alternative; boundary="${boundary}"\r\n\r\n--${boundary}\r\n${part("text/plain", m.text)}\r\n--${boundary}\r\n${part("text/html", m.html)}\r\n--${boundary}--`;
}
