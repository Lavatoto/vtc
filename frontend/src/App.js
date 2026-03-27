import React, { useState } from "react";
import "./App.css";
import { Toaster } from "./components/ui/toaster";
import { LoadScript } from '@react-google-maps/api';

// Import des composants
import Navigation from "./components/Navigation";
import Hero from "./components/Hero";
import Services from "./components/Services";
import Vehicles from "./components/Vehicles";
import Pricing from "./components/Pricing";
import GoogleReviews from "./components/GoogleReviews";
import Contact from "./components/Contact";
import BookingForm from "./components/BookingForm";
import ReservationsList from "./components/ReservationsList";

const libraries = ['places'];

function App() {
  const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // Fonction pour ouvrir le formulaire
  const handleBookingClick = () => setIsBookingFormOpen(true);

  // Fonction pour fermer le formulaire
  const handleBookingClose = () => setIsBookingFormOpen(false);

  // Toggle panneau admin
  const toggleAdminPanel = () => setShowAdminPanel(!showAdminPanel);

  if (showAdminPanel) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900">Administration</h1>
              <button
                onClick={toggleAdminPanel}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200"
                type="button"
              >
                Retour au site
              </button>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 py-8">
          <ReservationsList />
        </div>
      </div>
    );
  }

  return (
    <LoadScript
      googleMapsApiKey={process.env.REACT_APP_GOOGLE_MAPS_API_KEY}
      libraries={libraries}
    >
      <div className="App">
        {/* Navigation */}
        <Navigation onBookingClick={handleBookingClick} />

        {/* Hero Section */}
        <section id="home">
          <Hero onBookingClick={handleBookingClick} />
        </section>

        {/* Services Section */}
        <Services />

        {/* Vehicles Section */}
        <section id="vehicles">
          <Vehicles onBookingClick={handleBookingClick} />
        </section>

        {/* Pricing Section */}
        <section id="pricing">
          <Pricing onBookingClick={handleBookingClick} />
        </section>

        {/* Google Reviews Section */}
        <GoogleReviews />

        {/* Contact Section */}
        <section id="contact">
          <Contact />
        </section>

        {/* Admin Panel Toggle (hidden button) */}
        <button
          onClick={toggleAdminPanel}
          className="fixed bottom-4 left-4 bg-black text-white p-3 rounded-full shadow-lg hover:bg-gray-800 transition-colors"
          title="Administration"
          type="button"
        >
          ⚙️
        </button>

        {/* Booking Form Modal */}
        <BookingForm 
          isOpen={isBookingFormOpen} 
          onClose={handleBookingClose} 
        />

        {/* Footer */}
        <footer className="bg-black text-white py-12">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid md:grid-cols-3 gap-8 mb-8">
              <div>
                <h3 className="text-2xl font-light mb-4">Riviera Signature VTC</h3>
                <p className="text-gray-400 leading-relaxed">
                  Transport électrique premium sur la Côte d'Azur avec Tesla Model Y.
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-4">Services</h4>
                <div className="space-y-2 text-gray-400">
                  <div>Transfert Privé</div>
                  <div>Transfert Aéroport</div>
                  <div>Transfert Gare</div>
                  <div>Mise à Disposition</div>
                  <div>Transfert Événements</div>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-4">Contact</h4>
                <div className="space-y-2 text-gray-400">
                  <div>+33 7 49 77 73 71</div>
                  <div>contact@RivieraSignaturevtc.fr</div>
                  <div>Nice et Côte d'Azur</div>
                </div>
              </div>
            </div>
            <div className="pt-8 border-t border-gray-800 text-center text-gray-400">
              <p>© 2025 Riviera Signature VTC. Tous droits réservés.</p>
            </div>
          </div>
        </footer>

        {/* Toast Notifications */}
        <Toaster />
      </div>
    </LoadScript>
  );
}

export default App;
