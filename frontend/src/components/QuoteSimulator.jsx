import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import 'leaflet-routing-machine';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useToast } from '../hooks/use-toast';

// Fix des icônes Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Composant pour gérer le routage sur la carte
const RoutingMachine = ({ departure, destination, onRouteFound }) => {
  const map = useMap();
  const routingControlRef = useRef(null);

  useEffect(() => {
    if (!departure || !destination) return;

    // Supprimer l'ancien routage s'il existe
    if (routingControlRef.current) {
      map.removeControl(routingControlRef.current);
    }

    // Créer un nouveau routage
    routingControlRef.current = L.Routing.control({
      waypoints: [
        L.latLng(departure.lat, departure.lng),
        L.latLng(destination.lat, destination.lng)
      ],
      routeWhileDragging: false,
      addWaypoints: false,
      createMarker: function() { return null; }, // Pas de marqueurs par défaut
      lineOptions: {
        styles: [{ color: '#2563eb', weight: 4, opacity: 0.8 }]
      }
    }).on('routesfound', function(e) {
      const routes = e.routes;
      const summary = routes[0].summary;
      onRouteFound({
        distance: summary.totalDistance / 1000, // Conversion en km
        duration: summary.totalTime / 60 // Conversion en minutes
      });
    }).addTo(map);

    return () => {
      if (routingControlRef.current) {
        map.removeControl(routingControlRef.current);
      }
    };
  }, [map, departure, destination, onRouteFound]);

  return null;
};

