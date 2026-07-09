import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { medicinesAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { PlusIcon, FunnelIcon, ShoppingBagIcon, TrashIcon } from '@heroicons/react/24/outline';

const CATEGORIES = ['All', 'Pain Relief', 'Diabetes Care', 'Wellness', 'Skin Care', 'Baby Care'];

export default function MedicineList() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user } = useAuth();

  // Parse query params
  const searchParams = new URLSearchParams(location.search);
  const categoryParam = searchParams.get('category');
  const searchParam = searchParams.get('search');

  const [selectedCategory, setSelectedCategory] = useState(categoryParam || 'All');

  // Add Medicine Form State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMed, setNewMed] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category: 'Pain Relief',
    manufacturer: '',
    expiryDate: '',
    prescriptionRequired: false,
    offerPrice: ''
  });

  useEffect(() => {
    // Sync local state with URL param if it changes
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    } else if (!searchParam) {
      // Only reset to All if not searching (to preserve search context if category isn't specified)
      setSelectedCategory('All');
    }
  }, [categoryParam, searchParam]);

  useEffect(() => {
    fetchMedicines();
  }, [searchParam, selectedCategory]);

  const fetchMedicines = async () => {
    setLoading(true);
    try {
      let res;
      if (searchParam) {
        // Server-side search
        res = await medicinesAPI.search(searchParam);
      } else if (selectedCategory !== 'All') {
        // Server-side category filter
        res = await medicinesAPI.getByCategory(selectedCategory, { limit: 100 });
      } else {
        // Fetch all (with higher limit)
        res = await medicinesAPI.getAll({ limit: 100 });
      }

      const data = res.data;
      const meds = Array.isArray(data) ? data : data.data || [];
      setMedicines(meds);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch medicines');
      setLoading(false);
    }
  };

  const updateCategory = (cat) => {
    setSelectedCategory(cat);
    if (cat === 'All') {
      navigate('/medicine');
    } else {
      navigate(`/medicine?category=${encodeURIComponent(cat)}`);
    }
  };

  const filteredMedicines = medicines;

  const handleAddToCart = (med) => {
    if (med.stock === 0) return alert("Out of Stock");
    addToCart(med);
    alert(`${med.name} added to cart!`);
  };

  const updateStock = async (id, newStock) => {
    try {
      if (newStock < 0) return;
      await medicinesAPI.update(id, { stock: parseInt(newStock) });
      // Refresh local state without full refetch for speed
      setMedicines(prev => prev.map(m => m._id === id ? { ...m, stock: parseInt(newStock) } : m));
    } catch (error) {
      alert('Failed to update stock');
    }
  };

  const updatePrice = async (id, price, offerPrice) => {
    try {
      const payload = { price: parseFloat(price) };
      if (offerPrice !== '' && offerPrice !== null) {
        payload.offerPrice = parseFloat(offerPrice);
      } else {
        payload.offerPrice = null; // Remove offer if empty
      }

      await medicinesAPI.update(id, payload);

      setMedicines(prev => prev.map(m => m._id === id ? { ...m, ...payload } : m));
    } catch (error) {
      console.error("Failed to update price", error);
      // alert('Failed to update price'); // Optional: Don't spam alerts on every keystroke
    }
  };

  const handleAddMedicine = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...newMed };
      // Parse numbers
      payload.price = parseFloat(payload.price);
      payload.stock = parseInt(payload.stock);

      // Handle offerPrice
      if (payload.offerPrice !== '' && payload.offerPrice !== null) {
        payload.offerPrice = parseFloat(payload.offerPrice);
      } else {
        delete payload.offerPrice;
      }

      await medicinesAPI.create(payload);
      alert('Medicine added successfully');
      setShowAddModal(false);
      setNewMed({
        name: '', description: '', price: '', stock: '', category: 'Pain Relief',
        manufacturer: '', expiryDate: '', prescriptionRequired: false, offerPrice: ''
      });
      fetchMedicines();
    } catch (error) {
      console.error(error);
      alert('Failed to add medicine');
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      try {
        await medicinesAPI.delete(id);
        setMedicines(prev => prev.filter(m => m._id !== id));
      } catch (error) {
        alert('Failed to delete medicine');
      }
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-500"></div>
    </div>
  );

  if (error) return (
    <div className="text-center text-red-500 p-8 shadow-sm bg-red-50 rounded-xl m-4">
      {error}
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            Medicines
            {user?.role === 'admin' && (
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-violet-600 text-white p-2 rounded-full hover:bg-violet-700 transition shadow-sm"
                title="Add New Medicine"
              >
                <PlusIcon className="w-5 h-5" />
              </button>
            )}
          </h1>
          <p className="text-gray-500 mt-1">
            {searchParam ? `Search results for "${searchParam}"` : 'Browse our collection of quality healthcare products'}
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex overflow-x-auto pb-2 gap-2 w-full md:w-auto no-scrollbar">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => updateCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${selectedCategory === cat
                ? 'bg-violet-600 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filteredMedicines.length === 0 ? (
        <div className="text-center py-20 bg-gray-50 rounded-2xl">
          <FunnelIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">No medicines found</h3>
          <p className="text-gray-500">Try selecting a different category or search term.</p>
          {searchParam && (
            <button onClick={() => navigate('/medicine')} className="mt-4 text-violet-600 font-medium hover:underline">
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredMedicines.map((med) => (
            <div key={med._id || med.id} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-lg transition-all border border-gray-100 group flex flex-col h-full">
              <div className="aspect-square bg-gray-100 rounded-xl mb-4 relative overflow-hidden flex items-center justify-center shrink-0">
                {med.image && med.image !== 'no-photo.jpg' ? (
                  <img src={`http://localhost:5000/uploads/${med.image}`} alt={med.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-4">
                    <div className="w-16 h-16 mx-auto bg-violet-100 rounded-full flex items-center justify-center text-violet-500 mb-2">
                      <span className="text-xl font-bold">Rx</span>
                    </div>
                  </div>
                )}
                <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg text-xs font-bold text-violet-600 shadow-sm">
                  {med.category}
                </div>
                {user?.role === 'admin' && (
                  <button
                    onClick={() => handleDelete(med._id, med.name)}
                    className="absolute top-2 left-2 bg-red-100 text-red-600 p-1.5 rounded-lg hover:bg-red-200 transition"
                    title="Delete Medicine"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-col flex-grow">
                <h3 className="font-bold text-gray-800 text-lg mb-1 truncate" title={med.name}>{med.name}</h3>
                <p className="text-gray-500 text-sm mb-3 line-clamp-2 min-h-[2.5rem]">{med.description}</p>


                <div className="mt-auto pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="text-gray-400 text-xs block">Price</span>
                      {med.offerPrice && med.offerPrice < med.price ? (
                        <div>
                          <span className="text-xl font-bold text-red-600 mr-2">₹{med.offerPrice?.toFixed(2)}</span>
                          <span className="text-sm text-gray-400 line-through">₹{med.price?.toFixed(2)}</span>
                        </div>
                      ) : (
                        <span className="text-xl font-bold text-gray-900">₹{med.price?.toFixed(2)}</span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className={`text-xs font-bold px-2 py-1 rounded ${med.stock > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {med.stock > 0 ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </div>
                  </div>

                  {user?.role === 'admin' && (
                    <>
                      <div className="bg-gray-50 p-2 rounded-lg border border-gray-200 mt-2 mb-2">
                        <label className="text-xs font-bold text-gray-500 block mb-1">Manage Stock</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:border-violet-500 outline-none"
                            value={med.stock}
                            onChange={(e) => updateStock(med._id, e.target.value)}
                          />
                          <button
                            onClick={() => updateStock(med._id, 0)}
                            className="text-xs text-red-600 font-medium hover:underline whitespace-nowrap"
                            title="Set to 0 (Out of Stock)"
                          >
                            Clear
                          </button>
                        </div>
                      </div>

                      <div className="bg-gray-50 p-2 rounded-lg border border-gray-200 mt-2 mb-2">
                        <label className="text-xs font-bold text-gray-500 block mb-1">Pricing (MRP / Offer)</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            placeholder="MRP"
                            className="w-1/2 px-2 py-1 text-sm border border-gray-300 rounded focus:border-violet-500 outline-none"
                            value={med.price}
                            onChange={(e) => updatePrice(med._id, e.target.value, med.offerPrice)}
                          />
                          <input
                            type="number"
                            placeholder="Offer"
                            className="w-1/2 px-2 py-1 text-sm border border-gray-300 rounded focus:border-violet-500 outline-none"
                            value={med.offerPrice || ''}
                            onChange={(e) => updatePrice(med._id, med.price, e.target.value)}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <button
                    onClick={() => handleAddToCart(med)}
                    disabled={med.stock === 0}
                    className={`w-full py-2.5 rounded-xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2 ${med.stock > 0
                      ? 'bg-violet-500 hover:bg-violet-600 text-white shadow-violet-500/30'
                      : 'bg-gray-300 cursor-not-allowed text-gray-500'
                      }`}
                  >
                    <ShoppingBagIcon className="w-5 h-5" />
                    <span className="font-bold text-sm">
                      {med.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {/* Add Medicine Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          {/* ... Modal content ... */}
          {/* I will use the exact logic from previous but ensure it is inside the main div */}
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h2 className="text-xl font-bold text-gray-800">Add New Medicine</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <span className="text-2xl">&times;</span>
              </button>
            </div>

            <form onSubmit={handleAddMedicine} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input required type="text" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none"
                    value={newMed.name} onChange={e => setNewMed({ ...newMed, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Manufacturer</label>
                  <input required type="text" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none"
                    value={newMed.manufacturer} onChange={e => setNewMed({ ...newMed, manufacturer: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none"
                    value={newMed.category} onChange={e => setNewMed({ ...newMed, category: e.target.value })}>
                    {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                  <input required type="date" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none"
                    value={newMed.expiryDate} onChange={e => setNewMed({ ...newMed, expiryDate: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹)</label>
                  <input required type="number" min="0" step="0.01" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none"
                    value={newMed.price} onChange={e => setNewMed({ ...newMed, price: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Offer Price (Optional)</label>
                  <input type="number" min="0" step="0.01" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none"
                    value={newMed.offerPrice} onChange={e => setNewMed({ ...newMed, offerPrice: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Initial Stock</label>
                  <input required type="number" min="0" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none"
                    value={newMed.stock} onChange={e => setNewMed({ ...newMed, stock: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea required rows="3" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none"
                  value={newMed.description} onChange={e => setNewMed({ ...newMed, description: e.target.value })}></textarea>
              </div>

              <div className="flex items-center gap-2">
                <input type="checkbox" id="presReq" className="w-4 h-4 text-violet-600 rounded"
                  checked={newMed.prescriptionRequired} onChange={e => setNewMed({ ...newMed, prescriptionRequired: e.target.checked })} />
                <label htmlFor="presReq" className="text-sm text-gray-700">Prescription Required</label>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                <button type="submit" className="px-6 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 font-medium shadow-lg shadow-violet-500/30">Add Medicine</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}