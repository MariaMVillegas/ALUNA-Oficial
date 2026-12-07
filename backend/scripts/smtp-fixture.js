import { createServer } from "node:net";
import { createInterface } from "node:readline";
import { once } from "node:events";

// Buzón de integración local. Nunca imprime el contenido de los mensajes.
export async function startTestMailbox() {
  const inbox = new Map();
  const rejected = new Set();
  const server = createServer(socket => {
    const lines = createInterface({ input: socket, crlfDelay: Infinity });
    let recipient = "";
    let data = null;
    socket.write("220 localhost SMTP\r\n");
    lines.on("line", line => {
      if (data && line === ".") {
        const body = data.join("\n").replace(/=\n/g, "").replace(/=3D/g, "=");
        inbox.set(recipient, {
          code: body.match(/<strong>(\d{6})<\/strong>/)?.[1],
          invitation: body.match(/#activate=([a-f0-9]{64})/)?.[1],
        });
        data = null;
        socket.write("250 Accepted\r\n");
      } else if (data) data.push(line);
      else if (/^EHLO |^HELO |^MAIL FROM:/i.test(line)) socket.write("250 localhost\r\n");
      else if (/^RCPT TO:/i.test(line)) {
        recipient = line.match(/<([^>]+)>/)?.[1];
        socket.write(rejected.has(recipient) ? "550 Rejected\r\n" : "250 Recipient OK\r\n");
      } else if (line === "DATA") {
        data = [];
        socket.write("354 End with a dot\r\n");
      } else if (line === "QUIT") socket.end("221 Bye\r\n");
      else socket.write("250 OK\r\n");
    });
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  Object.assign(process.env, {
    SMTP_HOST: "127.0.0.1", SMTP_PORT: String(server.address().port), SMTP_SECURE: "false",
    SMTP_FROM: "ALUNA <test@aluna.test>", SMTP_USER: "", SMTP_PASS: "", SMTP_PASSWORD: "",
    EMAIL_OTP_SECRET: "clave-exclusiva-del-buzon-local-de-integracion",
    EMAIL_OTP_EXPIRATION_MINUTES: "10", EMAIL_OTP_MAX_ATTEMPTS: "5", EMAIL_OTP_RESEND_SECONDS: "60",
    FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:3003",
  });
  return {
    get: email => inbox.get(email),
    reject: email => rejected.add(email),
    accept: email => rejected.delete(email),
    close: () => new Promise(resolve => server.close(resolve)),
  };
}
