import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react'; // Added Icons
// --- PASTE THIS HERE (No 'export' needed if it's in the same file) ---
interface Due {
  id: string;
  name: string;
  amount: number;
  type: 'borrowed' | 'lent';
  description: string;
  date: string;
}

const DuesPage: React.FC = () => {
  const [dues, setDues] = useState<Due[]>([]);
  const [activeTab, setActiveTab] = useState<'lent' | 'borrowed'>('lent');
  
  // Form State
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null); // Track if we are editing
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newDesc, setNewDesc] = useState('');

  // Load data
  useEffect(() => {
    const savedDues = localStorage.getItem('campusSpend_dues');
    if (savedDues) {
      setDues(JSON.parse(savedDues));
    }
  }, []);

  // Save data
  useEffect(() => {
    localStorage.setItem('campusSpend_dues', JSON.stringify(dues));
  }, [dues]);

  // Handle Save (Create OR Update)
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newAmount) return;

    if (editingId) {
      // --- UPDATE EXISTING ---
      setDues(dues.map(d => d.id === editingId ? {
        ...d,
        name: newName,
        amount: parseFloat(newAmount),
        description: newDesc,
        // We generally don't change 'type' or 'date' during simple edit, 
        // but you can if needed.
      } : d));
      setEditingId(null);
    } else {
      // --- CREATE NEW ---
      const newDue: Due = {
        id: Date.now().toString(),
        name: newName,
        amount: parseFloat(newAmount),
        type: activeTab,
        description: newDesc,
        date: new Date().toLocaleDateString(),
      };
      setDues([newDue, ...dues]);
    }

    // Reset Form
    setNewName('');
    setNewAmount('');
    setNewDesc('');
    setShowForm(false);
  };

  // Open Form for Editing
  const handleEdit = (due: Due) => {
    setEditingId(due.id);
    setNewName(due.name);
    setNewAmount(due.amount.toString());
    setNewDesc(due.description);
    setShowForm(true);
  };

  // Open Form for Creating
  const handleCreate = () => {
    setEditingId(null);
    setNewName('');
    setNewAmount('');
    setNewDesc('');
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this record permanently?')) {
      setDues(dues.filter(d => d.id !== id));
    }
  };

  const handleSettle = (id: string) => {
      // Mark as settled (delete for now, or you could add an 'isSettled' flag later)
      if (window.confirm('Mark this as settled/paid?')) {
        setDues(dues.filter(d => d.id !== id));
      }
  };

  const filteredDues = dues.filter(due => due.type === activeTab);
  const totalAmount = filteredDues.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="min-h-screen bg-slate-900 text-white pb-24 p-4">
      
      {/* Header Section */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-6 text-purple-400">Dues & Debts</h1>
        
        {/* Toggle Tabs */}
        <div className="flex bg-slate-800 p-1 rounded-xl mb-6">
          <button 
            className={`flex-1 py-3 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'lent' 
                ? 'bg-purple-600 text-white shadow-lg' 
                : 'text-slate-400 hover:text-white'
            }`}
            onClick={() => setActiveTab('lent')}
          >
            Pending (Get)
          </button>
          <button 
            className={`flex-1 py-3 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'borrowed' 
                ? 'bg-purple-600 text-white shadow-lg' 
                : 'text-slate-400 hover:text-white'
            }`}
            onClick={() => setActiveTab('borrowed')}
          >
            Debts (Pay)
          </button>
        </div>

        {/* Total Card */}
        <div className={`p-6 rounded-2xl shadow-xl mb-6 ${
          activeTab === 'lent' 
            ? 'bg-gradient-to-r from-blue-600 to-purple-600' 
            : 'bg-gradient-to-r from-orange-500 to-red-600'
        }`}>
          <p className="text-white/80 text-sm font-medium uppercase tracking-wider mb-1">
            Total {activeTab === 'lent' ? 'To Receive' : 'To Pay'}
          </p>
          <h2 className="text-4xl font-bold text-white">₹{totalAmount}</h2>
        </div>
      </div>

      {/* --- ACTION BAR (New Add Button) --- */}
      <div className="flex justify-end mb-4">
        <button 
          onClick={handleCreate}
          className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium shadow-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add {activeTab === 'lent' ? 'Pending' : 'Debt'}
        </button>
      </div>

      {/* List Section */}
      <div className="space-y-3">
        {filteredDues.length === 0 ? (
          <div className="text-center text-slate-500 mt-10">
            <p>No records yet.</p>
          </div>
        ) : (
          filteredDues.map((due) => (
            <div key={due.id} className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex justify-between items-center group">
              <div>
                <h3 className="font-bold text-gray-100">{due.name}</h3>
                <p className="text-xs text-gray-400">{due.description} • {due.date}</p>
              </div>
              
              <div className="text-right flex flex-col items-end gap-1">
                <p className={`font-bold text-lg ${
                  activeTab === 'lent' ? 'text-green-400' : 'text-red-400'
                }`}>
                  ₹{due.amount}
                </p>

                {/* Action Buttons Row */}
                <div className="flex items-center gap-3 mt-1">
                  <button 
                    onClick={() => handleEdit(due)} 
                    className="text-slate-400 hover:text-purple-400 transition-colors"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleSettle(due.id)}
                    className="text-xs font-medium text-purple-400 hover:text-purple-300 underline"
                  >
                    Settle
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* --- FORM MODAL (Updated for Edit) --- */}
      {showForm && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 z-50">
          <div className="bg-slate-800 border border-slate-700 w-full max-w-sm rounded-2xl p-6 shadow-2xl">
            <h3 className="text-xl font-bold mb-4 text-white">
              {editingId ? 'Edit Entry' : `Add ${activeTab === 'lent' ? 'Pending' : 'Debt'}`}
            </h3>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Person Name</label>
                <input 
                  type="text" 
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg p-3 focus:ring-2 focus:ring-purple-500 outline-none placeholder-gray-600"
                  placeholder="e.g. Rahul"
                  required 
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Amount (₹)</label>
                <input 
                  type="number" 
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg p-3 focus:ring-2 focus:ring-purple-500 outline-none placeholder-gray-600"
                  placeholder="0.00"
                  required 
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Description</label>
                <input 
                  type="text" 
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg p-3 focus:ring-2 focus:ring-purple-500 outline-none placeholder-gray-600"
                  placeholder="e.g. Lunch bill"
                />
              </div>

              <div className="flex gap-3 mt-6">
                <button 
                  type="button" 
                  onClick={() => setShowForm(false)}
                  className="flex-1 py-3 text-gray-400 hover:bg-slate-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-500 font-bold transition-colors"
                >
                  {editingId ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DuesPage;