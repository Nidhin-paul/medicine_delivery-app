import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { ordersAPI } from '../utils/api';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

// Fix for default Leaflet marker icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Car Icon for delivery partner
const carIcon = L.icon({
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/741/741407.png', // Free car icon
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20]
});

// Component to recenter map
function MapUpdater({ center }) {
    const map = useMap();
    useEffect(() => {
        map.setView(center, map.getZoom());
    }, [center, map]);
    return null;
}

export default function OrderTracking() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Default location (e.g., Palakkad for demo since user used it)
    const [userLocation, setUserLocation] = useState([10.7867, 76.6548]);
    const [driverLocation, setDriverLocation] = useState([10.7800, 76.6500]);
    const [storeLocation, setStoreLocation] = useState([10.7700, 76.6400]);

    useEffect(() => {
        const fetchOrder = async () => {
            try {
                const { data } = await ordersAPI.getById(id);
                setOrder(data.data);

                // Demo: In a real app, we would geocode the data.data.shippingAddress.
                // For this demo, we mock coordinates around a center point to ensure map looks active.
                // We'll simulate fetching real coordinates
                try {
                    // Attempt rudimentary geocoding or fallback
                    const address = `${data.data.shippingAddress.city}, ${data.data.shippingAddress.country}`;
                    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`);
                    const geoData = await response.json();
                    if (geoData && geoData.length > 0) {
                        const lat = parseFloat(geoData[0].lat);
                        const lon = parseFloat(geoData[0].lon);
                        setUserLocation([lat, lon]);
                        // Place store somewhat nearby
                        setStoreLocation([lat - 0.02, lon - 0.02]);
                        // Start driver at store
                        setDriverLocation([lat - 0.02, lon - 0.02]);
                    }
                } catch (e) {
                    console.warn("Geocoding failed, using defaults");
                }
            } catch (err) {
                console.error("Failed to fetch order", err);
                setError("Could not load order details.");
            } finally {
                setLoading(false);
            }
        };

        fetchOrder();
    }, [id]);

    // Simulate driver movement
    useEffect(() => {
        if (!order || order.status === 'delivered' || order.status === 'cancelled') return;

        const interval = setInterval(() => {
            setDriverLocation(prev => {
                const [dLat, dLon] = prev;
                const [uLat, uLon] = userLocation;

                // Simple linear interpolation to move driver towards user
                const step = 0.0005;
                const distLat = uLat - dLat;
                const distLon = uLon - dLon;

                // If close enough, stop
                if (Math.abs(distLat) < 0.0005 && Math.abs(distLon) < 0.0005) {
                    return prev;
                }

                return [
                    dLat + (distLat > 0 ? step : -step) * 0.1, // Move 10% of step
                    dLon + (distLon > 0 ? step : -step) * 0.1
                ];
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [order, userLocation]);

    if (loading) return <div className="p-10 text-center">Loading map...</div>;
    if (error) return <div className="p-10 text-center text-red-500">{error}</div>;

    const routeLine = [driverLocation, userLocation];

    return (
        <div className="container mx-auto px-4 py-8 pb-20">
            <button onClick={() => navigate('/order')} className="flex items-center gap-2 text-gray-500 hover:text-blue-600 mb-6 transition-colors">
                <ArrowLeftIcon className="w-5 h-5" />
                Back to Orders
            </button>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                    <div className="flex justify-between items-center">
                        <div>
                            <h1 className="text-xl font-bold text-gray-800">Live Delivery Tracking</h1>
                            <p className="text-sm text-gray-500">Order #{order._id.substring(order._id.length - 8).toUpperCase()}</p>
                        </div>
                        <div className="px-4 py-2 bg-blue-50 text-blue-600 rounded-full font-bold text-sm">
                            {order.status === 'pending' ? 'Preparing' : order.status}
                        </div>
                    </div>
                </div>

                <div className="h-[500px] w-full relative z-0">
                    <MapContainer center={userLocation} zoom={13} style={{ height: '100%', width: '100%' }}>
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <MapUpdater center={driverLocation} />

                        {/* Store Marker */}
                        <Marker position={storeLocation}>
                            <Popup>
                                <div className="font-bold">Medicine Store</div>
                                <div className="text-xs">Order picked up here</div>
                            </Popup>
                        </Marker>

                        {/* User Marker */}
                        <Marker position={userLocation}>
                            <Popup>
                                <div className="font-bold">Delivery Location</div>
                                <div className="text-xs">{order.shippingAddress.address}</div>
                            </Popup>
                        </Marker>

                        {/* Driver Marker - Animated */}
                        <Marker position={driverLocation} icon={carIcon}>
                            <Popup>
                                <div className="font-bold">Delivery Partner</div>
                                <div className="text-xs">On the way!</div>
                            </Popup>
                        </Marker>

                        {/* Route Line */}
                        <Polyline positions={[storeLocation, driverLocation, userLocation]} color="blue" dashArray="5, 10" />
                    </MapContainer>
                </div>

                <div className="p-6 bg-gray-50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm">
                            <img src="https://cdn-icons-png.flaticon.com/512/4804/4804257.png" alt="Driver" className="w-8 h-8" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-800">Delivery Partner</h3>
                            <p className="text-sm text-gray-500">Arriving in approx 15 mins</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
