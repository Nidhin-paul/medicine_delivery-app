import React, { useState } from 'react';
import { CloudArrowUpIcon, DocumentCheckIcon, PhotoIcon } from '@heroicons/react/24/outline';
import { uploadAPI } from '../utils/api';
import { useNavigate } from 'react-router-dom';

export default function PrescriptionUpload() {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('prescription', file);

    try {
      await uploadAPI.uploadPrescription(formData);
      // Navigate to order confirmation or medicine list after upload
      // For now, let's go to order page as a placeholder or show success
      alert('Prescription uploaded successfully!');
      navigate('/medicine');
    } catch (err) {
      console.error(err);
      setError('Failed to upload prescription. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Upload Prescription</h1>
        <p className="text-gray-500">Upload your doctor's prescription to place an order</p>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-8">
        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-4 text-center">
            {error}
          </div>
        )}

        <div
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${dragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => document.getElementById('fileInput').click()}
        >
          <input
            type="file"
            id="fileInput"
            className="hidden"
            onChange={handleFileChange}
            accept="image/*,.pdf"
          />

          {file ? (
            <div className="flex flex-col items-center">
              <DocumentCheckIcon className="w-16 h-16 text-green-500 mb-4" />
              <p className="text-lg font-medium text-gray-900">{file.name}</p>
              <p className="text-sm text-gray-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              <button className="mt-4 text-blue-500 hover:text-blue-600 font-medium" onClick={(e) => { e.stopPropagation(); setFile(null); }}>
                Remove File
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center text-blue-500 mb-4">
                <CloudArrowUpIcon className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Drag & Drop or Click to Upload</h3>
              <p className="text-gray-500 text-sm max-w-xs mx-auto">
                Supports JPG, PNG and PDF formats. Max file size 5MB.
              </p>
            </div>
          )}
        </div>

        <div className="mt-8 space-y-4">
          <h4 className="font-bold text-gray-800 mb-2">Valid Prescription Guide:</h4>
          <ul className="space-y-3 text-sm text-gray-600">
            <li className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
              Ensure doctor's details and signature are visible
            </li>
            <li className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
              Patient's name and date should be clear
            </li>
            <li className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
              Avoid blurry or cropped images
            </li>
          </ul>
        </div>

        <div className="mt-8">
          <button
            disabled={!file || uploading}
            onClick={handleUpload}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-xl shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2"
          >
            {uploading ? (
              <span>Uploading...</span>
            ) : (
              <>
                <CloudArrowUpIcon className="w-5 h-5" />
                Upload & Continue
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}