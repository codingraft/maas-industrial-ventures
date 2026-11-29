import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createServer as createNetServer } from "node:net";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

function startMockSmtpServer() {
  const received = [];
  const server = createNetServer((socket) => {
    socket.setEncoding("utf8");
    socket.write("220 mock-smtp.local ESMTP ready\r\n");

    let buffer = "";
    let inData = false;
    let dataBuffer = "";
    let mailFrom = "";
    let rcptTo = [];
    let awaitingAuth = null;

    socket.on("data", (chunk) => {
      buffer += chunk;

      while (buffer.length > 0) {
        if (inData) {
          dataBuffer += buffer;
          buffer = "";
          const endIdx = dataBuffer.indexOf("\r\n.\r\n");
          if (endIdx !== -1) {
            const fullBody = dataBuffer.slice(0, endIdx);
            const remainder = dataBuffer.slice(endIdx + 5);
            received.push({ mailFrom, rcptTo: [...rcptTo], raw: fullBody });
            inData = false;
            dataBuffer = "";
            mailFrom = "";
            rcptTo = [];
            buffer = remainder;
            socket.write("250 2.0.0 Ok: queued\r\n");
            continue;
          }
          break;
        }

        const lineIdx = buffer.indexOf("\r\n");
        if (lineIdx === -1) break;
        const line = buffer.slice(0, lineIdx);
        buffer = buffer.slice(lineIdx + 2);
        const upper = line.toUpperCase();

        if (awaitingAuth === "user") {
          awaitingAuth = "pass";
          socket.write("334 UGFzc3dvcmQ6\r\n");
        } else if (awaitingAuth === "pass") {
          awaitingAuth = null;
          socket.write("235 2.7.0 Authentication successful\r\n");
        } else if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
          socket.write("250-mock-smtp.local\r\n250-AUTH PLAIN LOGIN\r\n250 SIZE 10485760\r\n");
        } else if (upper === "AUTH PLAIN") {
          awaitingAuth = "pass";
          socket.write("334 \r\n");
        } else if (upper.startsWith("AUTH PLAIN ")) {
          socket.write("235 2.7.0 Authentication successful\r\n");
        } else if (upper.startsWith("AUTH LOGIN")) {
          awaitingAuth = "user";
          socket.write("334 VXNlcm5hbWU6\r\n");
        } else if (upper.startsWith("MAIL FROM:")) {
          mailFrom = line.slice(10).trim();
          socket.write("250 2.1.0 Ok\r\n");
        } else if (upper.startsWith("RCPT TO:")) {
          rcptTo.push(line.slice(8).trim());
          socket.write("250 2.1.5 Ok\r\n");
        } else if (upper === "DATA") {
          inData = true;
          dataBuffer = "";
          socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
        } else if (upper === "NOOP") {
          socket.write("250 Ok\r\n");
        } else if (upper === "RSET") {
          mailFrom = "";
          rcptTo = [];
          socket.write("250 Ok\r\n");
        } else if (upper === "QUIT") {
          socket.write("221 Bye\r\n");
          socket.end();
        } else {
          socket.write("250 Ok\r\n");
        }
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({
        port: address.port,
        received,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

async function getUnusedPort() {
  const listener = createNetServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  return port;
}

async function fixture(t, overrides = {}) {
  const directory = await mkdtemp(path.join(tmpdir(), "maas-smtp-test-"));
  const port = await getUnusedPort();
  const password = randomUUID();
  const server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)],
    {
      windowsHide: true,
      stdio: "ignore",
      env: {
        ...process.env,
        NODE_ENV: "production",
        MONGODB_URI: " ",
        SQLITE_DATA_DIR: directory,
        ADMIN_USERNAME: "fixture",
        ADMIN_PASSWORD: password,
        ADMIN_SECRET: randomUUID(),
        ENQUIRY_WEBHOOK_URL: " ",
        SMTP_HOST: "",
        SMTP_TO: "",
        VERCEL: "",
        AWS_LAMBDA_FUNCTION_NAME: "",
        ...overrides,
      },
    }
  );

  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const closed = once(server, "exit");
      server.kill();
      await closed;
    }
    await rm(directory, { recursive: true, force: true });
  });

  const request = (route, options) => fetch("http://127.0.0.1:" + port + route, options);
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if ((await request("/api/admin/settings")).status === 401) break;
    } catch {}
    await delay(100);
  }
  const post = (route, data, cookie = "") =>
    request(route, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify(data),
    });

  return { request, post, password };
}

