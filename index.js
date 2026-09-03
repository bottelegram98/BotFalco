require('dotenv').config();
const http = require('http');
const { Telegraf, session, Scenes, Markup } = require('telegraf');

// Chargement des variables d'environnement
const token = process.env.BOT_TOKEN;
const adminId = process.env.ADMIN_ID;
const paypalAddress = process.env.PAYPAL_ADDRESS || 'votre_paypal@exemple.com';
const btcAddress = process.env.BTC_ADDRESS || 'votre_adresse_btc_ici';

// Initialisation du bot
const bot = new Telegraf(token);

// --------------------------------------------------------------------------
// LISTE DES CATEGORIES ET SERVICES
// --------------------------------------------------------------------------
const catalog = {
  "CAT_ID": {
    name: "🪪 ID DOCUMENTS",
    services: [
      { id: "id_1", name: "CNI FR/BE OLD : 35€" },
      { id: "id_2", name: "CNI FR NEW : 45€" },
      { id: "id_3", name: "CNI + SELFIE TENANT CNI : 80€" },
      { id: "id_4", name: "CNI ETRANGERE : SUR DEVIS" },
      { id: "id_5", name: "PERTE CNI/PASSEPORT : 25€" },
      { id: "id_6", name: "PERMIS FR : 45€" },
      { id: "id_7", name: "PASSEPORT FR : 50€" },
      { id: "id_8", name: "TITRE DE SEJOUR FR NEW : 55€" },
      { id: "id_9", name: "CARTE VITALE : 45€" },
      { id: "id_10", name: "PERMIS TAXI : 45€" },
      { id: "id_11", name: "PERMIS VTC : 45€" },
      { id: "id_12", name: "ATTEST. + CNI POSÉE : 70€" },
      { id: "id_13", name: "LIVRET DE FAMILLE : 70€" },
      { id: "id_14", name: "ACTE DE NAISSANCE : 70€" },
      { id: "id_15", name: "ACTE DE DÈCÉS : 70€" }
    ]
  },
  "CAT_POL": {
    name: "🚓 RAPPORT DE POLICE",
    services: [
      { id: "pol_1", name: "POLICE NATIONALE : 75€" },
      { id: "pol_2", name: "GENDARMERIE (FR) : 140€" }
    ]
  },
  "CAT_JUS": {
    name: "📄 DOCUMENTS JUSTIFICATIFS",
    services: [
      { id: "jus_1", name: "JUSTIF DOMICILE : 35€" },
      { id: "jus_2", name: "FICHE DE PAIE : 50/70/90€" },
      { id: "jus_3", name: "TAXES FONCIÈRES : 55€" },
      { id: "jus_4", name: "CONTRAT DE TRAVAIL : 55€" },
      { id: "jus_5", name: "PROMESSE D'EMBAUCHE : 45€" },
      { id: "jus_6", name: "QUITTANCES DE LOYER : 50€" },
      { id: "jus_7", name: "ATTESTATION VIREMENT : 50€" },
      { id: "jus_8", name: "TITRE DE PROPRIETÉ : 75€" },
      { id: "jus_9", name: "TITULARITÉ DU COMPTE : 40€" },
      { id: "jus_10", name: "BULLETINS SCOLAIRES : 90€" }
    ]
  },
  "CAT_BAN": {
    name: "🏦 DOCUMENTS BANCAIRES",
    services: [
      { id: "ban_1", name: "RIB TOUTES BANQUES : 30€" },
      { id: "ban_2", name: "CARTE BLEUE SUR FOND : 45€" },
      { id: "ban_3", name: "CHÈQUES (PSD UNIQUE.) : 750€" },
      { id: "ban_4", name: "RELEVÉS DE COMPTE : DEVIS" }
    ]
  },
  "CAT_MED": {
    name: "⚕️ DOCUMENTS MÉDICAUX",
    services: [
      { id: "med_1", name: "CERTIFICAT MÉDICAL : 50€" },
      { id: "med_2", name: "TÉLÉCONSULTATION : 50€" },
      { id: "med_3", name: "TEST STUPÉFIANT NÉG. : 90€" },
      { id: "med_4", name: "TEST ALCOOL NÉGATIF : 90€" }
    ]
  },
  "CAT_FAC": {
    name: "🧾 FACTURES (25-100€)",
    services: [
      { id: "fac_1", name: "TEXTILE" },
      { id: "fac_2", name: "ÉLECTRONIQUE" },
      { id: "fac_3", name: "MOBILIER" },
      { id: "fac_4", name: "SERVICES" },
      { id: "fac_5", name: "AUTRES" }
    ]
  },
  "CAT_TAM": {
    name: "🔏 TAMPONS (40€)",
    services: [
      { id: "tam_1", name: "POINT RELAIS" },
      { id: "tam_2", name: "MÉDECIN" },
      { id: "tam_3", name: "MAIRIE" },
      { id: "tam_4", name: "TRIBUNAL DE COMMERCE" },
      { id: "tam_5", name: "BANQUES" },
      { id: "tam_6", name: "INSP POLICE & GEND." },
      { id: "tam_7", name: "PRÉFECTURE" },
      { id: "tam_8", name: "FACTURE ACQUITÉE" },
      { id: "tam_9", name: "NOTAIRE" }
    ]
  },
  "CAT_MOD": {
    name: "🛠 MODIF/CRÉATION",
    services: [
      { id: "mod_1", name: "MODIF IMAGE/PDF/CAPTURE : DEVIS" },
      { id: "mod_2", name: "CRÉATION DOC (PSD/PDF) : DEVIS" }
    ]
  },
  "CAT_AUT": {
    name: "📺 AUTRES",
    services: [
      { id: "aut_1", name: "Abonnement IPTV : 70€/an" }
    ]
  }
};

