import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import CreateRfq from './components/CreateRfq';
import AuctionList from './components/AuctionList';
import AuctionDetails from './components/AuctionDetails';
import { Gavel, List, PlusCircle } from 'lucide-react';

function Navigation() {
  const location = useLocation();
  
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between px-8 py-4 border-b bg-surface border-border">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary">
        <Gavel className="text-accent" />
        Auction Area
      </h1>
      <nav className="flex gap-4">
        <Link 
          to="/" 
          className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
            location.pathname === '/' 
              ? 'text-text-primary bg-surface-hover' 
              : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
          }`}
        >
          <List size={18} /> Auctions
        </Link>
        <Link 
          to="/create" 
          className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
            location.pathname === '/create' 
              ? 'text-text-primary bg-surface-hover' 
              : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
          }`}
        >
          <PlusCircle size={18} /> Create RFQ
        </Link>
      </nav>
    </header>
  );
}

function App() {
  return (
    <Router>
      <Navigation />
      <main className="flex-1 w-full max-w-6xl px-8 py-8 mx-auto">
        <Routes>
          <Route path="/" element={<AuctionList />} />
          <Route path="/create" element={<CreateRfq />} />
          <Route path="/auction/:id" element={<AuctionDetails />} />
        </Routes>
      </main>
    </Router>
  );
}

export default App;