test("SMTP lead alerts: graceful skip without SMTP, encrypted storage, async mail dispatch, and failure retry", async (t) => {
  const smtpServer = await startMockSmtpServer();
  t.after(() => smtpServer.close());

  const { request, post, password } = await fixture(t);

  // 1. Auth guards on SMTP and resend routes
  assert.equal((await request("/api/admin/smtp")).status, 401);
  assert.equal((await post("/api/admin/smtp/test", {})).status, 401);
  assert.equal((await post("/api/admin/leads/1/resend", {})).status, 401);

  const login = await post("/api/admin/login", { username: "fixture", password });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const adminHeaders = { cookie, "Content-Type": "application/json" };

  // 2. No SMTP configured -> enquiry still saves cleanly with email_status="skipped"
  const skipEnquiry = await post("/api/enquiry", {
    name: "No SMTP Buyer",
    phone: "9876543210",
    email: "nosmtp@example.invalid",
    project: "Gayatri Industrial Park",
    requirement: "Industrial Plot",
    consent: true,
  });
  assert.equal(skipEnquiry.status, 200);
  assert.equal(smtpServer.received.length, 0);

  let leadsRes = await (await request("/api/admin/leads", { headers: { cookie } })).json();
  assert.equal(leadsRes.leads[0].name, "No SMTP Buyer");
  assert.equal(leadsRes.leads[0].email_status, "skipped");

  // 3. Configure SMTP via Admin API and ensure password is never exposed
  const secretPass = "super-secret-smtp-" + randomUUID();
  const putRes = await request("/api/admin/smtp", {
    method: "PUT",
    headers: adminHeaders,
    body: JSON.stringify({
      enabled: true,
      host: "127.0.0.1",
      port: smtpServer.port,
      secure: false,
      username: "alerts@maas.local",
      password: secretPass,
      fromName: "MAAS Desk",
      fromEmail: "alerts@maas.local",
      toEmails: ["sales@maas.local", "director@maas.local"],
      ccEmails: [],
      replyToEnquirer: true,
      sendAutoAck: false,
      subjectPrefix: "[Lead Test]",
    }),
  });
  assert.equal(putRes.status, 200);
  const putJson = await putRes.json();
  assert.equal(putJson.config.hasPassword, true);
  assert.equal(putJson.config.password, undefined);
  assert.equal(putJson.config.passwordEncrypted, undefined);

  const getSmtp = await (await request("/api/admin/smtp", { headers: { cookie } })).json();
  assert.equal(getSmtp.config.enabled, true);
  assert.equal(getSmtp.config.hasPassword, true);
  assert.ok(!JSON.stringify(getSmtp).includes(secretPass));

  // Verify public pages and public settings NEVER contain SMTP config or secrets
  const publicSettingsText = await (await request("/api/admin/settings", { headers: { cookie } })).text();
  assert.ok(!publicSettingsText.includes("smtp_config"));
  assert.ok(!publicSettingsText.includes(secretPass));
  const homeHtml = await (await request("/")).text();
  assert.ok(!homeHtml.includes("alerts@maas.local"));
  assert.ok(!homeHtml.includes(secretPass));

  // 4. Test SMTP verification endpoint
  const testMailRes = await post("/api/admin/smtp/test", { targetEmail: "verify@maas.local" }, cookie);
  const testMailBody = await testMailRes.text();
  assert.equal(testMailRes.status, 200, testMailBody);
  assert.equal(smtpServer.received.length, 1);
  assert.ok(smtpServer.received[0].rcptTo.some((r) => r.includes("verify@maas.local")));

  // 5. Submit live enquiry with active SMTP -> saves lead + delivers email asynchronously via after()
  const activeEnquiry = await post("/api/enquiry", {
    name: "Active Buyer",
    phone: "9988776655",
    email: "buyer@factory.invalid",
    project: "Shri Balaji Industrial Park",
    requirement: "10000 Sq Ft Plot",
    message: "Need corner plot near NH-24.",
    consent: true,
  });
  assert.equal(activeEnquiry.status, 200);

  // Poll briefly for Next.js after() delivery to complete
  for (let i = 0; i < 40 && smtpServer.received.length < 2; i++) {
    await delay(100);
  }
  assert.equal(smtpServer.received.length, 2);
  const delivered = smtpServer.received[1];
  assert.ok(delivered.raw.includes("Active Buyer"));
  assert.ok(delivered.raw.includes("Shri Balaji Industrial Park"));
  assert.ok(delivered.raw.includes("Reply-To:"));
  assert.ok(delivered.raw.includes("buyer@factory.invalid"));

  // Poll briefly for email_status DB update
  let activeLead;
  for (let i = 0; i < 30; i++) {
    leadsRes = await (await request("/api/admin/leads", { headers: { cookie } })).json();
    activeLead = leadsRes.leads.find((l) => l.name === "Active Buyer");
    if (activeLead?.email_status === "sent") break;
    await delay(100);
  }
  assert.equal(activeLead.email_status, "sent");

  // 6. Unreachable SMTP server still saves lead cleanly and logs failed delivery, recoverable via /resend
  const deadPort = await getUnusedPort();
  const deadPut = await request("/api/admin/smtp", {
    method: "PUT",
    headers: adminHeaders,
    body: JSON.stringify({
      enabled: true,
      host: "127.0.0.1",
      port: deadPort,
      secure: false,
      username: "alerts@maas.local",
      // Leave password blank -> must preserve existing encrypted secret!
      fromName: "MAAS Desk",
      fromEmail: "alerts@maas.local",
      toEmails: ["sales@maas.local"],
      ccEmails: [],
      replyToEnquirer: true,
      sendAutoAck: false,
      subjectPrefix: "[Lead Test]",
    }),
  });
  assert.equal(deadPut.status, 200);
  assert.equal((await deadPut.json()).config.hasPassword, true);

  const failEnquiry = await post("/api/enquiry", {
    name: "Resilient Buyer",
    phone: "9123456789",
    email: "resilient@factory.invalid",
    consent: true,
  });
  assert.equal(failEnquiry.status, 200);
  const { leadId: failedLeadId } = await failEnquiry.json();

  let failedLead;
  for (let i = 0; i < 60; i++) {
    leadsRes = await (await request("/api/admin/leads", { headers: { cookie } })).json();
    failedLead = leadsRes.leads.find((l) => String(l.id) === String(failedLeadId));
    if (failedLead?.email_status === "failed") break;
    await delay(100);
  }
  assert.equal(failedLead.email_status, "failed");
  assert.ok(failedLead.email_error.length > 0);

  // Restore live mock SMTP server & trigger Admin Resend
  await request("/api/admin/smtp", {
    method: "PUT",
    headers: adminHeaders,
    body: JSON.stringify({
      enabled: true,
      host: "127.0.0.1",
      port: smtpServer.port,
      secure: false,
      username: "alerts@maas.local",
      fromName: "MAAS Desk",
      fromEmail: "alerts@maas.local",
      toEmails: ["sales@maas.local"],
      ccEmails: [],
      replyToEnquirer: true,
      sendAutoAck: false,
      subjectPrefix: "[Lead Test]",
    }),
  });

  const resendRes = await post(`/api/admin/leads/${failedLeadId}/resend`, {}, cookie);
  assert.equal(resendRes.status, 200);
  assert.equal((await resendRes.json()).email_status, "sent");
  assert.equal(smtpServer.received.length, 3);
});
