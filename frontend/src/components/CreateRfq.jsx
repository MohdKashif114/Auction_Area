import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function CreateRfq() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    bidStartTime: '',
    bidCloseTime: '',
    forcedBidCloseTime: '',
    pickupDate: '',
    triggerWindowMinutes: 10,
    extensionDurationMinutes: 5,
    extensionTrigger: 'ANY_BID'
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // basic cleanup and validation
    try {
      const res = await fetch('http://localhost:3000/api/rfqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          triggerWindowMinutes: Number(formData.triggerWindowMinutes),
          extensionDurationMinutes: Number(formData.extensionDurationMinutes)
        })
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Failed to create RFQ');
        return;
      }
      navigate('/');
    } catch (err) {
      console.error(err);
      alert('Error creating RFQ');
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-8 border rounded-2xl bg-surface/40 backdrop-blur-sm border-white/5 shadow-2xl">
      <h2 className="text-3xl font-bold tracking-tight mb-8 bg-gradient-to-r from-white to-white/40 bg-clip-text text-transparent">
        Create British Auction RFQ
      </h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-text-secondary">RFQ Name / Reference ID</label>
          <input 
            required 
            type="text" 
            className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all placeholder:text-white/20" 
            name="name" 
            value={formData.name} 
            onChange={handleChange} 
            placeholder="e.g. Freight to NY" 
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-text-secondary">Bid Start Time</label>
            <input required type="datetime-local" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="bidStartTime" value={formData.bidStartTime} onChange={handleChange} />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-text-secondary">Bid Close Time</label>
            <input required type="datetime-local" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="bidCloseTime" value={formData.bidCloseTime} onChange={handleChange} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-text-secondary">Forced Bid Close Time</label>
            <input required type="datetime-local" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="forcedBidCloseTime" value={formData.forcedBidCloseTime} onChange={handleChange} />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-text-secondary">Pickup / Service Date</label>
            <input required type="date" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="pickupDate" value={formData.pickupDate} onChange={handleChange} />
          </div>
        </div>

        <div className="pt-6 border-t border-white/5">
          <h3 className="text-xl font-bold text-text-primary mb-6">British Auction Configuration</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-text-secondary">Trigger Window (Minutes)</label>
              <input required type="number" min="1" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="triggerWindowMinutes" value={formData.triggerWindowMinutes} onChange={handleChange} />
              <p className="text-[10px] text-white/30 uppercase font-bold tracking-wider">Time before close to monitor activity</p>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-text-secondary">Extension Duration (Minutes)</label>
              <input required type="number" min="1" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="extensionDurationMinutes" value={formData.extensionDurationMinutes} onChange={handleChange} />
              <p className="text-[10px] text-white/30 uppercase font-bold tracking-wider">Extra time added if triggered</p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-text-secondary">Extension Trigger</label>
            <select required className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all appearance-none" name="extensionTrigger" value={formData.extensionTrigger} onChange={handleChange}>
              <option value="ANY_BID" className="bg-surface">Any Bid Received in Trigger Window</option>
              <option value="ANY_RANK_CHANGE" className="bg-surface">Any Supplier Rank Change in Trigger Window</option>
              <option value="L1_RANK_CHANGE" className="bg-surface">Lowest Bidder (L1) Change in Trigger Window</option>
            </select>
          </div>
        </div>

        <button type="submit" className="w-full mt-4 px-8 py-4 font-bold rounded-xl bg-accent text-bg hover:bg-accent-hover transition-all transform hover:-translate-y-1 active:translate-y-0 shadow-lg shadow-white/5">
          Create RFQ Auction
        </button>
      </form>
    </div>
  );
}
