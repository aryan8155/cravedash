import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Package, Truck, Home, Navigation, Loader2, Star } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useEffect, useState, useRef } from 'react';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ReviewModal } from './ReviewModal';

// Fix for Leaflet default icons
const markerIcon = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const markerIconRetina = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png';
const markerShadow = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIconRetina,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Custom Driver Icon
const driverIcon = L.divIcon({
  className: 'custom-div-icon',
  html: `<div class="w-8 h-8 bg-gold-500 rounded-full border-2 border-white flex items-center justify-center shadow-xl animate-bounce">
           <svg viewBox="0 0 24 24" width="16" height="16" stroke="black" stroke-width="2" fill="none" class="lucide lucide-truck"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a2 2 0 0 0-.663-1.488l-2.674-2.363A2 2 0 0 0 15.337 9H14"/><circle cx="7.5" cy="18.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/></svg>
         </div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32]
});

// Component to handle map center updates
function ChangeView({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

interface OrderData {
  id: string;
  status: string;
  driverLocation?: { lat: number; lng: number };
  restaurantId: string;
  items: { id: string; name: string; quantity: number }[];
}

export function OrderTracking({ 
  orderId, 
  onHome, 
  userId, 
  userDisplayName 
}: { 
  orderId: string | null, 
  onHome: () => void,
  userId: string,
  userDisplayName: string
}) {
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showReview, setShowReview] = useState(false);
  const simulationInterval = useRef<NodeJS.Timeout | null>(null);

  // User and Restaurant locations (Fixed for demo)
  const userLoc: [number, number] = [40.7128, -74.0060]; // NY Center
  const restaurantLoc: [number, number] = [40.7306, -73.9352]; // Brooklyn area

  const startSimulation = (id: string, startPos: { lat: number; lng: number }) => {
    let currentLat = startPos.lat;
    let currentLng = startPos.lng;
    
    simulationInterval.current = setInterval(async () => {
      // Small steps towards user location
      const dLat = (userLoc[0] - currentLat) * 0.05;
      const dLng = (userLoc[1] - currentLng) * 0.05;
      
      currentLat += dLat;
      currentLng += dLng;

      // Check if reached
      if (Math.abs(currentLat - userLoc[0]) < 0.001 && Math.abs(currentLng - userLoc[1]) < 0.001) {
        clearInterval(simulationInterval.current);
        await updateDoc(doc(db, 'orders', id), {
          status: 'delivered',
          driverLocation: { lat: userLoc[0], lng: userLoc[1] }
        });
        return;
      }

      await updateDoc(doc(db, 'orders', id), {
        driverLocation: { lat: currentLat, lng: currentLng }
      });
    }, 3000); // Update every 3 seconds (Real-time polling simulator)
  };

  useEffect(() => {
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#D4AF37', '#A52A2A', '#000000']
    });
  }, []);

  useEffect(() => {
    if (!orderId) {
      const timer = setTimeout(() => setLoading(false), 0);
      return () => clearTimeout(timer);
    }

    const unsub = onSnapshot(doc(db, 'orders', orderId), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as OrderData;
        setOrder(data);
        
        // Start simulation if order is dispatched but no location is moving yet
        if (data.status === 'delivering' && !simulationInterval.current) {
          const startPos = data.driverLocation || { lat: restaurantLoc[0], lng: restaurantLoc[1] };
          startSimulation(orderId, startPos);
        }
      }
      setLoading(false);
    });

    return () => {
      unsub();
      if (simulationInterval.current) clearInterval(simulationInterval.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const steps = [
    { label: 'Curation Confirmed', status: 'pending', icon: CheckCircle2 },
    { label: 'Chef Preparing', status: 'preparing', icon: Package },
    { label: 'Out for Delivery', status: 'delivering', icon: Truck },
    { label: 'Elite Arrival', status: 'delivered', icon: Home },
  ];

  const currentStatusIndex = steps.findIndex(s => s.status === (order?.status || 'pending'));
  const driverPos: [number, number] = order?.driverLocation 
    ? [order.driverLocation.lat, order.driverLocation.lng] 
    : (order?.status === 'delivering' ? restaurantLoc : restaurantLoc);

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-gold-500" />
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-dark-900 pt-28 pb-20 px-6 sm:px-12"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-10">
          <header className="space-y-4">
             <div className="flex items-center gap-4">
                <div className="w-10 h-px bg-gold-500/30" />
                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-gold-500">Live Journey</span>
             </div>
             <h1 className="text-5xl md:text-7xl font-serif italic text-white tracking-tighter">
                Arrival <br /> <span className="text-gold-500">Imminent</span>
             </h1>
             <p className="text-[#666] text-sm font-medium italic">
                Our elite courier is navigating the cityscape with your curated selection.
             </p>
          </header>

          {/* Timeline */}
          <div className="bg-dark-800/40 backdrop-blur-xl rounded-[3rem] p-10 border border-dark-600 space-y-10 shadow-2xl">
            {steps.map((step, idx) => {
              const isDone = idx <= currentStatusIndex;
              const isActive = idx === currentStatusIndex;
              
              return (
                <div key={step.label} className="flex gap-8 relative">
                  {idx < steps.length - 1 && (
                    <div 
                      className={`absolute left-7 top-10 bottom-0 w-px ${isDone ? 'bg-gold-500' : 'bg-dark-700'}`} 
                    />
                  )}
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 z-10 border transition-all duration-700 ${
                    isDone ? 'bg-gold-500 border-gold-500 text-black shadow-xl shadow-gold-500/20' : 
                    'bg-dark-900 border-dark-600 text-[#333]'
                  }`}>
                    <step.icon className={`w-6 h-6 ${isActive ? 'animate-pulse' : ''}`} />
                  </div>
                  <div className="flex-1 pt-1">
                    <h3 className={`text-lg font-serif italic ${isDone ? 'text-white' : 'text-[#333]'}`}>{step.label}</h3>
                    <p className={`text-[9px] font-black uppercase tracking-widest mt-1 ${isDone ? 'text-gold-500/60' : 'text-[#222]'}`}>
                      {isActive ? 'In Progress' : isDone ? 'Accomplished' : 'Awaiting'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className="p-8 bg-dark-800/40 rounded-[2.5rem] border border-dark-600">
                <div className="text-[9px] font-black uppercase tracking-widest text-[#444] mb-4">Courier</div>
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 rounded-xl bg-gold-500/10 flex items-center justify-center text-gold-500">
                      <Navigation size={18} />
                   </div>
                   <div className="text-sm font-bold text-white">Julian V.</div>
                </div>
             </div>
             <div className="p-8 bg-dark-800/40 rounded-[2.5rem] border border-dark-600">
                <div className="text-[9px] font-black uppercase tracking-widest text-[#444] mb-4">Est. Arrival</div>
                <div className="text-sm font-bold text-white uppercase tracking-widest">12 Min</div>
             </div>
          </div>

          <button 
            onClick={onHome}
            className="w-full py-6 bg-transparent border border-dark-500 text-[#666] hover:text-white hover:border-white rounded-full font-black uppercase tracking-[0.3em] text-[10px] transition-all mb-4"
          >
            Return to Selections
          </button>

          <AnimatePresence>
            {order?.status === 'delivered' && (
              <motion.button 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setShowReview(true)}
                className="w-full py-6 bg-gold-500 text-black rounded-full font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl shadow-gold-500/20 flex items-center justify-center gap-3 hover:bg-gold-600 transition-all"
              >
                <Star size={16} className="fill-current" />
                Share your Critique
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Map Column */}
        <div className="relative h-[600px] lg:h-full rounded-[3rem] overflow-hidden border border-dark-600 shadow-2xl group">
          <MapContainer 
            center={driverPos} 
            zoom={13} 
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
            <ChangeView center={driverPos} />
            
            {/* User Location */}
            <Marker position={userLoc}>
              <Popup>
                <div className="font-serif italic">Your Residence</div>
              </Popup>
            </Marker>
            
            {/* Restaurant Location */}
            <Marker position={restaurantLoc}>
              <Popup>
                <div className="font-serif italic">The Kitchen</div>
              </Popup>
            </Marker>
            
            {/* Driver Location */}
            <Marker position={driverPos} icon={driverIcon}>
              <Popup>
                <div className="font-serif italic">Elite Courier</div>
              </Popup>
            </Marker>
          </MapContainer>
          
          <div className="absolute top-8 left-8 z-[1000]">
             <div className="px-5 py-3 bg-dark-900/80 backdrop-blur-md rounded-2xl border border-gold-500/30 text-gold-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-3">
                <div className="w-2 h-2 bg-gold-500 rounded-full animate-ping" />
                Live Tracking Enabled
             </div>
          </div>
        </div>
      </div>

      <ReviewModal 
        isOpen={showReview}
        onClose={() => setShowReview(false)}
        order={order ? {
          id: order.id,
          restaurantId: order.restaurantId,
          items: order.items?.map(i => ({ id: i.id, name: i.name })) || []
        } : null}
        userId={userId}
        userDisplayName={userDisplayName}
      />
    </motion.div>
  );
}
