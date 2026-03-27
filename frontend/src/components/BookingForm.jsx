import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { useToast } from '../hooks/use-toast';
import { mockData } from '../data/mock';
import axios from 'axios';
import emailService from '../services/emailService';
import { Autocomplete } from '@react-google-maps/api';
import MapRoute from './MapRoute';
import { PRICE_PER_KM } from '../data/mock';
import { v4 as uuidv4 } from 'uuid';

const BookingForm = ({ isOpen, onClose }) => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    service: '',
    pickupDate: '',
    pickupTime: '',
    pickupAddress: '',
    destination: '',
    passengers: '1',
    name: '',
    phone: '',
    email: '',
    notes: ''
  });
  const [distanceKm, setDistanceKm] = useState(0);
  const [estimatedPrice, setEstimatedPrice] = useState(0);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
  const API = `${BACKEND_URL}/api`;

  // Refs pour Autocomplete
  const pickupAutocompleteRef = useRef(null);
  const destinationAutocompleteRef = useRef(null);

  const handleInputChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const saveReservationToBackend = async (formData) => {
    try {
      const reservationData = {
        ...formData,
        passengers: parseInt(formData.passengers),
        reservation_id: formData.reservationId
      };
      const response = await axios.post(`${API}/reservations`, reservationData);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      throw error;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!formData.service || !formData.pickupDate || !formData.pickupTime || !formData.name || !formData.phone) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs obligatoires.",
        variant: "destructive"
      });
      setIsSubmitting(false);
      return;
    }

    const reservationId = uuidv4();
    const estimatedPriceCalc = (distanceKm * PRICE_PER_KM).toFixed(2);
    const enrichedFormData = {
      ...formData,
      reservationId,
      distanceKm,
      estimatedPrice: estimatedPriceCalc
    };

    try {
      // WhatsApp
      const phoneNumber = process.env.REACT_APP_WHATSAPP_BUSINESS_NUMBER;
      const message = encodeURIComponent(
        "\u{1F697} *Nouvelle demande de réservation*\n\n" +
        "\u{1F194} *ID Réservation:* " + reservationId + "\n\n" +
        "\u{1F464} *Nom:* " + formData.name + "\n" +
        "\u{1F4F1} *Téléphone:* " + formData.phone + "\n" +
        "\u{2709} *Email:* " + formData.email + "\n\n" +
        "\u{1F699} *Service:* " + formData.service + "\n" +
        "\u{1F4C5} *Date:* " + formData.pickupDate + "\n" +
        "\u{1F550} *Heure:* " + formData.pickupTime + "\n" +
        "\u{1F4CD} *Départ:* " + formData.pickupAddress + "\n" +
        "\u{1F3AF} *Destination:* " + formData.destination + "\n" +
        "\u{1F465} *Passagers:* " + formData.passengers + "\n" +
        (distanceKm > 0 ? "\u{1F699} *Distance estimée:* " + distanceKm.toFixed(1) + " km\n" : "") +
        (distanceKm > 0 ? "\u{1F4B0} *Prix estimé:* €" + estimatedPriceCalc + "\n" : "") +
        (formData.notes ? "\u{1F4AC} *Notes:* " + formData.notes + "\n" : "")
      );
      window.open(`https://api.whatsapp.com/send/?phone=${phoneNumber}&text=${message}`, "_blank");

      // Emails
      await emailService.sendReservationEmail(enrichedFormData);
      await emailService.sendCustomerConfirmationEmail(enrichedFormData);

      toast({
        title: "Réservation envoyée ! ✅",
        description: `Votre demande a été envoyée avec l'ID #${reservationId}.`
      });
    } catch (emailError) {
      console.error('Erreur lors de l\'envoi des e-mails :', emailError);
      toast({
        title: "Erreur d'envoi d'e-mail",
        description: "Une erreur s'est produite lors de l'envoi des e-mails de confirmation. Veuillez nous contacter directement.",
        variant: "destructive"
      });
    }

    try {
      await saveReservationToBackend(enrichedFormData);
    } catch (dbError) {
      console.error('Erreur lors de la sauvegarde en base de données :', dbError);
      toast({
        title: "Votre réservation a été envoyée.",
        variant: "warning"
      });
    }

    setFormData({
      service: '',
      pickupDate: '',
      pickupTime: '',
      pickupAddress: '',
      destination: '',
      passengers: '1',
      name: '',
      phone: '',
      email: '',
      notes: ''
    });

    setTimeout(onClose, 2000);
    setIsSubmitting(false);
  };

  if (!isOpen) return null;

  const autocompleteOptions = {
    fields: ["formatted_address", "geometry", "name"],
    types: ["geocode", "establishment"], // adresses + lieux publics
    componentRestrictions: { country: ["fr","it"] } // France et Italie
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <CardHeader className="border-b border-gray-100 flex items-center justify-between">
          <CardTitle className="text-2xl font-light text-gray-900">Demande de réservation</CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose} type="button">✖</Button>
        </CardHeader>

        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Service */}
            <div className="space-y-2">
              <Label htmlFor="service">Type de service *</Label>
              <Select onValueChange={(value) => handleInputChange('service', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez un service" />
                </SelectTrigger>
                <SelectContent>
                  {mockData.serviceTypes.map((service, idx) => (
                    <SelectItem key={idx} value={service}>{service}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date et Heure */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pickupDate">Date de prise en charge *</Label>
                <Input
                  id="pickupDate"
                  type="date"
                  value={formData.pickupDate}
                  onChange={(e) => handleInputChange('pickupDate', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pickupTime">Heure *</Label>
                <Select onValueChange={(value) => handleInputChange('pickupTime', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Heure" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockData.timeSlots.map((time, idx) => (
                      <SelectItem key={idx} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Adresses */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pickupAddress">Adresse de prise en charge *</Label>
                <Autocomplete
                  onLoad={(autocomplete) => (pickupAutocompleteRef.current = autocomplete)}
                  onPlaceChanged={() => {
                    const place = pickupAutocompleteRef.current?.getPlace();
                    handleInputChange('pickupAddress', place?.formatted_address || '');
                  }}
                  options={autocompleteOptions}
                >
                  <Input
                    id="pickupAddress"
                    placeholder="Adresse complète de départ / aéroport / gare"
                    value={formData.pickupAddress}
                    onChange={(e) => handleInputChange('pickupAddress', e.target.value)}
                  />
                </Autocomplete>
              </div>

              <div className="space-y-2">
                <Label htmlFor="destination">Destination</Label>
                <Autocomplete
                  onLoad={(autocomplete) => (destinationAutocompleteRef.current = autocomplete)}
                  onPlaceChanged={() => {
                    const place = destinationAutocompleteRef.current?.getPlace();
                    handleInputChange('destination', place?.formatted_address || '');
                  }}
                  options={autocompleteOptions}
                >
                  <Input
                    id="destination"
                    placeholder="Adresse / aéroport / gare / restaurant"
                    value={formData.destination}
                    onChange={(e) => handleInputChange('destination', e.target.value)}
                  />
                </Autocomplete>
              </div>

              {/* Carte */}
              {formData.pickupAddress && formData.destination && (
                <>
                  <MapRoute
                    origin={formData.pickupAddress}
                    destination={formData.destination}
                    onDistanceChange={setDistanceKm}
                    onPriceChange={setEstimatedPrice}
                  />
                  {distanceKm > 0 && (
                    <div className="mt-2 p-2 bg-gray-100 rounded flex justify-between text-sm font-medium">
                      <span>Distance estimée : {distanceKm.toFixed(1)} km</span>
                      <span>Prix estimé : {(distanceKm * PRICE_PER_KM).toFixed(2)}€</span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Passagers */}
            <div className="space-y-2">
              <Label htmlFor="passengers">Nombre de passagers</Label>
              <Select onValueChange={(value) => handleInputChange('passengers', value)} defaultValue="1">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1,2,3,4].map((num) => (
                    <SelectItem key={num} value={num.toString()}>
                      {num} passager{num > 1 ? 's' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Infos perso */}
            <div className="border-t border-gray-100 pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Vos informations</h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nom complet *</Label>
                  <Input
                    id="name"
                    placeholder="Votre nom et prénom"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Téléphone *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+33 6 12 34 56 78"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="votre@email.com"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes particulières</Label>
                  <Textarea
                    id="notes"
                    placeholder="Infos complémentaires (siège bébé, bagages volumineux, etc.)"
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-4 pt-6 border-t border-gray-100">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1" disabled={isSubmitting}>
                Annuler
              </Button>
              <Button type="submit" className="flex-1 bg-gray-900 hover:bg-gray-800" disabled={isSubmitting}>
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Envoi en cours...
                  </div>
                ) : 'Envoyer la demande'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default BookingForm;
