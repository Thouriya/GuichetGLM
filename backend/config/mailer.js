const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: Number(process.env.SMTP_PORT) === 465, // true si port 465 (SSL), false sinon (STARTTLS)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Envoie un email ; toute erreur est loggée mais ne fait JAMAIS planter
// l'appelant (une notification qui échoue ne doit jamais bloquer l'action
// métier réelle : créer une demande, donner un avis, décider, etc.)
async function envoyerEmail({ to, subject, html }) {
  if (!to) return;
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      html,
    });

    // Avec Ethereal (compte de test), sendMail() ne délivre rien à personne
    // mais renvoie un lien pour visualiser l'email dans le navigateur.
    // Avec un vrai SMTP (Gmail, etc.), getTestMessageUrl renvoie simplement false.
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`📧 Email envoyé à ${to} — aperçu : ${previewUrl}`);
    } else {
      console.log(`📧 Email envoyé à ${to}`);
    }
  } catch (err) {
    console.error("Échec de l'envoi d'email :", err.message);
  }
}

module.exports = { envoyerEmail };
