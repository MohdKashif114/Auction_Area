import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { Activity, Clock, FileText, Send, User, List } from 'lucide-react';
import { io } from 'socket.io-client';

export default function AuctionDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Bid Form State
  const [bidForm, setBidForm] = useState({
    supplierName: '',
    freightCharges: '',
    originCharges: '',
    destinationCharges: '',
    transitTime: '',
    quoteValidity: ''
  });

  const fetchData = async () => {
    try {
      const res = await fetch(`http://localhost:3000/api/rfqs/${id}`);
      const result = await res.json();
      setData(result);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const socket = io('http://localhost:3000');
    
    socket.emit('join_auction', id);
    
    socket.on('auction_update', () => {
      fetchData();
    });
    
    return () => socket.disconnect();
  }, [id]);

  const handleBidChange = (e) => {
    const { name, value } = e.target;
    setBidForm(prev => ({ ...prev, [name]: value }));
  };

  const handleBidSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:3000/api/rfqs/${id}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...bidForm,
          freightCharges: Number(bidForm.freightCharges),
          originCharges: Number(bidForm.originCharges),
          destinationCharges: Number(bidForm.destinationCharges)
        })
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Failed to submit bid');
        return;
      }
      setBidForm({ supplierName: '', freightCharges: '', originCharges: '', destinationCharges: '', transitTime: '', quoteValidity: '' });
      // We don't explicitly fetchData() here because the socket will trigger it.
    } catch (err) {
      console.error(err);
      alert('Error submitting bid');
    }
  };

  if (loading || !data) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <p className="text-text-secondary animate-pulse">Loading auction details...</p>
    </div>
  );

  const { rfq, bids, activities } = data;
  const isClosed = rfq.status === 'CLOSED' || rfq.status === 'FORCE_CLOSED';

  const getStatusBadge = (status) => {
    const base = "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider";
    const statusMap = {
      ACTIVE: `${base} bg-success/10 text-success border border-success/20`,
      CLOSED: `${base} bg-white/5 text-text-secondary border border-white/10`,
      FORCE_CLOSED: `${base} bg-danger/10 text-danger border border-danger/20`
    };
    return <span className={statusMap[status] || base}>{status.replace('_', ' ')}</span>;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8">
      
      {/* LEFT COLUMN */}
      <div className="space-y-8">
        
        {/* Header Info */}
        <div className="p-8 border rounded-2xl bg-surface/40 backdrop-blur-sm border-white/5 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-text-primary">{rfq.name}</h2>
            {getStatusBadge(rfq.status)}
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <div className="text-[10px] font-bold uppercase tracking-widest text-text-secondary mb-2">Current Close Time</div>
              <div className="text-lg font-bold text-accent">
                {format(new Date(rfq.bidCloseTime), 'MMM dd, yyyy h:mm:ss a')}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <div className="text-[10px] font-bold uppercase tracking-widest text-text-secondary mb-2">Forced Close Time</div>
              <div className="text-lg font-bold text-danger">
                {format(new Date(rfq.forcedBidCloseTime), 'MMM dd, yyyy h:mm:ss a')}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs font-medium">
            <div className="flex items-center gap-2">
              <span className="text-text-secondary uppercase">Trigger Window:</span> 
              <span className="text-text-primary bg-white/10 px-2 py-0.5 rounded">{rfq.triggerWindowMinutes} min</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-text-secondary uppercase">Extension:</span> 
              <span className="text-text-primary bg-white/10 px-2 py-0.5 rounded">{rfq.extensionDurationMinutes} min</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-text-secondary uppercase">Rule:</span> 
              <span className="text-text-primary bg-white/10 px-2 py-0.5 rounded">{rfq.extensionTrigger.replace(/_/g, ' ')}</span>
            </div>
          </div>
        </div>

        {/* Bids Table */}
        <div className="p-8 border rounded-2xl bg-surface/40 backdrop-blur-sm border-white/5 shadow-2xl">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
            <List size={20} className="text-accent" /> Supplier Rankings
          </h3>
          {bids.length === 0 ? (
            <div className="py-12 text-center bg-white/5 rounded-xl border border-dashed border-white/10">
              <p className="text-text-secondary font-medium italic">No bids submitted yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-text-secondary">Rank</th>
                    <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-text-secondary">Supplier</th>
                    <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-text-secondary text-right">Total Price</th>
                    <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-text-secondary pl-8">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {bids.map(bid => (
                    <tr key={bid.id} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                      <td className="py-4">
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${
                          bid.rank === 1 ? 'bg-accent text-bg' : 'bg-white/10 text-text-primary'
                        }`}>L{bid.rank}</span>
                      </td>
                      <td className="py-4 font-bold text-text-primary">{bid.supplierName}</td>
                      <td className={`py-4 text-right font-bold text-lg ${bid.rank === 1 ? 'text-success' : 'text-text-primary'}`}>
                        ${bid.totalPrice.toLocaleString()}
                      </td>
                      <td className="py-4 pl-8">
                        <div className="text-[10px] text-text-secondary uppercase leading-relaxed">
                          <span className="font-bold">Freight:</span> ${bid.freightCharges} <br/>
                          <span className="font-bold">O/D:</span> ${bid.originCharges} | ${bid.destinationCharges}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Submit Bid Form */}
        {!isClosed && (
          <div className="p-8 border-2 rounded-2xl bg-surface/60 backdrop-blur-sm border-accent/20 shadow-2xl shadow-accent/5">
            <h3 className="text-xl font-bold mb-8 flex items-center gap-3">
              <Send size={20} className="text-accent" /> Submit Quotation
            </h3>
            <form onSubmit={handleBidSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-text-secondary">Supplier / Carrier Name</label>
                <input required type="text" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="supplierName" value={bidForm.supplierName} onChange={handleBidChange} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-text-secondary">Freight ($)</label>
                  <input required type="number" min="0" step="0.01" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="freightCharges" value={bidForm.freightCharges} onChange={handleBidChange} />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-text-secondary">Origin ($)</label>
                  <input required type="number" min="0" step="0.01" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="originCharges" value={bidForm.originCharges} onChange={handleBidChange} />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-text-secondary">Destination ($)</label>
                  <input required type="number" min="0" step="0.01" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="destinationCharges" value={bidForm.destinationCharges} onChange={handleBidChange} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-text-secondary">Transit Time (e.g. 5 Days)</label>
                  <input required type="text" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="transitTime" value={bidForm.transitTime} onChange={handleBidChange} />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-text-secondary">Quote Validity</label>
                  <input required type="date" className="w-full px-4 py-3 border border-white/10 rounded-xl bg-surface/50 text-text-primary focus:outline-none focus:border-accent focus:ring-4 focus:ring-white/5 transition-all" name="quoteValidity" value={bidForm.quoteValidity} onChange={handleBidChange} />
                </div>
              </div>
              <button type="submit" className="w-full px-8 py-4 font-bold rounded-xl bg-accent text-bg hover:bg-accent-hover transition-all transform hover:-translate-y-1 active:translate-y-0 shadow-lg shadow-white/5">
                Submit Bid
              </button>
            </form>
          </div>
        )}
      </div>

      {/* RIGHT COLUMN - ACTIVITY LOG */}
      <div className="lg:sticky lg:top-24 h-fit p-8 border rounded-2xl bg-surface/40 backdrop-blur-sm border-white/5 shadow-2xl">
        <h3 className="text-xl font-bold mb-8 flex items-center gap-3">
          <Activity size={20} className="text-accent" /> Activity Log
        </h3>
        <div className="space-y-6">
          {activities.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-text-secondary font-medium italic">No activity yet.</p>
            </div>
          ) : (
            activities.map(act => (
              <div key={act.id} className="relative pl-6 pb-6 border-l-2 border-white/10 last:pb-0 last:border-l-0">
                <div className="absolute left-[-9px] top-0 w-4 h-4 rounded-full bg-surface border-2 border-accent" />
                <div className="text-[10px] font-bold uppercase tracking-widest text-text-secondary mb-2">
                  {format(new Date(act.createdAt), 'MMM dd, HH:mm:ss')}
                </div>
                <div className={`p-3 rounded-lg border bg-white/5 ${
                  act.type === 'TIME_EXTENDED' ? 'border-accent/30' : 
                  act.type === 'STATUS_CHANGED' ? 'border-danger/30' : 'border-white/5'
                }`}>
                  <strong className="block text-xs font-bold uppercase tracking-wider text-text-primary mb-1">
                    {act.type.replace('_', ' ')}
                  </strong>
                  <span className="text-xs text-text-secondary leading-relaxed">{act.reason}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
