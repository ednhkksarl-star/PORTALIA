import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import VisitorForm from './VisitorForm';
import VisitorDetail from './VisitorDetail';

const VisitorList = ({ profile }) => {
    const [visitors, setVisitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [selectedVisitor, setSelectedVisitor] = useState(null);
    const [filter, setFilter] = useState('');
    const [checkoutModal, setCheckoutModal] = useState({ show: false, visitor: null, time: '' });

    useEffect(() => {
        fetchVisitors();
    }, []);

    const fetchVisitors = async () => {
        try {
            setLoading(true);
            let query = supabase
                .from('visitors')
                .select('*')
                .order('created_at', { ascending: false });

            if (profile?.entity_id && profile?.role !== 'admin_national') {
                // query = query.eq('entity_id', profile.entity_id);
            }

            const { data, error } = await query;

            if (error) throw error;
            setVisitors(data || []);
        } catch (error) {
            console.error('Error fetching visitors:', error);
        } finally {
            setLoading(false);
        }
    };

    const getCurrentTime = () => {
        const now = new Date();
        return now.toTimeString().slice(0, 5);
    };

    const openCheckoutModal = (visitor) => {
        setCheckoutModal({
            show: true,
            visitor: visitor,
            time: getCurrentTime()
        });
    };

    const handleCheckOut = async () => {
        try {
            const today = new Date();
            const [hours, minutes] = checkoutModal.time.split(':');
            today.setHours(parseInt(hours), parseInt(minutes), 0, 0);

            const { error } = await supabase
                .from('visitors')
                .update({
                    status: 'departed',
                    check_out_time: today.toISOString()
                })
                .eq('id', checkoutModal.visitor.id);

            if (error) throw error;

            setCheckoutModal({ show: false, visitor: null, time: '' });
            fetchVisitors();
        } catch (error) {
            console.error('Error updating visitor status:', error);
        }
    };

    const filteredVisitors = visitors.filter(v =>
        v.full_name.toLowerCase().includes(filter.toLowerCase()) ||
        v.company?.toLowerCase().includes(filter.toLowerCase())
    );

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Gestion des Visiteurs</h1>
                <button
                    onClick={() => setShowForm(true)}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                >
                    <i className="fas fa-plus mr-2"></i> Nouveau Visiteur
                </button>
            </div>

            {/* Modal d'enregistrement */}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <VisitorForm onClose={() => { setShowForm(false); fetchVisitors(); }} />
                    </div>
                </div>
            )}

            {/* Modal de sortie */}
            {checkoutModal.show && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            <i className="fas fa-sign-out-alt mr-2 text-red-500"></i>
                            Enregistrer la sortie
                        </h3>

                        <div className="mb-4">
                            <p className="text-sm text-gray-600 mb-2">
                                <strong>Visiteur :</strong> {checkoutModal.visitor?.full_name}
                            </p>
                            <p className="text-sm text-gray-600 mb-4">
                                <strong>Société :</strong> {checkoutModal.visitor?.company || '-'}
                            </p>

                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                <i className="fas fa-clock mr-1 text-primary"></i>
                                Heure de départ *
                            </label>
                            <input
                                type="time"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={checkoutModal.time}
                                onChange={(e) => setCheckoutModal({ ...checkoutModal, time: e.target.value })}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Heure actuelle pré-remplie, modifiable si nécessaire
                            </p>
                        </div>

                        <div className="flex justify-end space-x-3">
                            <button
                                onClick={() => setCheckoutModal({ show: false, visitor: null, time: '' })}
                                className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                            >
                                Annuler
                            </button>
                            <button
                                onClick={handleCheckOut}
                                className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                            >
                                <i className="fas fa-check mr-1"></i>
                                Confirmer la sortie
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-md p-4 mb-6">
                <div className="relative">
                    <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
                    <input
                        type="text"
                        placeholder="Rechercher par nom ou société..."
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
                            <th className="p-4 font-semibold text-gray-600">Nom Complet</th>
                            <th className="p-4 font-semibold text-gray-600">Société</th>
                            <th className="p-4 font-semibold text-gray-600">Hôte</th>
                            <th className="p-4 font-semibold text-gray-600">Motif</th>
                            <th className="p-4 font-semibold text-gray-600">Statut</th>
                            <th className="p-4 font-semibold text-gray-600">Heure Arrivée</th>
                            <th className="p-4 font-semibold text-gray-600">Heure Départ</th>
                            <th className="p-4 font-semibold text-gray-600">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="8" className="p-8 text-center text-gray-500">Chargement...</td>
                            </tr>
                        ) : filteredVisitors.length === 0 ? (
                            <tr>
                                <td colSpan="8" className="p-8 text-center text-gray-500">Aucun visiteur trouvé.</td>
                            </tr>
                        ) : (
                            filteredVisitors.map((visitor) => (
                                <tr key={visitor.id} className="border-t border-gray-100 hover:bg-gray-50">
                                    <td className="p-4 font-medium text-gray-800">{visitor.full_name}</td>
                                    <td className="p-4 text-gray-600">{visitor.company || '-'}</td>
                                    <td className="p-4 text-gray-600">{visitor.host_name}</td>
                                    <td className="p-4 text-gray-600">{visitor.purpose}</td>
                                    <td className="p-4">
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${visitor.status === 'present' ? 'bg-green-100 text-green-800' :
                                                visitor.status === 'departed' ? 'bg-gray-100 text-gray-800' :
                                                    'bg-yellow-100 text-yellow-800'
                                            }`}>
                                            {visitor.status === 'present' ? 'Présent' :
                                                visitor.status === 'departed' ? 'Parti' : 'Attendu'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-gray-600">
                                        {visitor.check_in_time ? new Date(visitor.check_in_time).toLocaleTimeString('fr-FR', {
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        }) : '-'}
                                    </td>
                                    <td className="p-4 text-gray-600">
                                        {visitor.check_out_time ? new Date(visitor.check_out_time).toLocaleTimeString('fr-FR', {
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        }) : '-'}
                                    </td>
                                    <td className="p-4">
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={() => setSelectedVisitor(visitor)}
                                                className="text-blue-500 hover:text-blue-700"
                                                title="Voir détails"
                                            >
                                                <i className="fas fa-eye"></i>
                                            </button>
                                            {visitor.status === 'present' && (
                                                <button
                                                    onClick={() => openCheckoutModal(visitor)}
                                                    className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600"
                                                >
                                                    <i className="fas fa-sign-out-alt mr-1"></i>
                                                    Sortie
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Modal de détails */}
            {selectedVisitor && (
                <VisitorDetail
                    visitor={selectedVisitor}
                    profile={profile}
                    onClose={() => setSelectedVisitor(null)}
                    onUpdate={() => {
                        fetchVisitors();
                        setSelectedVisitor(null);
                    }}
                />
            )}
        </div>
    );
};

export default VisitorList;
