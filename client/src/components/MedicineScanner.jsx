import React, { useState, useRef } from 'react';
import { CameraIcon, PhotoIcon, XMarkIcon, CheckCircleIcon, ArrowPathIcon } from '@heroicons/react/24/solid';
import { recognitionAPI } from '../utils/api';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';

export default function MedicineScanner() {
    const [imagePreview, setImagePreview] = useState(null);
    const [file, setFile] = useState(null);
    const [scanning, setScanning] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);
    const { addToCart } = useCart();
    const navigate = useNavigate();

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setImagePreview(URL.createObjectURL(selectedFile));
            setResult(null);
            setError(null);
        }
    };

    const handleScan = async () => {
        if (!file) return;

        setScanning(true);
        setError(null);

        const formData = new FormData();
        formData.append('image', file);

        try {
            const { data } = await recognitionAPI.identify(formData);
            setResult(data.data);
        } catch (err) {
            console.error(err);
            setError("Could not identify medicine. Please try again or clear image.");
        } finally {
            setScanning(false);
        }
    };

    const handleAddToCart = () => {
        if (result && result.medicine) {
            addToCart(result.medicine);
            alert(`${result.medicine.name} added to cart!`);
            navigate('/cart');
        }
    };

    return (
        <div className="container mx-auto px-4 py-8 pb-24">
            <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">Smart Medicine Scanner</h1>

            <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
                {/* Upload Area */}
                <div className="relative h-64 bg-gray-50 flex flex-col items-center justify-center border-b border-gray-100">
                    {imagePreview ? (
                        <>
                            <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                            <button
                                onClick={() => {
                                    setImagePreview(null);
                                    setFile(null);
                                    setResult(null);
                                    if (fileInputRef.current) fileInputRef.current.value = "";
                                }}
                                className="absolute top-4 right-4 bg-white p-2 rounded-full shadow-md text-gray-500 hover:text-red-500"
                            >
                                <XMarkIcon className="w-6 h-6" />
                            </button>
                        </>
                    ) : (
                        <div className="text-center p-6">
                            <div className="w-20 h-20 bg-blue-100 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CameraIcon className="w-10 h-10" />
                            </div>
                            <p className="text-gray-500 mb-4">Snap a photo or upload an image of your medicine</p>
                            <button
                                onClick={() => fileInputRef.current.click()}
                                className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-blue-500/30 active:scale-95 transition-transform"
                            >
                                Open Camera / Gallery
                            </button>
                            <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                ref={fileInputRef}
                                className="hidden"
                                onChange={handleFileChange}
                            />
                        </div>
                    )}
                </div>

                {/* Actions & Results */}
                <div className="p-6">
                    {file && !result && !scanning && (
                        <button
                            onClick={handleScan}
                            className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                        >
                            <ArrowPathIcon className="w-6 h-6" />
                            Identify Medicine
                        </button>
                    )}

                    {scanning && (
                        <div className="text-center py-4">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
                            <p className="text-gray-500 font-medium">Analyzing image using AI...</p>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-50 text-red-600 p-4 rounded-xl text-center font-medium">
                            {error}
                        </div>
                    )}

                    {result && (
                        <div className="bg-green-50 border border-green-200 rounded-xl p-6 animate-fade-in-up">
                            <div className="flex items-center gap-3 mb-4">
                                <CheckCircleIcon className="w-8 h-8 text-green-500" />
                                <div>
                                    <h3 className="font-bold text-gray-800 text-lg">Medicine Detected!</h3>
                                    <p className="text-sm text-green-600 font-medium">Confidence: {(result.confidence * 100).toFixed(0)}%</p>
                                </div>
                            </div>

                            <div className="bg-white p-4 rounded-lg shadow-sm mb-4 flex gap-4 items-center">
                                <div className="w-16 h-16 bg-gray-100 rounded-md shrink-0 flex items-center justify-center overflow-hidden">
                                    {result.medicine.image !== 'no-photo.jpg' ? (
                                        <img src={`http://localhost:5000/uploads/${result.medicine.image}`} alt={result.medicine.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <span className="text-xs text-gray-400">IMG</span>
                                    )}
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-900">{result.medicine.name}</h4>
                                    <p className="text-gray-500 text-sm">{result.medicine.category}</p>
                                    <div className="text-blue-600 font-bold">₹{result.medicine.price}</div>
                                </div>
                            </div>

                            <button
                                onClick={handleAddToCart}
                                className="w-full bg-green-600 text-white py-3 rounded-xl font-bold shadow-lg shadow-green-500/30 hover:bg-green-700 transition-colors"
                            >
                                Add to Cart
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="max-w-md mx-auto mt-8 text-center text-gray-400 text-sm">
                <p>Note: AI analysis may vary. Always verify the detected medicine before ordering.</p>
            </div>
        </div>
    );
}