const QuoteSimulator = ({ isOpen, onClose }) => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    pickupAddress: '',
    destination: '',
    pickupDate: '',
    pickupTime: '',
    passengers: '1',
    name: '',
    phone: '',
    email: ''
  });

  const [addressSuggestions, setAddressSuggestions] = useState({
    pickup: [],
    destination: []
  });
  const [showSuggestions, setShowSuggestions] = useState({
    pickup: false,
    destination: false
  });
  const [coordinates, setCoordinates] = useState({
    departure: null,
    destination: null
  });
  const [routeInfo, setRouteInfo] = useState(null);
  const [price, setPrice] = useState(0);
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);

  // Services de données mockées
  const serviceTypes = ['Tesla VTC Standard', 'Tesla VTC Premium', 'Tesla VTC Luxe', 'Tesla VTC Business'];
  const timeSlots = [
    '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
    '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30',
    '22:00', '22:30', '23:00'
  ];

  // Fonction pour rechercher des adresses via Nominatim avec fallback
  const searchAddresses = async (query) => {
    if (query.length < 3) return [];
    
    setIsLoadingAddress(true);
    try {
      // Premier essai avec Nominatim
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}, France&limit=5&countrycodes=fr&addressdetails=1`,
        {
          method: 'GET',
          headers: {
            'User-Agent': 'TeslaVTC-App/1.0'
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      setIsLoadingAddress(false);
      
      if (data && data.length > 0) {
        return data.map(item => ({
          display_name: item.display_name,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon)
        }));
      } else {
        // Fallback avec données pré-définies pour les adresses communes
        return getFallbackAddresses(query);
      }
    } catch (error) {
      setIsLoadingAddress(false);
      console.error('Erreur recherche adresse:', error);
      
      // En cas d'erreur, utiliser un fallback avec des adresses communes
      return getFallbackAddresses(query);
    }
  };

  // Fonction de fallback pour les adresses communes
  const getFallbackAddresses = (query) => {
    const commonAddresses = [
      { display_name: "Paris, Île-de-France, France", lat: 48.8566, lng: 2.3522 },
      { display_name: "Gare du Nord, Paris, France", lat: 48.8809, lng: 2.3553 },
      { display_name: "Gare de Lyon, Paris, France", lat: 48.8462, lng: 2.3731 },
      { display_name: "Aéroport Charles de Gaulle, Roissy-en-France, France", lat: 49.0097, lng: 2.5479 },
      { display_name: "Aéroport d'Orly, Orly, France", lat: 48.7233, lng: 2.3794 },
      { display_name: "Châtelet-Les Halles, Paris, France", lat: 48.8617, lng: 2.3472 },
      { display_name: "La Défense, Puteaux, France", lat: 48.8924, lng: 2.2358 },
      { display_name: "Versailles, Yvelines, France", lat: 48.8014, lng: 2.1301 },
      { display_name: "Disneyland Paris, Marne-la-Vallée, France", lat: 48.8701, lng: 2.7737 },
      { display_name: "Tour Eiffel, Paris, France", lat: 48.8584, lng: 2.2945 }
    ];

    const lowerQuery = query.toLowerCase();
    return commonAddresses.filter(addr => 
      addr.display_name.toLowerCase().includes(lowerQuery)
    );
  };

  // Gestion des changements d'input avec autocomplétion
  const handleAddressChange = async (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    if (value.length >= 3) {
      const suggestions = await searchAddresses(value);
      setAddressSuggestions(prev => ({ ...prev, [field === 'pickupAddress' ? 'pickup' : 'destination']: suggestions }));
      setShowSuggestions(prev => ({ ...prev, [field === 'pickupAddress' ? 'pickup' : 'destination']: true }));
    } else {
      setShowSuggestions(prev => ({ ...prev, [field === 'pickupAddress' ? 'pickup' : 'destination']: false }));
    }
  };

  // Sélection d'une adresse suggérée
  const selectAddress = (field, suggestion) => {
    const fieldName = field === 'pickup' ? 'pickupAddress' : 'destination';
    setFormData(prev => ({ ...prev, [fieldName]: suggestion.display_name }));
    setCoordinates(prev => ({
      ...prev,
      [field === 'pickup' ? 'departure' : 'destination']: { lat: suggestion.lat, lng: suggestion.lng }
    }));
    setShowSuggestions(prev => ({ ...prev, [field]: false }));
  };

  // Gestion des autres changements d'input
  const handleInputChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Callback quand l'itinéraire est trouvé
  const handleRouteFound = (route) => {
    setRouteInfo(route);
    const calculatedPrice = Math.round(route.distance * 2 * 100) / 100; // Arrondi à 2 décimales
    setPrice(calculatedPrice);
  };

  // Calcul de distance en ligne droite comme fallback
  const calculateStraightLineDistance = (coord1, coord2) => {
    const R = 6371; // Rayon de la Terre en km
    const dLat = (coord2.lat - coord1.lat) * Math.PI / 180;
    const dLon = (coord2.lng - coord1.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(coord1.lat * Math.PI / 180) * Math.cos(coord2.lat * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Effect pour calculer le prix dès que les deux adresses sont saisies
  useEffect(() => {
    if (coordinates.departure && coordinates.destination && !routeInfo) {
      // Si le routage automatique ne fonctionne pas, utiliser la distance en ligne droite
      const distance = calculateStraightLineDistance(coordinates.departure, coordinates.destination);
      const estimatedPrice = Math.round(distance * 2.2 * 100) / 100; // 2.2€/km pour compenser les détours
      
      setRouteInfo({ 
        distance: distance, 
        duration: distance * 2, // Estimation: 30 km/h de moyenne
        isEstimate: true 
      });
      setPrice(estimatedPrice);
      
      toast({
        title: "Prix estimé calculé",
        description: "Basé sur la distance directe entre les deux points",
      });
    }
  }, [coordinates.departure, coordinates.destination, routeInfo, toast]);

  // Soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.pickupAddress || !formData.destination || !formData.pickupDate || !formData.name) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs obligatoires.",
        variant: "destructive"
      });
      return;
    }

    // Si on n'a pas de prix calculé mais qu'on a les deux adresses, calculer un prix estimé
    let finalPrice = price;
    if (!finalPrice && coordinates.departure && coordinates.destination) {
      const distance = calculateStraightLineDistance(coordinates.departure, coordinates.destination);
      finalPrice = Math.round(distance * 2.2 * 100) / 100;
    }

    // Si on n'a toujours pas de prix, utiliser un prix basique
    if (!finalPrice) {
      finalPrice = 25.00; // Prix minimum pour toute course
    }

    toast({
      title: "Devis généré ! ✅",
      description: `Prix estimé : ${finalPrice}€${routeInfo?.distance ? ` pour ${routeInfo.distance.toFixed(2)} km` : ' (estimation)'}. Nous vous contacterons pour confirmer votre réservation.`,
    });

    setTimeout(() => {
      onClose();
    }, 3000);
  };

  // Position par défaut (Paris)
  const defaultPosition = [48.8566, 2.3522];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-7xl max-h-[95vh] overflow-hidden bg-white rounded-xl shadow-xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 h-full">
          {/* Panneau de gauche - Formulaire */}
          <Card className="border-none rounded-none">
            <CardHeader className="border-b border-gray-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-light text-gray-900">
                  Simulateur de Devis Tesla VTC
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-6 overflow-y-auto max-h-[calc(95vh-80px)]">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Adresses avec autocomplétion */}
                <div className="space-y-4">
                  <div className="space-y-2 relative">
                    <Label htmlFor="pickupAddress">Adresse de départ *</Label>
                    <Input 
                      id="pickupAddress"
                      placeholder="Tapez votre adresse de départ..."
                      value={formData.pickupAddress}
                      onChange={(e) => handleAddressChange('pickupAddress', e.target.value)}
                      className={isLoadingAddress ? 'animate-pulse' : ''}
                    />
                    {showSuggestions.pickup && addressSuggestions.pickup.length > 0 && (
                      <div className="absolute top-full left-0 right-0 bg-white border rounded-md shadow-lg z-10 max-h-48 overflow-y-auto">
                        {addressSuggestions.pickup.map((suggestion, idx) => (
                          <div
                            key={idx}
                            className="p-2 hover:bg-gray-100 cursor-pointer text-sm border-b last:border-b-0"
                            onClick={() => selectAddress('pickup', suggestion)}
                          >
                            {suggestion.display_name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 relative">
                    <Label htmlFor="destination">Adresse de destination *</Label>
                    <Input 
                      id="destination"
                      placeholder="Tapez votre adresse de destination..."
                      value={formData.destination}
                      onChange={(e) => handleAddressChange('destination', e.target.value)}
                      className={isLoadingAddress ? 'animate-pulse' : ''}
                    />
                    {showSuggestions.destination && addressSuggestions.destination.length > 0 && (
                      <div className="absolute top-full left-0 right-0 bg-white border rounded-md shadow-lg z-10 max-h-48 overflow-y-auto">
                        {addressSuggestions.destination.map((suggestion, idx) => (
                          <div
                            key={idx}
                            className="p-2 hover:bg-gray-100 cursor-pointer text-sm border-b last:border-b-0"
                            onClick={() => selectAddress('destination', suggestion)}
                          >
                            {suggestion.display_name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Affichage du prix */}
                {(routeInfo || price > 0) && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600 mb-2">
                        {price > 0 ? `${price}€` : 'Calcul...'}
                      </div>
                      <div className="text-sm text-gray-600">
                        {routeInfo?.isEstimate ? 'Prix estimé (distance directe)' : 'Prix estimé non contractuel'}
                      </div>
                      {routeInfo && (
                        <div className="text-xs text-gray-500 mt-2">
                          Distance: {routeInfo.distance.toFixed(2)} km • Durée: {Math.round(routeInfo.duration)} min
                        </div>
                      )}
                      <div className="text-xs text-gray-400 mt-1">
                        Tarif: {routeInfo?.isEstimate ? '2.2€/km (avec détours)' : '2€/km'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Message si pas de prix calculé */}
                {!routeInfo && price === 0 && (coordinates.departure || coordinates.destination) && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <div className="text-center">
                      <div className="text-sm text-yellow-700">
                        💡 Saisissez les deux adresses pour obtenir un devis instantané
                      </div>
                    </div>
                  </div>
                )}

                {/* Date et Heure */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="pickupDate">Date *</Label>
                    <Input 
                      id="pickupDate"
                      type="date"
                      value={formData.pickupDate}
                      onChange={(e) => handleInputChange('pickupDate', e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pickupTime">Heure</Label>
                    <Select onValueChange={(value) => handleInputChange('pickupTime', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir l'heure" />
                      </SelectTrigger>
                      <SelectContent>
                        {timeSlots.map((time, idx) => (
                          <SelectItem key={idx} value={time}>
                            {time}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Nombre de passagers */}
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

                {/* Informations contact */}
                <div className="border-t border-gray-100 pt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Vos coordonnées</h3>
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
                        <Label htmlFor="phone">Téléphone</Label>
                        <Input 
                          id="phone"
                          type="tel"
                          placeholder="+33 6 12 34 56 78"
                          value={formData.phone}
                          onChange={(e) => handleInputChange('phone', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input 
                          id="email"
                          type="email"
                          placeholder="votre@email.com"
                          value={formData.email}
                          onChange={(e) => handleInputChange('email', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex gap-4 pt-6 border-t border-gray-100">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={onClose}
                    className="flex-1"
                  >
                    Fermer
                  </Button>
                  <Button 
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                    disabled={!formData.pickupAddress || !formData.destination || !formData.pickupDate || !formData.name}
                  >
                    Demander ce devis
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Panneau de droite - Carte */}
          <div className="relative bg-gray-100">
            <div className="absolute top-4 left-4 right-4 z-10">
              <div className="bg-white rounded-lg shadow-lg p-3">
                <div className="text-sm text-gray-600">
                  {routeInfo ? (
                    <>
                      <div className="flex justify-between items-center">
                        <span>Itinéraire calculé</span>
                        <span className="text-blue-600 font-semibold">{price}€</span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {routeInfo.distance.toFixed(2)} km • {Math.round(routeInfo.duration)} min
                      </div>
                    </>
                  ) : (
                    <span>Veuillez saisir les adresses de départ et d'arrivée</span>
                  )}
                </div>
              </div>
            </div>
            
            <MapContainer 
              center={defaultPosition} 
              zoom={13} 
              className="h-full w-full"
              zoomControl={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {coordinates.departure && (
                <Marker position={[coordinates.departure.lat, coordinates.departure.lng]}>
                  <Popup>Point de départ</Popup>
                </Marker>
              )}
              
              {coordinates.destination && (
                <Marker position={[coordinates.destination.lat, coordinates.destination.lng]}>
                  <Popup>Destination</Popup>
                </Marker>
              )}

              {coordinates.departure && coordinates.destination && (
                <RoutingMachine 
                  departure={coordinates.departure}
                  destination={coordinates.destination}
                  onRouteFound={handleRouteFound}
                />
              )}
            </MapContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuoteSimulator;