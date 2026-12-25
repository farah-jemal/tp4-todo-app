const APP_URL = process.env.FRONTEND_URL || "https://farah-jemal.github.io/tp4-todo-app/";

function escapeHtml(text) {
    return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function formatDeadline(dateValue) {
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) {
        return "Non définie";
    }
    return date.toLocaleDateString("fr-FR", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

function isMailerConfigured() {
    return Boolean(
        process.env.GOOGLE_SCRIPT_MAILER_URL ||
        process.env.RESEND_API_KEY ||
        process.env.BREVO_API_KEY
    );
}

function getMailerMode() {
    if (process.env.GOOGLE_SCRIPT_MAILER_URL) return "google-script";
    if (process.env.RESEND_API_KEY) return "resend";
    if (process.env.BREVO_API_KEY) return "brevo";
    return "preview";
}

function buildDeadlineEmailHtml({ recipientName, items, badgeLabel }) {
    const rowsHtml = items
        .map(({ todo, urgencyLabel, badgeColor }) => {
            return `
            <tr>
              <td style="padding:14px 16px;border-radius:14px;background:#1a1533;border:1px solid rgba(255,255,255,0.12);margin-bottom:10px;display:block;">
                <div style="margin-bottom:6px;">
                  <span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;background:${badgeColor};color:#ffffff;text-transform:uppercase;letter-spacing:0.05em;">
                    ${escapeHtml(urgencyLabel)}
                  </span>
                </div>
                <div style="font-size:17px;font-weight:700;color:#ffffff;margin-bottom:4px;">
                  ${escapeHtml(todo.name)}
                </div>
                <div style="font-size:13px;color:#cbd5e1;margin-bottom:6px;">
                  ${escapeHtml(todo.description)}
                </div>
                <div style="font-size:12px;color:#f9a8d4;">
                  Échéance : ${escapeHtml(formatDeadline(todo.end_date))}
                </div>
              </td>
            </tr>`;
        })
        .join("");

    return `
    <!DOCTYPE html>
    <html lang="fr">
    <body style="margin:0;padding:24px;background:#0c091a;font-family:'Segoe UI',Arial,sans-serif;color:#f8fafc;">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;background:#141026;border-radius:22px;border:1px solid rgba(255,255,255,0.14);overflow:hidden;">
        <tr>
          <td style="padding:24px 28px;background:linear-gradient(120deg,#be185d,#7c3aed);">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.82);margin-bottom:6px;">
              My Todo List · ${escapeHtml(badgeLabel)}
            </div>
            <h1 style="margin:0;font-size:22px;color:#ffffff;">Rappel d'échéance proche ⏰</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 28px;">
            <p style="margin:0 0 18px;font-size:15px;color:#e2e8f0;line-height:1.5;">
              Bonjour <strong>${escapeHtml(recipientName || "Utilisateur")}</strong>,<br/>
              Voici les tâches qui approchent de leur date limite :
            </p>
            <table width="100%" cellpadding="0" cellspacing="0">
              ${rowsHtml}
            </table>
            <div style="text-align:center;margin-top:24px;">
              <a href="${APP_URL}" style="display:inline-block;padding:12px 26px;border-radius:12px;background:linear-gradient(135deg,#ec4899,#8b5cf6);color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">
                Ouvrir My Todo List
              </a>
            </div>
          </td>
        </tr>
      </table>
    </body>
    </html>`;
}

async function sendViaGoogleAppsScript({ toEmail, subject, htmlContent }) {
    const webhookUrl = process.env.GOOGLE_SCRIPT_MAILER_URL;
    const secret = process.env.GOOGLE_SCRIPT_SECRET || "tp4-mail-secret-2026";

    const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        redirect: "follow",
        body: JSON.stringify({
            secret,
            to: toEmail,
            subject,
            html: htmlContent,
            senderName: process.env.SENDER_NAME || "My Todo List"
        })
    });

    const text = await response.text();
    let parsed = null;
    try {
        parsed = JSON.parse(text);
    } catch {
        parsed = null;
    }

    if (!response.ok || !parsed || parsed.ok !== true) {
        let reason = parsed && parsed.error ? parsed.error : "";
        if (!reason) {
            if (text.includes("ServiceLogin") || text.includes("accounts.google.com")) {
                reason = "Google Apps Script demande une connexion : vérifiez que « Qui a accès » est bien réglé sur « Tout le monde » et redéployez.";
            } else if (text.includes("doPost")) {
                reason = "Fonction doPost introuvable : sauvegardez Code.gs (Ctrl+S) puis faites Nouveau déploiement sur Google Apps Script.";
            } else {
                reason = `Réponse inattendue de Google Apps Script (HTTP ${response.status}). Vérifiez le déploiement Web App.`;
            }
        }
        throw new Error(reason);
    }

    return {
        sent: true,
        mode: "google-script",
        messageId: "gas-" + Date.now()
    };
}

async function sendViaResend({ toEmail, subject, htmlContent }) {
    const apiKey = process.env.RESEND_API_KEY;
    const fromAddress = process.env.RESEND_FROM || "My Todo List <onboarding@resend.dev>";

    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from: fromAddress,
            to: [toEmail],
            subject,
            html: htmlContent
        })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || `Resend API error (${response.status})`);
    }

    return {
        sent: true,
        mode: "resend",
        messageId: data.id || null
    };
}

async function sendViaBrevo({ toEmail, toName, subject, htmlContent }) {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.SENDER_EMAIL || "farahjmal45@gmail.com";
    const senderName = process.env.SENDER_NAME || "My Todo List";

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "accept": "application/json",
            "api-key": apiKey,
            "content-type": "application/json"
        },
        body: JSON.stringify({
            sender: { name: senderName, email: senderEmail },
            to: [{ email: toEmail, name: toName || toEmail }],
            subject,
            htmlContent
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Brevo API error (${response.status}): ${errorText}`);
    }

    const result = await response.json();
    return {
        sent: true,
        mode: "brevo",
        messageId: result.messageId || null
    };
}

async function sendNotificationEmail({ toEmail, toName, subject, htmlContent }) {
    if (process.env.GOOGLE_SCRIPT_MAILER_URL) {
        return sendViaGoogleAppsScript({ toEmail, subject, htmlContent });
    }
    if (process.env.RESEND_API_KEY) {
        return sendViaResend({ toEmail, subject, htmlContent });
    }
    if (process.env.BREVO_API_KEY) {
        return sendViaBrevo({ toEmail, toName, subject, htmlContent });
    }

    console.log(`[MAIL PREVIEW] To: ${toEmail} | Subject: ${subject}`);
    return {
        sent: false,
        mode: "preview",
        message: "GOOGLE_SCRIPT_MAILER_URL ou RESEND_API_KEY non configurée sur le serveur."
    };
}

module.exports = {
    isMailerConfigured,
    getMailerMode,
    buildDeadlineEmailHtml,
    sendNotificationEmail
};