// Recherche d'un service par son ID dans tout le catalogue
function findServiceById(serviceId) {
  for (const catKey in catalog) {
    const service = catalog[catKey].services.find(s => s.id === serviceId);
    if (service) return service.name;
  }
  return null;
}

// --------------------------------------------------------------------------
// DEFINITION DU WIZARD DE COMMANDE (SCENE)
// --------------------------------------------------------------------------
const serviceWizard = new Scenes.WizardScene(
  'service-wizard',
  
  // Étape 1 : Choix de la catégorie
  async (ctx) => {
    ctx.wizard.state.order = {}; 
    
    const categoryButtons = [];
    // On met 1 catégorie par ligne pour plus de lisibilité
    for (const key in catalog) {
      categoryButtons.push([Markup.button.callback(catalog[key].name, key)]);
    }
    
    // Bouton pour annuler
    categoryButtons.push([Markup.button.callback("❌ Annuler", "CANCEL")]);

    await ctx.reply(
      "Veuillez sélectionner la catégorie de votre choix :",
      Markup.inlineKeyboard(categoryButtons)
    );
    return ctx.wizard.next();
  },

  // Étape 2 : Choix du service dans la catégorie
  async (ctx) => {
    if (ctx.callbackQuery) {
      const data = ctx.callbackQuery.data;
      await ctx.answerCbQuery();
      
      if (data === "CANCEL") {
        await ctx.reply("❌ Commande annulée.");
        return ctx.scene.leave();
      }

      if (catalog[data]) { // Si la donnée correspond à une clé de catégorie
        const selectedCat = catalog[data];
        
        const serviceButtons = [];
        // 1 service par ligne pour ne pas couper le texte sur mobile
        selectedCat.services.forEach(service => {
          serviceButtons.push([Markup.button.callback(service.name, `SRV_${service.id}`)]);
        });
        
        // Bouton retour
        serviceButtons.push([Markup.button.callback("🔙 Retour aux catégories", "BACK_CAT")]);

        await ctx.reply(
          `Vous avez choisi *${selectedCat.name}*.\nVeuillez maintenant choisir la formule exacte :`,
          Markup.inlineKeyboard(serviceButtons),
          { parse_mode: 'Markdown' }
        );
        return ctx.wizard.next();
      }
    }
    await ctx.reply("Veuillez utiliser les boutons pour choisir une catégorie.");
    return; 
  },

  // Étape 3 : Demande des informations
  async (ctx) => {
    if (ctx.callbackQuery) {
      const data = ctx.callbackQuery.data;
      await ctx.answerCbQuery();

      if (data === "BACK_CAT") {
        ctx.wizard.selectStep(0); // Retour à l'étape 1
        return ctx.wizard.steps[0](ctx);
      }

      if (data.startsWith('SRV_')) {
        const serviceId = data.replace('SRV_', '');
        const serviceName = findServiceById(serviceId);
        
        if (serviceName) {
          ctx.wizard.state.order.service = serviceName;
          await ctx.reply(`Vous avez sélectionné : *${serviceName}*.\n\nVeuillez maintenant m'envoyer les informations nécessaires pour ce service :`, { parse_mode: 'Markdown' });
          return ctx.wizard.next();
        }
      }
    }
    await ctx.reply("Veuillez utiliser les boutons pour choisir un service.");
    return;
  },

  // Étape 4 : Choix du moyen de paiement
  async (ctx) => {
    if (ctx.message && ctx.message.text) {
      ctx.wizard.state.order.informations = ctx.message.text;

      await ctx.reply(
        "Merci. Afin de finaliser votre commande, veuillez choisir votre mode de règlement :",
        Markup.inlineKeyboard([
          [Markup.button.callback("💳 PayPal", "PAY_PAYPAL")],
          [Markup.button.callback("₿ Bitcoin (BTC)", "PAY_BTC")],
          [Markup.button.callback("🤝 Mains propres (sur Toulouse)", "PAY_HAND")]
        ])
      );
      return ctx.wizard.next();
    } else {
      await ctx.reply("Veuillez m'écrire les informations nécessaires en texte.");
      return;
    }
  },

  // Étape 5 : Traitement du mode de paiement choisi
  async (ctx) => {
    if (ctx.callbackQuery) {
      const data = ctx.callbackQuery.data;
      await ctx.answerCbQuery();
      ctx.wizard.state.order.paymentMethod = data;

      if (data === "PAY_PAYPAL") {
        await ctx.reply(`Vous avez choisi *PayPal*.\n\nVoici l'adresse de paiement : \`${paypalAddress}\`\n\nUne fois le paiement effectué, veuillez m'envoyer une *photo* ou un message faisant office de *justificatif de règlement* ci-dessous :`, { parse_mode: 'Markdown' });
        return ctx.wizard.next();
      } 
      else if (data === "PAY_BTC") {
        await ctx.reply(`Vous avez choisi *Bitcoin (BTC)*.\n\nVoici l'adresse de paiement : \`${btcAddress}\`\n\nUne fois le paiement effectué, veuillez m'envoyer une *photo* ou un message faisant office de *justificatif de règlement* ci-dessous :`, { parse_mode: 'Markdown' });
        return ctx.wizard.next();
      }
      else if (data === "PAY_HAND") {
        await ctx.reply("Vous avez choisi la *Remise en main propre sur Toulouse*.\n\nVeuillez écrire l'adresse de rendez-vous souhaitée ci-dessous :", { parse_mode: 'Markdown' });
        return ctx.wizard.next();
      }
    }
    
    await ctx.reply("Veuillez utiliser les boutons pour choisir votre mode de paiement.");
    return;
  },

  // Étape 6 : Réception du justificatif ou de l'adresse de RDV et envoi à l'admin
  async (ctx) => {
    if (ctx.message) {
      const order = ctx.wizard.state.order;
      const isHandDelivery = order.paymentMethod === "PAY_HAND";
      
      let clientConfirmMessage = "";
      if (isHandDelivery) {
        clientConfirmMessage = "✅ Nous vous recontacterons pour fixer un rendez-vous à cette adresse.\nVotre demande a bien été transmise à notre équipe !";
      } else {
        clientConfirmMessage = "✅ Votre demande et votre justificatif ont bien été transmis à notre équipe. Nous vous recontacterons rapidement !";
      }
      
      await ctx.reply(clientConfirmMessage);
      
      // Préparation du message admin
      let methodText = "";
      if (order.paymentMethod === "PAY_PAYPAL") methodText = "PayPal";
      if (order.paymentMethod === "PAY_BTC") methodText = "Bitcoin";
      if (order.paymentMethod === "PAY_HAND") methodText = "Mains propres (Toulouse)";

      const adminMessage = `🔔 *Nouvelle Commande !*\n\n` +
                           `👤 *Client* : ${ctx.from.first_name} (ID: ${ctx.from.id}, Username: @${ctx.from.username || 'Non défini'})\n` +
                           `📦 *Service* : ${order.service}\n` +
                           `📝 *Informations* :\n${order.informations}\n\n` +
                           `💳 *Méthode choisie* : ${methodText}\n\n` +
                           (isHandDelivery ? `📍 *Adresse de RDV proposée* :\n${ctx.message.text}` : `📎 *Justificatif de paiement* ci-dessous :`);
      
      try {
        // Envoie du texte
        await ctx.telegram.sendMessage(adminId, adminMessage, { parse_mode: 'Markdown' });
        
        // Envoie du justificatif (forward) UNIQUEMENT si ce n'est pas une remise en main propre (car pour le main propre c'est juste l'adresse texte)
        if (!isHandDelivery) {
          await ctx.telegram.forwardMessage(adminId, ctx.message.chat.id, ctx.message.message_id);
        }
      } catch(e) {
        console.error("❌ Impossible d'envoyer le message à l'admin :", e.description || e.message);
      }

      return ctx.scene.leave();
    } else {
      await ctx.reply("Veuillez envoyer une réponse valide.");
      return;
    }
  }
);

