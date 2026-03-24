/**
 * MIROMAR POOLS - Sistema de Control de Revisiones
 * Gestión de órdenes de revisión de piscinas
 */

// Configuración
const CONFIG = {
    STORAGE_KEY: 'miromar_pool_orders',
    SAMPLE_DATA_KEY: 'miromar_data_initialized'
};

// Estado global
let orders = [];

/**
 * Inicialización de la aplicación
 */
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    loadOrders();
    setupEventListeners();
    updateCurrentTime();
    
    // Actualizar hora cada minuto
    setInterval(updateCurrentTime, 60000);
    
    // Inicializar iconos
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

/**
 * Configurar event listeners
 */
function setupEventListeners() {
    // Formulario de nueva orden
    const form = document.getElementById('orderForm');
    if (form) {
        form.addEventListener('submit', handleCreateOrder);
    }
    
    // Botón de exportar
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', handleExportExcel);
    }
}

/**
 * Actualizar hora actual en el header
 */
function updateCurrentTime() {
    const timeElement = document.getElementById('currentTime');
    if (timeElement) {
        timeElement.textContent = formatDate(Date.now());
    }
}

/**
 * Formatear timestamp a DD/MM/YYYY HH:MM
 */
function formatDate(timestamp) {
    if (!timestamp) return 'Pendiente';
    
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Cargar órdenes desde localStorage o inicializar con datos de ejemplo
 */
function loadOrders() {
    try {
        const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
        const initialized = localStorage.getItem(CONFIG.SAMPLE_DATA_KEY);
        
        if (saved) {
            orders = JSON.parse(saved);
        } else if (!initialized) {
            // Primera vez: crear datos de ejemplo
            initializeSampleData();
            localStorage.setItem(CONFIG.SAMPLE_DATA_KEY, 'true');
        } else {
            orders = [];
        }
        
        renderOrders();
    } catch (error) {
        console.error('Error loading orders:', error);
        orders = [];
    }
}

/**
 * Crear datos de ejemplo iniciales
 */
function initializeSampleData() {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    
    orders = [
        {
            id: now - oneDay * 2,
            address: "Calle del Mar 123, Alicante",
            details: "Revisión filtro de arena - presión baja anormal",
            createdAt: now - oneDay * 2,
            solvedAt: null,
            status: 'pending'
        },
        {
            id: now - oneDay,
            address: "Av. de las Piscinas 45, Murcia",
            details: "Cambio de clorador salino y ajuste de pH",
            createdAt: now - oneDay,
            solvedAt: now - 3600000,
            status: 'solved'
        },
        {
            id: now - 1800000,
            address: "Plaza Azul 7, Torrevieja",
            details: "Limpieza fondo y revisión bomba de agua",
            createdAt: now - 1800000,
            solvedAt: null,
            status: 'pending'
        }
    ];
    
    saveOrders();
}

/**
 * Guardar órdenes en localStorage
 */
function saveOrders() {
    try {
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(orders));
    } catch (error) {
        console.error('Error saving orders:', error);
        alert('Error al guardar los datos. Es posible que el almacenamiento local esté lleno.');
    }
}

/**
 * Manejar creación de nueva orden
 */
function handleCreateOrder(e) {
    e.preventDefault();
    
    const addressInput = document.getElementById('address');
    const detailsInput = document.getElementById('details');
    
    const address = addressInput.value.trim();
    const details = detailsInput.value.trim();
    
    // Validación
    if (!address) {
        alert('Por favor, ingrese la dirección de la piscina.');
        addressInput.focus();
        return;
    }
    
    // Crear nueva orden
    const newOrder = {
        id: Date.now(),
        address: address,
        details: details || 'Sin detalles específicos',
        createdAt: Date.now(),
        solvedAt: null,
        status: 'pending'
    };
    
    // Agregar al inicio del array
    orders.unshift(newOrder);
    saveOrders();
    renderOrders();
    
    // Reset form
    e.target.reset();
    addressInput.focus();
    
    // Feedback visual
    showButtonSuccess(e.target.querySelector('button[type="submit"]'));
}

