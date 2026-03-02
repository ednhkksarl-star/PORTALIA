import React, { useState, useEffect } from 'react';
import { isAdminRoleSync, fetchRoles } from '../../services/roleService';
import { supabase } from '../../services/supabase';
import { generateMissionPDF } from '../../services/pdfService';
import MissionForm from './MissionForm';

const MissionList = ({ profile }) => {
    const [missions, setMissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [filter, setFilter] = useState('');
    const [selectedMission, setSelectedMission] = useState(null); // New state for selected mission
    const [rolesCache, setRolesCache] = useState([]);

    useEffect(() => {
        fetchMissions();
        // Charger les rôles pour les vérifications
        fetchRoles().then(setRolesCache).catch(console.error);
    }, []);

    const fetchMissions = async () => {
        try {
            setLoading(true);
            let query = supabase
                .from('missions')
                .select('*, profiles(full_name)')
                .order('created_at', { ascending: false });

            if (profile?.entity_id && !isAdminRoleSync(profile?.role, rolesCache)) {
                // query = query.eq('entity_id', profile.entity_id);
            }

            const { data, error } = await query;

            if (error) throw error;
            setMissions(data || []);
        } catch (error) {
            console.error('Error fetching missions:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredMissions = missions.filter(m =>
        m.objective.toLowerCase().includes(filter.toLowerCase()) ||
        (m.profiles?.full_name && m.profiles.full_name.toLowerCase().includes(filter.toLowerCase()))
    );

    const getStatusColor = (status) => {
        switch (status) {
            case 'draft': return 'bg-gray-100 text-gray-800';
            case 'submitted': return 'bg-blue-100 text-blue-800';
            case 'approved': return 'bg-green-100 text-green-800';
            case 'rejected': return 'bg-red-100 text-red-800';
            case 'closed': return 'bg-purple-100 text-purple-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'draft': return 'Brouillon';
            case 'submitted': return 'Soumis';
            case 'approved': return 'Approuvé';
            case 'rejected': return 'Rejeté';
            case 'closed': return 'Clôturé';
            default: return status;
        }
    };

    const handleEdit = (mission) => {
        setSelectedMission(mission); // Set the mission to be edited
        setShowForm(true); // Show the form
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Ordres de Mission</h1>
                <button
                    onClick={() => {
                        setSelectedMission(null); // Clear selected mission for new creation
                        setShowForm(true);
                    }}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                >
                    <i className="fas fa-plus mr-2"></i> Nouvelle Mission
                </button>
            </div>

            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <MissionForm
                            onClose={() => {
                                setShowForm(false);
                                setSelectedMission(null); // Clear selected mission on close
                                fetchMissions();
                            }}
                            mission={selectedMission} // Pass the selected mission to the form
                        />
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-md p-4 mb-6">
                <div className="relative">
                    <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
                    <input
                        type="text"
                        placeholder="Rechercher par objectif ou agent..."
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    />
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-md overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="p-4 font-semibold text-gray-600">Objectif</th>
                            <th className="p-4 font-semibold text-gray-600">Agent</th>
                            <th className="p-4 font-semibold text-gray-600">Lieux</th>
                            <th className="p-4 font-semibold text-gray-600">Dates</th>
                            <th className="p-4 font-semibold text-gray-600">Classification</th>
                            <th className="p-4 font-semibold text-gray-600">Statut</th>
                            <th className="p-4 font-semibold text-gray-600">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="7" className="p-8 text-center text-gray-500">Chargement...</td>
                            </tr>
                        ) : filteredMissions.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="p-8 text-center text-gray-500">Aucune mission trouvée.</td>
                            </tr>
                        ) : (
                            filteredMissions.map((mission) => (
                                <tr key={mission.id} className="border-t border-gray-100 hover:bg-gray-50">
                                    <td className="p-4 font-medium text-gray-800">{mission.objective}</td>
                                    <td className="p-4 text-gray-600">{mission.profiles?.full_name || 'N/A'}</td>
                                    <td className="p-4 text-gray-600">
                                        {mission.locations ? mission.locations.join(', ') : '-'}
                                    </td>
                                    <td className="p-4 text-gray-600 text-sm">
                                        {mission.start_date} au {mission.end_date}
                                    </td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${mission.classification === 'secret' ? 'bg-red-100 text-red-800' :
                                            mission.classification === 'confidentiel' ? 'bg-orange-100 text-orange-800' :
                                                'bg-green-100 text-green-800'
                                            }`}>
                                            {mission.classification || 'public'}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(mission.status)}`}>
                                            {getStatusLabel(mission.status)}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <button
                                            onClick={() => handleEdit(mission)}
                                            className="text-gray-500 hover:text-primary mr-2"
                                            title="Voir/Modifier"
                                        >
                                            <i className="fas fa-edit"></i>
                                        </button>
                                        <button
                                            onClick={() => generateMissionPDF(mission, profile)}
                                            className="text-gray-500 hover:text-red-600"
                                            title="Télécharger PDF"
                                        >
                                            <i className="fas fa-file-pdf"></i>
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default MissionList;
