# Auction RFQ System

A real-time auction-based RFQ (Request for Quotation) system built using Node.js, Express, SQLite, and Socket.IO.

---

## Features

* Create RFQs (Request for Quotations)
* Suppliers can place bids
* Automatic ranking (L1, L2, etc.)
* Auction time extension logic:

  * ANY_BID
  * ANY_RANK_CHANGE
  * L1_RANK_CHANGE
* Real-time updates using WebSockets
* Automatic auction closing (normal + forced)

---

## Architecture

This project follows a **4-layer architecture**:

1. Presentation Layer (Frontend)
2. API Layer (Express.js)
3. Business Logic Layer
4. Data Layer (SQLite)

Additionally, Socket.IO is used for real-time communication.

---

## Tech Stack

* Backend: Node.js, Express.js
* Database: SQLite
* Real-time: Socket.IO
* Utilities: date-fns

---

## Project Structure

```
GC_Assignment/
│── backend/
│── frontend/
│── README.md
```

---

## How to Run

### Backend

```
cd backend
npm install
node index.js
```

### Frontend

```
cd frontend
npm install
npm run dev
```

---

## Real-Time Events

* `join_auction`
* `auction_update`
* `rfq_list_update`

---

## Database Tables

* rfqs
* bids
* auction_activities

---

## Author

Mohd Kashif
