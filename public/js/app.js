/**
 * MIROMAR POOLS - Frontend con API REST
 * Se conecta al backend Node.js/Express/SQLite
 */

const API_URL = ''; // Vacío porque es mismo dominio, o poner 'http://localhost:3000' para desarrollo

// Estado global
let orders = [];

/**
 * Inicialización
 */
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

async function initializeApp() {
    setupEventListeners();
    updateCurrentTime();
    setInterval(updateCurrentTime, 60000);
    
    // Cargar datos desde API
    await loadOrders();
    
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function setupEventListeners() {
    const form = document.getElementById('orderForm');
    if (form) {
        form.addEventListener('submit', handleCreateOrder);
    }
    
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', handleExportExcel);
    }
}

function updateCurrentTime() {
    const timeElement = document.getElementById('currentTime');
    if (timeElement) {
        timeElement.textContent = formatDate(new Date().toISOString());
    }
}

function formatDate(timestamp) {
    if (!timestamp || timestamp === 'Pendiente') return 'Pendiente';
    
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return timestamp;
    
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Cargar órdenes desde API
 */
async function loadOrders() {
    try {
        const response = await fetch(`${API_URL}/api/orders`);
        if (!response.ok) throw new Error('Error loading orders');
        
        const result = await response.json();
        orders = result.data || [];
        
        renderOrders();
    } catch (error) {
        console.error('Error:', error);
        showError('Error al cargar las órdenes. ¿El servidor está funcionando?');
    }
}

/**
 * Crear nueva orden vía API
 */
async function handleCreateOrder(e) {
    e.preventDefault();
    
    const addressInput = document.getElementById('address');
    const detailsInput = document.getElementById('details');
    
    const address = addressInput.value.trim();
    const details = detailsInput.value.trim();
    
    if (!address) {
        alert('Por favor, ingrese la dirección de la piscina.');
        addressInput.focus();
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ address, details })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Error creating order');
        }
        
        // Recargar lista
        await loadOrders();
        
        // Reset form
        e.target.reset();
        addressInput.focus();
        
        // Feedback visual
        showButtonSuccess(e.target.querySelector('button[type="submit"]'));
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al crear la orden: ' + error.message);
    }
}

/**
 * Marcar como solucionada vía API
 */
async function solveOrder(id) {
    if (!confirm('¿Confirmar que se ha solucionado esta orden?')) return;
    
    try {
        const response = await fetch(`${API_URL}/api/orders/${id}/solve`, {
            method: 'PUT'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Error solving order');
        }
        
        await loadOrders();
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al solucionar: ' + error.message);
    }
}

/**
 * Eliminar orden vía API
 */
async function deleteOrder(id) {
    if (!confirm('¿Eliminar esta orden permanentemente?')) return;
    
    try {
        const response = await fetch(`${API_URL}/api/orders/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Error deleting order');
        }
        
        await loadOrders();
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al eliminar: ' + error.message);
    }
}

/**
 * Exportar a Excel vía API
 */
async function handleExportExcel() {
    if (orders.length === 0) {
        alert('No hay órdenes para exportar.');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/export`);
        if (!response.ok) throw new Error('Error exporting');
        
        const result = await response.json();
        const exportData = result.data;
        
        if (!exportData || exportData.length === 0) {
            alert('No hay datos para exportar');
            return;
        }
        
        // Generar Excel con SheetJS
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Revisiones');
        
        ws['!cols'] = [
            { wch: 10 }, // ID
            { wch: 40 }, // Dirección
            { wch: 50 }, // Detalle
            { wch: 20 }, // Fecha Creación
            { wch: 20 }, // Fecha Solución
            { wch: 15 }  // Estado
        ];
        
        const today = new Date().toISOString().split('T')[0];
        const filename = `MIROMAR_POOLS_Revisiones_${today}.xlsx`;
        
        XLSX.writeFile(wb, filename);
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al exportar: ' + error.message);
    }
}

function showButtonSuccess(button) {
    const originalHTML = button.innerHTML;
    button.innerHTML = '<i data-lucide="check" class="w-5 h-5"></i> Creado';
    button.classList.add('bg-green-600', 'btn-success');
    
    if (typeof lucide !== 'undefined') lucide.createIcons();
    
    setTimeout(() => {
        button.innerHTML = originalHTML;
        button.classList.remove('bg-green-600', 'btn-success');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }, 1500);
}

function showError(message) {
    const tbody = document.getElementById('ordersTableBody');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="py-8 text-center text-red-500">
                    <i data-lucide="alert-circle" class="w-8 h-8 mx-auto mb-2"></i>
                    ${message}
                </td>
            </tr>
        `;
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
}

function renderOrders() {
    const tbody = document.getElementById('ordersTableBody');
    const emptyState = document.getElementById('emptyState');
    const countBadge = document.getElementById('countBadge');
    
    if (!tbody) return;
    
    if (countBadge) {
        countBadge.textContent = orders.length;
    }
    
    if (orders.length === 0) {
        tbody.innerHTML = '';
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    
    if (emptyState) emptyState.classList.add('hidden');
    
    tbody.innerHTML = '';
    
    orders.forEach(order => {
        const tr = document.createElement('tr');
        tr.className = `animate-fade-in ${order.status === 'pending' ? 'table-row-pending' : 'table-row-solved'}`;
        
        const statusBadge = order.status === 'pending' 
            ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200"><span class="w-2 h-2 bg-red-500 rounded-full mr-1.5 animate-pulse"></span>Pendiente</span>`
            : `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200"><span class="w-2 h-2 bg-green-500 rounded-full mr-1.5"></span>Solucionado</span>`;
        
        const solveButton = order.status === 'pending'
            ? `<button onclick="solveOrder(${order.id})" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-md transition-colors shadow-sm hover:shadow"><i data-lucide="check-circle" class="w-3.5 h-3.5"></i>Solucionar</button>`
            : `<span class="text-slate-400 text-xs italic flex items-center gap-1"><i data-lucide="check" class="w-3 h-3"></i> Completado</span>`;
        
        tr.innerHTML = `
            <td class="py-4 px-4 font-medium text-slate-900">${escapeHtml(order.address)}</td>
            <td class="py-4 px-4 text-slate-600 text-sm max-w-xs truncate" title="${escapeHtml(order.details)}">${escapeHtml(order.details)}</td>
            <td class="py-4 px-4 text-slate-600 text-sm font-mono whitespace-nowrap">${formatDate(order.createdAt)}</td>
            <td class="py-4 px-4 text-slate-600 text-sm font-mono whitespace-nowrap">${formatDate(order.solvedAt)}</td>
            <td class="py-4 px-4 text-center">${statusBadge}</td>
            <td class="py-4 px-4">
                <div class="flex items-center justify-center gap-2">
                    ${solveButton}
                    <button onclick="deleteOrder(${order.id})" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-md transition-colors shadow-sm hover:shadow" title="Eliminar orden">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            </td>
        `;
        
        tbody.appendChild(tr);
    });
    
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Exponer funciones globales
window.solveOrder = solveOrder;
window.deleteOrder = deleteOrder;