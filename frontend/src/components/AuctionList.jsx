import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { TrendingDown, Calendar } from 'lucide-react';
import { io } from 'socket.io-client';

export default function AuctionList() {
  const [rfqs, setRfqs] = useState([]);
  const navigate = useNavigate();

  const fetchRfqs = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/rfqs');
      const data = await res.json();
      setRfqs(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRfqs();
    const socket = io('http://localhost:3000');
    socket.on('rfq_list_update', () => {
      fetchRfqs();
    });
    return () => socket.disconnect();
  }, []);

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
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-white to-white/40 bg-clip-text text-transparent">
          Active Auctions
        </h2>
        <button 
          className="px-6 py-3 font-bold transition-all rounded-lg bg-accent text-bg hover:bg-accent-hover hover:-translate-y-0.5 active:translate-y-0"
          onClick={() => navigate('/create')}
        >
          Create RFQ
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {rfqs.map(rfq => (
          <div 
            key={rfq.id} 
            className="flex flex-col p-6 transition-all border cursor-pointer rounded-2xl bg-surface/40 backdrop-blur-sm border-white/5 hover:border-white/20 hover:bg-surface/60 group"
            onClick={() => navigate(`/auction/${rfq.id}`)}
          >
            <div className="flex items-start justify-between mb-6">
              <h3 className="text-xl font-bold tracking-tight text-text-primary group-hover:text-accent transition-colors">
                {rfq.name}
              </h3>
              {getStatusBadge(rfq.status)}
            </div>

            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-3 text-text-secondary">
                <Calendar size={16} className="text-accent" />
                <span className="text-sm font-medium">
                  Closes: <strong className="text-text-primary">{format(new Date(rfq.bidCloseTime), 'MMM dd, h:mm a')}</strong>
                </span>
              </div>

              <div className="flex items-center gap-3 text-text-secondary">
                <TrendingDown size={16} className="text-success" />
                <span className="text-sm font-medium">
                  Lowest Bid: <strong className="text-lg text-success">
                    {rfq.lowestBidAmount ? `$${rfq.lowestBidAmount.toLocaleString()}` : 'No bids yet'}
                  </strong>
                </span>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-white/5 text-[10px] font-medium uppercase tracking-widest text-text-primary">
              Forced Close: {format(new Date(rfq.forcedBidCloseTime), 'MMM dd, h:mm a')}
            </div>
          </div>
        ))}
        {rfqs.length === 0 && (
          <div className="flex flex-col items-center justify-center p-12 text-center col-span-full bg-white/5 rounded-3xl border border-dashed border-white/10">
            <p className="text-text-secondary font-medium italic">No auctions found. Create one to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
