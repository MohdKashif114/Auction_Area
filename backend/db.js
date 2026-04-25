const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'auction.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initDb();
    }
});

const run = (query, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(query, params, function(err) {
            if (err) {
                console.error('Error running sql ' + query);
                console.error(err);
                reject(err);
            } else {
                resolve({ id: this.lastID, changes: this.changes });
            }
        });
    });
};

const get = (query, params = []) => {
    return new Promise((resolve, reject) => {
        db.get(query, params, (err, result) => {
            if (err) {
                console.error('Error running sql: ' + query);
                console.error(err);
                reject(err);
            } else {
                resolve(result);
            }
        });
    });
};

const all = (query, params = []) => {
    return new Promise((resolve, reject) => {
        db.all(query, params, (err, rows) => {
            if (err) {
                console.error('Error running sql: ' + query);
                console.error(err);
                reject(err);
            } else {
                resolve(rows);
            }
        });
    });
};

function initDb() {
    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS rfqs (
            id TEXT PRIMARY KEY,
            name TEXT,
            bidStartTime TEXT,
            bidCloseTime TEXT,
            forcedBidCloseTime TEXT,
            pickupDate TEXT,
            status TEXT,
            triggerWindowMinutes INTEGER,
            extensionDurationMinutes INTEGER,
            extensionTrigger TEXT,
            createdAt TEXT
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS bids (
            id TEXT PRIMARY KEY,
            rfqId TEXT,
            supplierName TEXT,
            freightCharges REAL,
            originCharges REAL,
            destinationCharges REAL,
            totalPrice REAL,
            transitTime TEXT,
            quoteValidity TEXT,
            createdAt TEXT,
            FOREIGN KEY(rfqId) REFERENCES rfqs(id)
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS auction_activities (
            id TEXT PRIMARY KEY,
            rfqId TEXT,
            type TEXT,
            reason TEXT,
            createdAt TEXT,
            FOREIGN KEY(rfqId) REFERENCES rfqs(id)
        )`);
    });
}

module.exports = { db, run, get, all };