// --------------------------------------------------------------------------
// CONFIGURATION ET LANCEMENT DU BOT
// --------------------------------------------------------------------------
const stage = new Scenes.Stage([serviceWizard]);

bot.use(session()); 
bot.use(stage.middleware());

const sendWelcomeMessage = (ctx) => {
  ctx.reply(
    "👋 Bienvenue sur notre bot de services !\n\nCliquez sur le bouton ci-dessous pour démarrer votre commande.",
    Markup.inlineKeyboard([
      [Markup.button.callback("🚀 Démarrer une commande", "START_ORDER")]
    ])
  );
};

// Répond au /start classique
bot.start(sendWelcomeMessage);

// Répond à N'IMPORTE QUEL autre message (texte, image...) si l'utilisateur n'est pas déjà en train de faire une commande
bot.on('message', sendWelcomeMessage);

bot.action('START_ORDER', (ctx) => {
  ctx.answerCbQuery();
  ctx.scene.enter('service-wizard');
});

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const healthServer = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('BotFalco OK');
});

healthServer.listen(PORT, HOST, () => {
  console.log(`🌐 Health server listening on ${HOST}:${PORT}`);
});

bot.launch().then(() => {
  console.log("🟢 Le bot de service est démarré et écoute les messages.");
});

// Arrêt propre en cas de fermeture du script
process.once('SIGINT', () => {
  bot.stop('SIGINT');
  healthServer.close();
});
process.once('SIGTERM', () => {
  bot.stop('SIGTERM');
  healthServer.close();
});
