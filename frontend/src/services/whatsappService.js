class WhatsAppService {
  constructor() {
    // Configuration WhatsApp (numéro fictif pour l'instant)
    this.businessNumber = process.env.REACT_APP_WHATSAPP_BUSINESS_NUMBER || '33493456789';
    this.apiUrl = process.env.REACT_APP_WHATSAPP_API_URL || 'https://api.whatsapp.com/send';
  }

  sendReservationNotification(formData) {
    try {
      // Créer le message WhatsApp
      const message = this.createWhatsAppMessage(formData);
      
      // Créer l'URL WhatsApp
      const whatsappUrl = `${this.apiUrl}?phone=${this.businessNumber}&text=${encodeURIComponent(message)}`;
      
      // Ouvrir WhatsApp dans un nouvel onglet
      window.open(whatsappUrl, '_blank');
      
      console.log('📱 WhatsApp ouvert avec le message:', message);
      return { success: true, message: 'WhatsApp ouvert' };
      
    } catch (error) {
      console.error('❌ Erreur WhatsApp:', error);
      return { success: false, message: 'Erreur lors de l\'ouverture de WhatsApp' };
    }
  }

  createWhatsAppMessage(formData) {
    return `🚗 *Tesla VTC Nice - Nouvelle Réservation*

👤 *Client:* ${formData.name}
📞 *Téléphone:* ${formData.phone}
📧 *Email:* ${formData.email}

🚘 *Service:* ${formData.service}
📅 *Date:* ${formData.pickupDate}
🕐 *Heure:* ${formData.pickupTime}
📍 *Départ:* ${formData.pickupAddress}
🎯 *Destination:* ${formData.destination}
👥 *Passagers:* ${formData.passengers}

${formData.notes ? `💬 *Notes:* ${formData.notes}` : ''}

⏰ *Demande effectuée le:* ${new Date().toLocaleString('fr-FR')}

---
*Demande via teslavtcnice.fr*
*Merci de confirmer la réservation*`;
  }

  // Méthode pour envoyer via API WhatsApp Business (à implémenter plus tard)
  async sendViaAPI(formData) {
    try {
      // Configuration API WhatsApp Business (clés fictives)
      const apiKey = process.env.REACT_APP_WHATSAPP_API_KEY || 'fake_api_key';
      const apiEndpoint = process.env.REACT_APP_WHATSAPP_API_ENDPOINT || 'https://api.whatsapp.business/v1/messages';
      
      const message = this.createWhatsAppMessage(formData);
      
      // Pour l'instant, on simule l'appel API
      console.log('📱 [SIMULATION API WhatsApp] Envoi message:', message);
      
      // Simulation d'appel API
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('✅ Message WhatsApp envoyé via API (simulation)');
      return { success: true, message: 'Message WhatsApp envoyé via API' };
      
    } catch (error) {
      console.error('❌ Erreur API WhatsApp:', error);
      return { success: false, message: 'Erreur lors de l\'envoi via API' };
    }
  }
}

export default new WhatsAppService();