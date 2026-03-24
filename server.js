/**
 * MIROMAR POOLS - Backend API
 * Node.js + Express + SQLite
 */

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use(express.static('public'));

// Base de datos SQLite
const DB_PATH = process.env.DB_PATH || './database.sqlite';
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database');
        initDatabase();
    }
});

// Inicializar tabla
function initDatabase() {
    db.run(`
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            address TEXT NOT NULL,
            details TEXT,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            solvedAt DATETIME,
            status TEXT DEFAULT 'pending'
        )
    `, (err) => {
        if (err) {
            console.error('Error creating table:', err);
        } else {
            console.log('Database initialized');
        }
    });
}

// === API ROUTES ===

// GET todas las órdenes
app.get('/api/orders', (req, res) => {
    const sql = `
        SELECT * FROM orders 
        ORDER BY 
            CASE WHEN status = 'pending' THEN 0 ELSE 1 END,
            createdAt DESC
    `;
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({
            success: true,
            count: rows.length,
            data: rows
        });
    });
});

// GET una orden específica
app.get('/api/orders/:id', (req, res) => {
    const sql = 'SELECT * FROM orders WHERE id = ?';
    db.get(sql, [req.params.id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            return res.status(404).json({ error: 'Order not found' });
        }
        res.json({ success: true, data: row });
    });
});

// POST crear nueva orden
app.post('/api/orders', (req, res) => {
    const { address, details } = req.body;
    
    if (!address || address.trim() === '') {
        return res.status(400).json({ error: 'Address is required' });
    }
    
    const sql = `
        INSERT INTO orders (address, details, status) 
        VALUES (?, ?, 'pending')
    `;
    
    db.run(sql, [address.trim(), details ? details.trim() : ''], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        // Devolver la orden creada
        db.get('SELECT * FROM orders WHERE id = ?', [this.lastID], (err, row) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.status(201).json({
                success: true,
                message: 'Order created successfully',
                data: row
            });
        });
    });
});

// PUT marcar como solucionada
app.put('/api/orders/:id/solve', (req, res) => {
    const sql = `
        UPDATE orders 
        SET status = 'solved', solvedAt = CURRENT_TIMESTAMP 
        WHERE id = ? AND status = 'pending'
    `;
    
    db.run(sql, [req.params.id], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Order not found or already solved' });
        }
        
        db.get('SELECT * FROM orders WHERE id = ?', [req.params.id], (err, row) => {
            res.json({
                success: true,
                message: 'Order marked as solved',
                data: row
            });
        });
    });
});

// DELETE eliminar orden
app.delete('/api/orders/:id', (req, res) => {
    const sql = 'DELETE FROM orders WHERE id = ?';
    
    db.run(sql, [req.params.id], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }
        res.json({
            success: true,
            message: 'Order deleted successfully'
        });
    });
});

// GET exportar a Excel (devuelve JSON para procesar en frontend o generar archivo)
app.get('/api/export', (req, res) => {
    const sql = 'SELECT * FROM orders ORDER BY createdAt DESC';
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        // Formatear para Excel
        const exportData = rows.map(row => ({
            'ID': row.id,
            'Dirección': row.address,
            'Detalle': row.details,
            'Fecha Creación': row.createdAt,
            'Fecha Solución': row.solvedAt || 'Pendiente',
            'Estado': row.status === 'pending' ? 'Pendiente' : 'Solucionado'
        }));
        
        res.json({
            success: true,
            data: exportData
        });
    });
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        database: 'SQLite'
    });
});

// Ruta catch-all para SPA (servir index.html)
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Manejo de errores
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        error: 'Something went wrong!',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`
    ╔══════════════════════════════════════╗
    ║     MIROMAR POOLS - Sistema API      ║
    ║                                      ║
    ║  Server running on port: ${PORT}        ║
    ║  http://localhost:${PORT}               ║
    ╚══════════════════════════════════════╝
    `);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nClosing database connection...');
    db.close((err) => {
        if (err) {
            console.error(err.message);
        }
        console.log('Database connection closed.');
        process.exit(0);
    });
});