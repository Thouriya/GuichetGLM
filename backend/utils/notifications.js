const UserModel = require("../models/userModel");
const { envoyerEmail } = require("../config/mailer");

// 1) Nouvelle demande soumise -> notifie tous les admins actifs
async function notifierNouvelleDemande(demande) {
  const users = await UserModel.findAll();
  const admins = users.filter((u) => u.role === "admin" && u.actif);

  await Promise.all(
    admins.map((admin) =>
      envoyerEmail({
        to: admin.email,
        subject: `Nouvelle demande à examiner : #${demande.id}`,
        html: `
          <p>Bonjour ${admin.nom},</p>
          <p>Une nouvelle demande a été soumise et attend d'être assignée :</p>
          <ul>
            <li><strong>Titre :</strong> ${demande.titre}</li>
            <li><strong>Type :</strong> ${demande.type_construction}</li>
          </ul>
          <p>Connectez-vous au tableau de bord admin pour l'assigner à un fonctionnaire.</p>
        `,
      })
    )
  );
}

// 2) Un fonctionnaire donne son avis -> notifie tous les admins actifs
async function notifierAvisAuxAdmins(demande, avis, fonctionnaireNom) {
  const users = await UserModel.findAll();
  const admins = users.filter((u) => u.role === "admin" && u.actif);
  const label = avis.recommandation === "favorable" ? "Favorable" : "Défavorable";

  await Promise.all(
    admins.map((admin) =>
      envoyerEmail({
        to: admin.email,
        subject: `Nouvel avis rendu sur la demande #${demande.id}`,
        html: `
          <p>Bonjour ${admin.nom},</p>
          <p><strong>${fonctionnaireNom}</strong> a rendu son avis sur la demande <strong>« ${demande.titre} »</strong> (demandeur : ${demande.demandeur_nom}) :</p>
          <p style="font-size:1.1em;"><strong>Avis : ${label}</strong></p>
          ${avis.commentaire ? `<p><em>${avis.commentaire}</em></p>` : ""}
          <p>Connectez-vous au tableau de bord admin pour consulter tous les avis et, le cas échéant, rendre la décision finale.</p>
        `,
      })
    )
  );
}

// 3) L'admin assigne la demande à un ou plusieurs fonctionnaires -> notifie ces fonctionnaires
async function notifierAssignation(demande, fonctionnaires) {
  await Promise.all(
    fonctionnaires.map((f) =>
      envoyerEmail({
        to: f.email,
        subject: `Une demande vous a été assignée : #${demande.id}`,
        html: `
          <p>Bonjour ${f.nom},</p>
          <p>L'administration vous a assigné une demande à examiner :</p>
          <ul>
            <li><strong>Titre :</strong> ${demande.titre}</li>
            <li><strong>Type :</strong> ${demande.type_construction}</li>
            <li><strong>Demandeur :</strong> ${demande.demandeur_nom}</li>
          </ul>
          <p>Connectez-vous à votre espace fonctionnaire pour rendre votre avis.</p>
        `,
      })
    )
  );
}

// 4) L'admin rend la décision finale -> notifie le demandeur
async function notifierDecision(demande, decision) {
  const texte = decision.decision === "validee" ? "VALIDÉE" : "REJETÉE";
  const couleur = decision.decision === "validee" ? "#2e7d32" : "#c62828";

  await envoyerEmail({
    to: demande.demandeur_email,
    subject: `Décision finale sur votre demande #${demande.id} : ${texte}`,
    html: `
      <p>Bonjour ${demande.demandeur_nom},</p>
      <p>La décision finale a été rendue sur votre demande <strong>« ${demande.titre} »</strong> :</p>
      <p style="font-size:1.2em;"><strong style="color:${couleur};">${texte}</strong></p>
      ${decision.commentaire ? `<p><em>${decision.commentaire}</em></p>` : ""}
      <p>Vous pouvez télécharger le dossier complet depuis votre tableau de bord.</p>
    `,
  });
}

module.exports = {
  notifierNouvelleDemande,
  notifierAvisAuxAdmins,
  notifierAssignation,
  notifierDecision,
};
