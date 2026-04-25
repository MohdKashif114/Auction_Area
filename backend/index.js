const express = require('express');
const cors = require('cors');
const { run, get, all } = require('./db');
const { differenceInMinutes, addMinutes, isAfter, isBefore, max, min } = require('date-fns');
const crypto = require('crypto');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { 
    cors: { origin: '*' } 
});

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    
    socket.on('join_auction', (rfqId) => {
        socket.join(rfqId);
        console.log(`User ${socket.id} joined auction ${rfqId}`);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

// Background job to update status
setInterval(async () => {
    const now = new Date();
    try {
        const activeRfqs = await all(`SELECT * FROM rfqs WHERE status = 'ACTIVE'`);
        for (const rfq of activeRfqs) {
            const bidClose = new Date(rfq.bidCloseTime);
            const forcedClose = new Date(rfq.forcedBidCloseTime);

            let statusChanged = false;
            if (now >= forcedClose) {
                await run(`UPDATE rfqs SET status = 'FORCE_CLOSED' WHERE id = ?`, [rfq.id]);
                await run(`INSERT INTO auction_activities (id, rfqId, type, reason, createdAt) VALUES (?, ?, ?, ?, ?)`, 
                    [crypto.randomUUID(), rfq.id, 'STATUS_CHANGED', 'Auction force closed due to reaching forced bid close time', new Date().toISOString()]);
                statusChanged = true;
            } else if (now >= bidClose) {
                await run(`UPDATE rfqs SET status = 'CLOSED' WHERE id = ?`, [rfq.id]);
                await run(`INSERT INTO auction_activities (id, rfqId, type, reason, createdAt) VALUES (?, ?, ?, ?, ?)`, 
                    [crypto.randomUUID(), rfq.id, 'STATUS_CHANGED', 'Auction closed normally', new Date().toISOString()]);
                statusChanged = true;
            }

            if (statusChanged) {
                io.to(rfq.id).emit('auction_update', { message: 'Status Changed' });
                io.emit('rfq_list_update'); // Tell dashboard to refresh
            }
        }
    } catch (e) {
        console.error("Error in background job", e);
    }
}, 5000);

// Create RFQ
app.post('/api/rfqs', async (req, res) => {
    const { name, bidStartTime, bidCloseTime, forcedBidCloseTime, pickupDate, triggerWindowMinutes, extensionDurationMinutes, extensionTrigger } = req.body;
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    
    // Validations
    if (new Date(forcedBidCloseTime) <= new Date(bidCloseTime)) {
        return res.status(400).json({ error: "Forced Bid Close Time must be greater than Bid Close Time" });
    }

    try {
        await run(`INSERT INTO rfqs (id, name, bidStartTime, bidCloseTime, forcedBidCloseTime, pickupDate, status, triggerWindowMinutes, extensionDurationMinutes, extensionTrigger, createdAt)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                   [id, name, bidStartTime, bidCloseTime, forcedBidCloseTime, pickupDate, 'ACTIVE', triggerWindowMinutes, extensionDurationMinutes, extensionTrigger, createdAt]);
        res.status(201).json({ id, message: 'RFQ created successfully' });
        io.emit('rfq_list_update');
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// List RFQs
app.get('/api/rfqs', async (req, res) => {
    try {
        const rfqs = await all(`SELECT * FROM rfqs ORDER BY createdAt DESC`);
        
        const result = [];
        for (const rfq of rfqs) {
            const lowestBid = await get(`SELECT * FROM bids WHERE rfqId = ? ORDER BY totalPrice ASC LIMIT 1`, [rfq.id]);
            result.push({
                ...rfq,
                lowestBidAmount: lowestBid ? lowestBid.totalPrice : null,
                lowestBidder: lowestBid ? lowestBid.supplierName : null
            });
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get RFQ Details
app.get('/api/rfqs/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const rfq = await get(`SELECT * FROM rfqs WHERE id = ?`, [id]);
        if (!rfq) return res.status(404).json({ error: "RFQ not found" });

        const bids = await all(`SELECT * FROM bids WHERE rfqId = ? ORDER BY totalPrice ASC`, [id]);
        const activities = await all(`SELECT * FROM auction_activities WHERE rfqId = ? ORDER BY createdAt DESC`, [id]);

        // Calculate Rank
        bids.forEach((bid, index) => {
            bid.rank = index + 1; // L1, L2, etc.
        });

        res.json({ rfq, bids, activities });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Submit Bid & Handle Extension
app.post('/api/rfqs/:id/bids', async (req, res) => {
    const { id } = req.params;
    const { supplierName, freightCharges, originCharges, destinationCharges, transitTime, quoteValidity } = req.body;
    
    try {
        const rfq = await get(`SELECT * FROM rfqs WHERE id = ?`, [id]);
        if (!rfq) return res.status(404).json({ error: "RFQ not found" });
        if (rfq.status !== 'ACTIVE') return res.status(400).json({ error: "Auction is not active" });

        const totalPrice = Number(freightCharges) + Number(originCharges) + Number(destinationCharges);
        
        // Fetch current bids to determine ranking before new bid
        const existingBids = await all(`SELECT * FROM bids WHERE rfqId = ? ORDER BY totalPrice ASC`, [id]);
        
        const bidId = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        
        await run(`INSERT INTO bids (id, rfqId, supplierName, freightCharges, originCharges, destinationCharges, totalPrice, transitTime, quoteValidity, createdAt)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                   [bidId, id, supplierName, freightCharges, originCharges, destinationCharges, totalPrice, transitTime, quoteValidity, createdAt]);
        
        await run(`INSERT INTO auction_activities (id, rfqId, type, reason, createdAt) VALUES (?, ?, ?, ?, ?)`, 
                  [crypto.randomUUID(), id, 'BID_SUBMITTED', `Bid placed by ${supplierName} for $${totalPrice}`, createdAt]);

        // Evaluate Extension Rules
        const now = new Date();
        const bidCloseTime = new Date(rfq.bidCloseTime);
        const forcedBidCloseTime = new Date(rfq.forcedBidCloseTime);
        
        const minTriggerTime = new Date(bidCloseTime.getTime() - rfq.triggerWindowMinutes * 60000);
        
        if (now >= minTriggerTime && now <= bidCloseTime) {
            let shouldExtend = false;
            let extensionReason = '';

            const newBids = await all(`SELECT * FROM bids WHERE rfqId = ? ORDER BY totalPrice ASC`, [id]);
            
            const currentL1 = existingBids.length > 0 ? existingBids[0].id : null;
            const newL1 = newBids.length > 0 ? newBids[0].id : null;

            if (rfq.extensionTrigger === 'ANY_BID') {
                shouldExtend = true;
                extensionReason = 'New bid received during trigger window';
            } else if (rfq.extensionTrigger === 'ANY_RANK_CHANGE') {
                const isRankChange = newBids.some((nb, index) => {
                    return index < existingBids.length && existingBids[index].id !== nb.id;
                }) || (newBids.length !== existingBids.length && existingBids.length > 0);
                
                if (isRankChange) {
                    shouldExtend = true;
                    extensionReason = 'Supplier ranking changed during trigger window';
                }
            } else if (rfq.extensionTrigger === 'L1_RANK_CHANGE') {
                if (currentL1 !== newL1 && existingBids.length > 0) {
                    shouldExtend = true;
                    extensionReason = 'L1 lowest bidder changed during trigger window';
                }
            }

            if (shouldExtend) {
                let newCloseTime = addMinutes(bidCloseTime, rfq.extensionDurationMinutes);
                if (newCloseTime > forcedBidCloseTime) {
                    newCloseTime = forcedBidCloseTime;
                    extensionReason += ' (Capped at Forced Close Time)';
                }
                
                await run(`UPDATE rfqs SET bidCloseTime = ? WHERE id = ?`, [newCloseTime.toISOString(), id]);
                await run(`INSERT INTO auction_activities (id, rfqId, type, reason, createdAt) VALUES (?, ?, ?, ?, ?)`, 
                          [crypto.randomUUID(), id, 'TIME_EXTENDED', extensionReason, new Date().toISOString()]);
            }
        }

        res.status(201).json({ id: bidId, message: "Bid submitted successfully" });
        
        // Notify clients real-time
        io.to(id).emit('auction_update', { message: 'New Bid or Extension' });
        io.emit('rfq_list_update');

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Delete RFQ
app.delete('/api/rfqs/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await run(`DELETE FROM bids WHERE rfqId = ?`, [id]);
        await run(`DELETE FROM auction_activities WHERE rfqId = ?`, [id]);
        await run(`DELETE FROM rfqs WHERE id = ?`, [id]);
        
        res.json({ message: 'RFQ deleted successfully' });
        io.emit('rfq_list_update');
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});