/**
 * Mostrar animación de éxito en botón
 */
function showButtonSuccess(button) {
    const originalHTML = button.innerHTML;
    const originalClass = button.className;
    
    button.innerHTML = '<i data-lucide="check" class="w-5 h-5"></i> Creado';
    button.className = 'bg-green-600 text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 shadow-md btn-success';
    
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
    
    setTimeout(() => {
        button.innerHTML = originalHTML;
        button.className = originalClass;
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }, 1500);
}

/**
 * Marcar orden como solucionada
 */
function solveOrder(id) {
    const order = orders.find(o => o.id === id);
    
    if (!order || order.status !== 'pending') {
        return;
    }
    
    if (!confirm('¿Confirmar que se ha solucionado esta orden? Se registrará la fecha y hora actual.')) {
        return;
    }
    
    order.status = 'solved';
    order.solvedAt = Date.now();
    
    saveOrders();
    renderOrders();
}

/**
 * Eliminar orden permanentemente
 */
function deleteOrder(id) {
    if (!confirm('¿Está seguro de que desea eliminar esta orden permanentemente?\n\nEsta acción no se puede deshacer.')) {
        return;
    }
    
    orders = orders.filter(o => o.id !== id);
    saveOrders();
    renderOrders();
}

/**
 * Exportar órdenes a Excel
 */
function handleExportExcel() {
    if (orders.length === 0) {
        alert('No hay órdenes para exportar. Cree al menos una orden primero.');
        return;
    }
    
    if (!confirm(`¿Desea exportar ${orders.length} órdenes a un archivo Excel?`)) {
        return;
    }
    
    try {
        const exportData = orders.map(o => ({
            'Dirección': o.address,
            'Detalle': o.details,
            'Fecha Creación': formatDate(o.createdAt),
            'Fecha Solución': formatDate(o.solvedAt),
            'Estado': o.status === 'pending' ? 'Pendiente' : 'Solucionado'
        }));
        
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Revisiones');
        
        // Configurar anchos de columna
        ws['!cols'] = [
            { wch: 40 }, // Dirección
            { wch: 50 }, // Detalle
            { wch: 20 }, // Fecha Creación
            { wch: 20 }, // Fecha Solución
            { wch: 15 }  // Estado
        ];
        
        // Generar nombre de archivo con fecha
        const today = new Date().toISOString().split('T')[0];
        const filename = `MIROMAR_POOLS_Revisiones_${today}.xlsx`;
        
        XLSX.writeFile(wb, filename);
        
    } catch (error) {
        console.error('Export error:', error);
        alert('Error al exportar a Excel. Por favor, inténtelo de nuevo.');
    }
}

/**
 * Renderizar tabla de órdenes
 */
function renderOrders() {
    const tbody = document.getElementById('ordersTableBody');
    const emptyState = document.getElementById('emptyState');
    const countBadge = document.getElementById('countBadge');
    
    if (!tbody) return;
    
    // Actualizar contador
    if (countBadge) {
        countBadge.textContent = orders.length;
    }
    
    // Ordenar: Pendientes primero (más nuevos arriba), luego solucionados
    const sortedOrders = [...orders].sort((a, b) => {
        if (a.status === b.status) {
            if (a.status === 'pending') {
                return b.createdAt - a.createdAt;
            } else {
                return (b.solvedAt || 0) - (a.solvedAt || 0);
            }
        }
        return a.status === 'pending' ? -1 : 1;
    });
    
    // Mostrar estado vacío
    if (sortedOrders.length === 0) {
        tbody.innerHTML = '';
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    
    if (emptyState) emptyState.classList.add('hidden');
    
    // Renderizar filas
    tbody.innerHTML = '';
    
    sortedOrders.forEach(order => {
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
    
    // Reinicializar iconos
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

/**
 * Escapar HTML para prevenir XSS
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Exponer funciones globales para los onclick en HTML
window.solveOrder = solveOrder;
window.deleteOrder = deleteOrder;