import React, { useRef, useEffect, useState } from 'react';
import { verifyQRCode, checkInAudience } from '../../services/audienceService';
import { useModal } from '../../hooks/useModal';
import ConfirmModal from '../Common/ConfirmModal';
import AlertModal from '../Common/AlertModal';

const QRCodeScanner = ({ onClose, onScanSuccess }) => {
  const videoRef = useRef(null);
  const [error, setError] = useState('');
  const [scannedData, setScannedData] = useState(null);
  const streamRef = useRef(null);
  const { confirmModal, alertModal, showConfirm, showAlert } = useModal();

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' } // Caméra arrière de préférence
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Impossible d\'accéder à la caméra. Veuillez autoriser l\'accès.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const handleManualInput = async () => {
    const qrData = window.prompt('Entrez les données du QR code ou l\'ID de la demande:');
    
    if (!qrData) return;

    try {
      // Si c'est un JSON string
      let dataToVerify = qrData;
      try {
        JSON.parse(qrData);
      } catch (e) {
        // Si ce n'est pas du JSON, créer un objet avec l'ID
        dataToVerify = JSON.stringify({ requestId: qrData });
      }

      const response = await verifyQRCode(dataToVerify);
      
      if (response.success && response.data) {
        setScannedData(response.data);
        
        // Si la demande est confirmée, proposer le check-in
        if (response.data.status === 'confirmed') {
          const checkIn = await showConfirm({
            title: 'Demande validée',
            message: (
              <>
                <p className="mb-3">
                  Demande validée pour <strong>{response.data.requester_name}</strong>
                </p>
                <div className="bg-gray-50 p-3 rounded-lg mb-3">
                  <p className="text-sm"><strong>Service:</strong> {response.data.service_name}</p>
                  <p className="text-sm"><strong>Date:</strong> {response.data.scheduled_date} à {response.data.scheduled_time}</p>
                </div>
                <p className="font-medium">Marquer l'arrivée ?</p>
              </>
            ),
            type: 'info',
            confirmText: 'Marquer l\'arrivée',
            cancelText: 'Annuler'
          });

          if (checkIn) {
            try {
              const checkInResponse = await checkInAudience(response.data.id, 'qr_code');
              if (checkInResponse.success) {
                showAlert({
                  title: 'Succès',
                  message: 'Arrivée enregistrée avec succès',
                  type: 'success'
                });
                if (onScanSuccess) {
                  onScanSuccess(response.data);
                }
              }
            } catch (err) {
              showAlert({
                title: 'Erreur',
                message: 'Erreur lors de l\'enregistrement: ' + err.message,
                type: 'error'
              });
            }
          }
        } else {
          showAlert({
            title: 'Information',
            message: `Statut: ${response.data.status}. Cette demande ne peut pas être checkée.`,
            type: 'warning'
          });
        }
      } else {
        showAlert({
          title: 'Erreur',
          message: 'QR code invalide ou demande non trouvée',
          type: 'error'
        });
      }
    } catch (err) {
      console.error('Error verifying QR code:', err);
      showAlert({
        title: 'Erreur',
        message: 'Erreur lors de la vérification du QR code',
        type: 'error'
      });
    }
  };

  // Note: Pour un vrai scanner QR, vous devrez installer une bibliothèque comme
  // html5-qrcode ou react-qr-reader. Pour l'instant, on utilise l'input manuel.

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Scanner QR Code</h2>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="text-gray-400 hover:text-gray-600"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Zone de scan */}
        <div className="mb-6">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full rounded-lg border-2 border-gray-300"
            style={{ maxHeight: '400px' }}
          />
          <p className="text-sm text-gray-600 mt-2 text-center">
            Pointez la caméra vers le QR code
          </p>
        </div>

        {/* Input manuel */}
        <div className="border-t border-gray-200 pt-4">
          <p className="text-sm text-gray-600 mb-2">Ou entrez manuellement:</p>
          <button
            onClick={handleManualInput}
            className="w-full bg-gray-200 text-gray-800 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
          >
            <i className="fas fa-keyboard mr-2"></i>
            Entrer manuellement
          </button>
        </div>

        {/* Résultat du scan */}
        {scannedData && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
            <h3 className="font-semibold text-green-800 mb-2">QR Code vérifié</h3>
            <div className="text-sm text-green-700">
              <p><strong>Demandeur:</strong> {scannedData.requester_name}</p>
              <p><strong>Service:</strong> {scannedData.service_name}</p>
              <p><strong>Date:</strong> {scannedData.scheduled_date} à {scannedData.scheduled_time}</p>
              <p><strong>Statut:</strong> {scannedData.status}</p>
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-4">
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>

      {/* Modales réutilisables */}
      <ConfirmModal {...confirmModal} />
      <AlertModal {...alertModal} />
    </div>
  );
};

export default QRCodeScanner;

