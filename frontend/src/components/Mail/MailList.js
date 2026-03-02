import React, { useState, useEffect } from 'react';
import { isAdminRoleSync, fetchRoles } from '../../services/roleService';
import { supabase } from '../../services/supabase';
import MailForm from './MailForm';
import MailDetail from './MailDetail';

const MailList = ({ profile }) => {
    const [mails, setMails] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [selectedMail, setSelectedMail] = useState(null);
    const [activeTab, setActiveTab] = useState('incoming'); // incoming, outgoing
    const [filter, setFilter] = useState('');
    const [rolesCache, setRolesCache] = useState([]);

    useEffect(() => {
        fetchMails();
        // Charger les rôles pour les vérifications
        fetchRoles().then(setRolesCache).catch(console.error);
    }, [activeTab]);

    const fetchMails = async () => {
        try {
            setLoading(true);
            let query = supabase
                .from('mail_entries')
                .select('*')
                .eq('type', activeTab)
                .order('created_at', { ascending: false });

            if (profile?.entity_id && !isAdminRoleSync(profile?.role, rolesCache)) {
                // query = query.eq('entity_id', profile.entity_id);
            }

            const { data, error } = await query;

            if (error) throw error;
            setMails(data || []);
        } catch (error) {
            console.error('Error fetching mails:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredMails = mails.filter(m =>
        m.subject.toLowerCase().includes(filter.toLowerCase()) ||
        m.reference_number.toLowerCase().includes(filter.toLowerCase()) ||
        (m.sender && m.sender.toLowerCase().includes(filter.toLowerCase())) ||
        (m.recipient && m.recipient.toLowerCase().includes(filter.toLowerCase()))
    );

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Gestion des Courriers</h1>
                <button
                    onClick={() => setShowForm(true)}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                >
                    <i className="fas fa-plus mr-2"></i> Nouveau Courrier
                </button>
            </div>

            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <MailForm
                            type={activeTab}
                            onClose={() => { setShowForm(false); fetchMails(); }}
                        />
                    </div>
                </div>
            )}

            <div className="flex mb-6 space-x-4 border-b border-gray-200">
                <button
                    className={`pb-2 px-4 font-medium transition-colors ${activeTab === 'incoming'
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                    onClick={() => setActiveTab('incoming')}
                >
                    <i className="fas fa-inbox mr-2"></i> Entrants
                </button>
                <button
                    className={`pb-2 px-4 font-medium transition-colors ${activeTab === 'outgoing'
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                    onClick={() => setActiveTab('outgoing')}
                >
                    <i className="fas fa-paper-plane mr-2"></i> Sortants
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-md p-4 mb-6">
                <div className="relative">
                    <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
                    <input
                        type="text"
                        placeholder="Rechercher par objet, référence, expéditeur..."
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
                            <th className="p-4 font-semibold text-gray-600">Référence</th>
                            <th className="p-4 font-semibold text-gray-600">Date</th>
                            <th className="p-4 font-semibold text-gray-600">Objet</th>
                            <th className="p-4 font-semibold text-gray-600">
                                {activeTab === 'incoming' ? 'Expéditeur' : 'Destinataire'}
                            </th>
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
                        ) : filteredMails.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="p-8 text-center text-gray-500">Aucun courrier trouvé.</td>
                            </tr>
                        ) : (
                            filteredMails.map((mail) => (
                                <tr key={mail.id} className="border-t border-gray-100 hover:bg-gray-50">
                                    <td className="p-4 font-mono text-sm text-gray-600">{mail.reference_number}</td>
                                    <td className="p-4 text-gray-600">
                                        {new Date(mail.created_at).toLocaleDateString()}
                                    </td>
                                    <td className="p-4 font-medium text-gray-800">{mail.subject}</td>
                                    <td className="p-4 text-gray-600">
                                        {activeTab === 'incoming' ? mail.sender : mail.recipient}
                                    </td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${mail.classification === 'secret' ? 'bg-red-100 text-red-800' :
                                            mail.classification === 'confidentiel' ? 'bg-orange-100 text-orange-800' :
                                                'bg-green-100 text-green-800'
                                            }`}>
                                            {mail.classification}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                            {mail.status}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <button 
                                            onClick={() => setSelectedMail(mail)}
                                            className="text-gray-500 hover:text-primary mr-2"
                                            title="Voir détails"
                                        >
                                            <i className="fas fa-eye"></i>
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Modal de détails */}
            {selectedMail && (
                <MailDetail
                    mail={selectedMail}
                    profile={profile}
                    onClose={() => setSelectedMail(null)}
                    onUpdate={() => {
                        fetchMails();
                        setSelectedMail(null);
                    }}
                />
            )}
        </div>
    );
};

export default MailList;
