import React, { useEffect, useRef, useState } from 'react';

/**
 * Composant de carte interactive pour afficher les projets sur une carte
 * Utilise OpenStreetMap (Leaflet) comme alternative gratuite à Google Maps
 */
const ProjectMap = ({ projects, selectedProject, onProjectSelect }) => {
    const mapRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const markersRef = useRef([]);
    const [mapLoaded, setMapLoaded] = useState(false);

    useEffect(() => {
        // Charger Leaflet dynamiquement
        const loadMap = async () => {
            if (!window.L) {
                // Charger CSS
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
                document.head.appendChild(link);

                // Charger JS
                const script = document.createElement('script');
                script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
                script.onload = () => initializeMap();
                document.body.appendChild(script);
            } else {
                initializeMap();
            }
        };

        const initializeMap = () => {
            if (!mapRef.current || mapInstanceRef.current) return;

            // Coordonnées par défaut: Kinshasa, RD Congo
            const defaultLat = -4.3276;
            const defaultLng = 15.3136;

            // Créer la carte
            const map = window.L.map(mapRef.current).setView([defaultLat, defaultLng], 12);

            // Ajouter la couche OpenStreetMap
            window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors',
                maxZoom: 19
            }).addTo(map);

            mapInstanceRef.current = map;
            setMapLoaded(true);

            // Ajouter les marqueurs des projets
            if (projects && projects.length > 0) {
                addProjectMarkers(map, projects);
            }
        };

        loadMap();

        return () => {
            // Nettoyer les marqueurs
            if (mapInstanceRef.current) {
                markersRef.current.forEach(marker => {
                    mapInstanceRef.current.removeLayer(marker);
                });
                markersRef.current = [];
            }
        };
    }, []);

    useEffect(() => {
        if (!mapLoaded || !mapInstanceRef.current || !projects) return;

        // Mettre à jour les marqueurs quand les projets changent
        markersRef.current.forEach(marker => {
            mapInstanceRef.current.removeLayer(marker);
        });
        markersRef.current = [];

        addProjectMarkers(mapInstanceRef.current, projects);

        // Centrer sur le projet sélectionné
        if (selectedProject && selectedProject.location_coordinates) {
            const coords = selectedProject.location_coordinates;
            if (coords.lat && coords.lng) {
                mapInstanceRef.current.setView([coords.lat, coords.lng], 15);
            }
        }
    }, [projects, selectedProject, mapLoaded]);

    const addProjectMarkers = (map, projectList) => {
        projectList.forEach(project => {
            let lat, lng;

            // Récupérer les coordonnées depuis location_coordinates ou location_address
            if (project.location_coordinates) {
                lat = project.location_coordinates.lat;
                lng = project.location_coordinates.lng;
            } else if (project.location_address) {
                // Pour une vraie application, il faudrait utiliser un geocoding service
                // Ici on utilise des coordonnées par défaut
                lat = -4.3276 + (Math.random() - 0.5) * 0.1;
                lng = 15.3136 + (Math.random() - 0.5) * 0.1;
            } else {
                return; // Pas de localisation
            }

            if (!lat || !lng) return;

            // Couleur du marqueur basée sur le statut
            const statusColors = {
                'active': '#00A896',
                'on_hold': '#FFA500',
                'completed': '#008000',
                'cancelled': '#FF0000',
                'draft': '#808080'
            };

            const color = statusColors[project.status] || '#00A896';

            // Créer une icône personnalisée
            const icon = window.L.divIcon({
                className: 'custom-marker',
                html: `
                    <div style="
                        background-color: ${color};
                        width: 30px;
                        height: 30px;
                        border-radius: 50% 50% 50% 0;
                        transform: rotate(-45deg);
                        border: 3px solid white;
                        box-shadow: 0 2px 5px rgba(0,0,0,0.3);
                    ">
                        <div style="
                            transform: rotate(45deg);
                            color: white;
                            font-weight: bold;
                            text-align: center;
                            line-height: 24px;
                            font-size: 14px;
                        ">${project.reference_number.slice(-2)}</div>
                    </div>
                `,
                iconSize: [30, 30],
                iconAnchor: [15, 30],
                popupAnchor: [0, -30]
            });

            // Créer le marqueur
            const marker = window.L.marker([lat, lng], { icon })
                .addTo(map)
                .bindPopup(`
                    <div style="min-width: 200px;">
                        <h3 style="margin: 0 0 10px 0; color: ${color};">${project.title}</h3>
                        <p style="margin: 5px 0;"><strong>Référence:</strong> ${project.reference_number}</p>
                        <p style="margin: 5px 0;"><strong>Statut:</strong> ${project.status}</p>
                        <p style="margin: 5px 0;"><strong>Progression:</strong> ${project.progress_percentage || 0}%</p>
                        ${project.location_address ? `<p style="margin: 5px 0;"><strong>Adresse:</strong> ${project.location_address}</p>` : ''}
                        ${onProjectSelect ? `<button onclick="window.selectProject('${project.id}')" style="margin-top: 10px; padding: 5px 10px; background: ${color}; color: white; border: none; border-radius: 3px; cursor: pointer;">Voir détails</button>` : ''}
                    </div>
                `);

            // Ajouter un événement de clic
            if (onProjectSelect) {
                marker.on('click', () => {
                    onProjectSelect(project);
                });

                // Exposer la fonction globalement pour le popup
                window.selectProject = (projectId) => {
                    const project = projectList.find(p => p.id === projectId);
                    if (project) onProjectSelect(project);
                };
            }

            markersRef.current.push(marker);
        });

        // Ajuster la vue pour afficher tous les marqueurs
        if (projectList.length > 0) {
            const group = new window.L.featureGroup(markersRef.current);
            map.fitBounds(group.getBounds().pad(0.1));
        }
    };

    return (
        <div className="relative w-full h-full">
            <div ref={mapRef} style={{ width: '100%', height: '500px', borderRadius: '8px', zIndex: 1 }} />
            {!mapLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
                    <div className="text-center">
                        <i className="fas fa-spinner fa-spin text-2xl text-primary mb-2"></i>
                        <p className="text-gray-600">Chargement de la carte...</p>
                    </div>
                </div>
            )}
            <style>{`
                .custom-marker {
                    background: transparent;
                    border: none;
                }
                .leaflet-popup-content-wrapper {
                    border-radius: 8px;
                }
            `}</style>
        </div>
    );
};

export default ProjectMap;

