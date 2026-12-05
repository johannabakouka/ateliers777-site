const nodemailer = require('nodemailer');

const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  if (b.website) return res.status(200).json({ ok: true }); // honeypot: bots
  const name = String(b.name || '').trim().slice(0, 120);
  const email = String(b.email || '').trim().slice(0, 160);
  const type = String(b.type || '').trim().slice(0, 80);
  const date = String(b.date || '').trim().slice(0, 60);
  const message = String(b.message || '').trim().slice(0, 5000);
  if (!name || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Champs manquants' });
  if (!process.env.SMTP_PASS) return res.status(500).json({ error: 'SMTP non configuré' });

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.mail.ovh.net',
    port: Number(process.env.SMTP_PORT || 465),
    secure: true,
    auth: { user: process.env.SMTP_USER || 'contact@ateliers777.com', pass: process.env.SMTP_PASS },
  });
  const to = process.env.CONTACT_TO || 'contact@ateliers777.com';
  const text = `Nouveau message depuis ateliers777.com\n\nNom : ${name}\nEmail : ${email}\nType de projet : ${type}\nDate envisagée : ${date}\n\n${message}`;
  const html = `<h2 style="font-family:Arial">Nouveau message · ateliers777.com</h2>
<p style="font-family:Arial"><b>Nom :</b> ${esc(name)}<br><b>Email :</b> ${esc(email)}<br><b>Type de projet :</b> ${esc(type)}<br><b>Date envisagée :</b> ${esc(date)}</p>
<p style="font-family:Arial;white-space:pre-wrap">${esc(message)}</p>`;
  try {
    await transporter.sendMail({
      from: `"Site Ateliers 777" <${process.env.SMTP_USER || 'contact@ateliers777.com'}>`,
      to, replyTo: `"${name.replace(/"/g, '')}" <${email}>`,
      subject: `Nouveau projet · ${type || 'Contact'} · ${name}`,
      text, html,
    });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('sendMail failed', e && e.message);
    return res.status(502).json({ error: 'Envoi impossible' });
  }
};
