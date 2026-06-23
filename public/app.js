// Variables globales de la venta actual
let carrito = [];
let total = 0;
let metodoSeleccionado = 'efectivo'; // Guarda el método de pago actual
let listaProductosGlobal = []; // Guarda el estado local de los productos para la gestión de stock

// Elementos del DOM de la pantalla principal
const buscador = document.getElementById('buscador');
const listaProductos = document.getElementById('lista-productos');
const cantArticulos = document.getElementById('cant-articulos');
const totalVenta = document.getElementById('total-venta');
const btnCobrar = document.getElementById('btn-cobrar');

// Elementos del DOM para el modal de cobro
const modalCobro = document.getElementById('modal-cobro');
const modalTotal = document.getElementById('modal-total');
const pagoConInput = document.getElementById('pago-con-input');
const cambioVuelto = document.getElementById('cambio-vuelto');
const seccionCambio = document.getElementById('seccion-cambio');

// Elementos del DOM para la BARRA LATERAL (Sidebar) y Formulario
const sidebarAdmin = document.getElementById('sidebar-admin');
const sidebarOverlay = document.getElementById('sidebar-overlay');
const modalFormProd = document.getElementById('modal-form-producto');

// ====== 🔄 SISTEMA DE NAVEGACIÓN Y BARRA LATERAL (ROUTER) ======
window.toggleSidebar = function () {
    const estaCerrado = sidebarAdmin.classList.contains('-translate-x-full');
    if (estaCerrado) {
        sidebarAdmin.classList.remove('-translate-x-full');
        sidebarOverlay.classList.remove('hidden');
    } else {
        sidebarAdmin.classList.add('-translate-x-full');
        sidebarOverlay.classList.add('hidden');
    }
};

// Cambia de página (Vista) ocultando las otras secciones
window.navegarA = async function (idVista) {
    const vistas = ['vista-ventas', 'vista-dashboard', 'vista-inventario'];

    // 1. Alterna las clases hidden para simular cambio de página
    vistas.forEach(v => {
        const elemento = document.getElementById(v);
        if (v === idVista) {
            elemento.classList.remove('hidden');
        } else {
            elemento.classList.add('hidden');
        }
    });

    // 2. Ejecuta las peticiones específicas según la página activa
    if (idVista === 'vista-dashboard') {
        await cargarDatosDashboard();
    } else if (idVista === 'vista-inventario') {
        await cargarDatosInventarioCRUD();
    }

    // 3. Cierra el menú deslizable automáticamente
    toggleSidebar();
};

// ==========================================
// 📊 CONTROL DE METRICAS DEL DASHBOARD (HOY / MENSUAL)
// ==========================================
async function cargarDatosDashboard() {
    try {
        const selector = document.getElementById('filtro-periodo');
        let queryParam = '';

        // Si seleccionó un mes específico, formamos los parámetros de consulta
        if (selector && selector.value !== 'hoy') {
            const [anio, mes] = selector.value.split('-');
            queryParam = `?anio=${anio}&mes=${mes}`;
        }

        // 1. Ejecutamos consultas en paralelo (Ventas/Gastos + Inventario Global)
        const [resVentas, resProductos] = await Promise.all([
            fetch(`/api/ventas/dashboard-hoy${queryParam}`),
            fetch('/api/productos/buscar')
        ]);

        const datos = await resVentas.json();
        const productos = await resProductos.json();

        // 2. Calcular valor actual del inventario acumulado en tienda
        let inversionTotal = 0;
        productos.forEach(p => {
            inversionTotal += (parseFloat(p.precio_compra) || 0) * (parseFloat(p.stock) || 0);
        });
        document.getElementById('dash-valor-inventario').textContent = `$${inversionTotal.toFixed(2)}`;

        // 3. Renderizar bloques de Ingresos, Egresos y Utilidad Neta
        const ingresos = parseFloat(datos.resumen?.ingresos_totales) || 0;
        const egresos = parseFloat(datos.resumen?.egresos_totales) || 0;
        const gananciaNeta = ingresos - egresos;

        document.getElementById('dash-ingresos').textContent = ingresos.toFixed(2);
        document.getElementById('dash-egresos').textContent = egresos.toFixed(2);
        document.getElementById('dash-neto').textContent = gananciaNeta.toFixed(2);
        document.getElementById('dash-clientes').textContent = datos.resumen?.total_ventas || 0;

        // 4. Renderizar lista histórica de egresos en el periodo
        const contenedorEgresos = document.getElementById('lista-egresos-hoy');
        contenedorEgresos.innerHTML = '';

        const egresosLista = datos.egresos || [];
        if (egresosLista.length === 0) {
            contenedorEgresos.innerHTML = `<p class="text-[11px] text-gray-400 text-center py-2">Sin egresos registrados.</p>`;
        } else {
            egresosLista.forEach(g => {
                const fila = document.createElement('div');
                fila.className = "flex justify-between items-center py-1.5 text-xs text-gray-600";
                fila.innerHTML = `
                    <span class="truncate max-w-[70%]">📉 ${g.concepto}</span>
                    <span class="text-red-600 font-bold">-$${parseFloat(g.monto).toFixed(2)}</span>
                `;
                contenedorEgresos.appendChild(fila);
            });
        }

        // 5. Renderizar los 5 productos más vendidos del periodo
        const contenedorTop = document.getElementById('lista-top-productos');
        contenedorTop.innerHTML = '';

        if (!datos.topProductos || datos.topProductos.length === 0) {
            contenedorTop.innerHTML = `<p class="text-sm text-gray-400 text-center py-3">Sin productos vendidos en este periodo.</p>`;
        } else {
            datos.topProductos.forEach((item, index) => {
                const fila = document.createElement('div');
                fila.className = "flex justify-between items-center py-2 text-gray-700 font-medium text-sm";
                fila.innerHTML = `
                    <span class="truncate max-w-[75%]">${index + 1}. ${item.nombre}</span>
                    <span class="bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-bold text-xs">${parseFloat(item.unidades_vendidas)} u.</span>
                `;
                contenedorTop.appendChild(fila);
            });
        }
    } catch (e) {
        console.error("Error al cargar tablero analítico:", e);
    }
}

// Disparador del selector desplegable
window.cambiarPeriodoMétricas = async function () {
    await cargarDatosDashboard();
};

// ====== 💸 MODAL DE OPERACIONES DE GASTOS ======
window.abrirModalGasto = function () {
    document.getElementById('gasto-concepto').value = '';
    document.getElementById('gasto-monto').value = '';
    document.getElementById('modal-gasto').classList.remove('hidden');
};

window.cerrarModalGasto = function () {
    document.getElementById('modal-gasto').classList.add('hidden');
};

window.guardarGasto = async function () {
    const concepto = document.getElementById('gasto-concepto').value.trim();
    const monto = parseFloat(document.getElementById('gasto-monto').value) || 0;

    if (!concepto || monto <= 0) {
        alert("Introduce un concepto válido y un monto mayor a $0.");
        return;
    }

    try {
        const respuesta = await fetch('/api/egresos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ concepto, monto })
        });

        if (respuesta.ok) {
            cerrarModalGasto();
            await cargarDatosDashboard(); // Recarga la analítica de inmediato
            document.getElementById('modal-exito').classList.remove('hidden');
        } else {
            alert("Error al registrar el gasto.");
        }
    } catch (error) {
        console.error("Error de red en gasto:", error);
    }
};

// Carga el inventario interactivo en su página correspondiente
async function cargarDatosInventarioCRUD() {
    try {
        const respuesta = await fetch('/api/productos/buscar');
        listaProductosGlobal = await respuesta.json();

        const contenedor = document.getElementById('lista-crud-productos');
        contenedor.innerHTML = '';

        if (listaProductosGlobal.length === 0) {
            contenedor.innerHTML = `<p class="text-gray-500 text-center py-4">El inventario está vacío.</p>`;
            return;
        }

        listaProductosGlobal.forEach(p => {
            const item = document.createElement('div');
            item.className = "flex justify-between items-center py-3 first:pt-0";
            item.innerHTML = `
                <div class="max-w-[70%]">
                    <p class="font-bold text-gray-800 text-sm truncate">${p.nombre}</p>
                    <p class="text-xs text-gray-500">Venta: <span class="text-green-600 font-bold">$${parseFloat(p.precio_venta).toFixed(2)}</span> | Stock: <span class="font-bold">${p.stock}</span></p>
                </div>
                <div class="flex gap-2">
                    <button onclick="prepararEdicion(${p.id_producto})" class="bg-blue-100 active:bg-blue-200 text-blue-700 px-3 py-2 rounded-xl text-xs font-bold">✏️</button>
                    <button onclick="eliminarProductoCRUD(${p.id_producto})" class="bg-red-100 active:bg-red-200 text-red-700 px-3 py-2 rounded-xl text-xs font-bold">🗑️</button>
                </div>
            `;
            contenedor.appendChild(item);
        });
    } catch (e) {
        console.error("Error al cargar el inventario general:", e);
    }
}

// ====== 🔍 BUSCADOR DE PRODUCTOS ======
buscador.addEventListener('input', async (e) => {
    const consulta = e.target.value.trim();

    if (consulta.length < 2) {
        cargarProductosInicio();
        return;
    }

    try {
        const respuesta = await fetch(`/api/productos/buscar?q=${encodeURIComponent(consulta)}`);
        const productos = await respuesta.json();
        renderizarResultados(productos);
    } catch (error) {
        console.error('Error al buscar productos:', error);
    }
});

function renderizarResultados(productos) {
    if (productos.length === 0) {
        listaProductos.innerHTML = `
            <div class="text-center text-red-500 mt-10">
                <p class="font-semibold">⚠️ Producto no encontrado</p>
            </div>`;
        return;
    }

    listaProductos.innerHTML = '';

    productos.forEach(prod => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'bg-white p-4 rounded-xl shadow-sm flex justify-between items-center border border-gray-100';

        tarjeta.innerHTML = `
            <div>
                <h3 class="font-bold text-gray-800 text-lg">${prod.nombre}</h3>
                <p class="text-blue-600 font-bold text-base">$${parseFloat(prod.precio_venta).toFixed(2)}</p>
                <p class="text-xs text-gray-400">Stock: ${prod.stock}</p>
            </div>
            <button onclick="agregarAlCarrito(${prod.id_producto}, '${prod.nombre}', ${prod.precio_venta})"
                class="bg-blue-600 active:bg-blue-700 text-white font-bold px-5 py-3 rounded-xl shadow-md transform active:scale-95 text-sm">
                ＋ Agregar
            </button>
        `;
        listaProductos.appendChild(tarjeta);
    });
}

// ====== 🛒 GESTIÓN DEL CARRITO ======
window.agregarAlCarrito = function (id, nombre, precio) {
    const productoExistente = carrito.find(item => item.id_producto === id);

    if (productoExistente) {
        productoExistente.cantidad += 1;
    } else {
        carrito.push({
            id_producto: id,
            nombre: nombre,
            precio_venta: precio,
            cantidad: 1
        });
    }

    actualizarInterfazCarrito();
};

function actualizarInterfazCarrito() {
    const totalArticulos = carrito.reduce((acc, item) => acc + item.cantidad, 0);
    total = carrito.reduce((acc, item) => acc + (item.cantidad * item.precio_venta), 0);

    cantArticulos.textContent = totalArticulos;
    totalVenta.textContent = total.toFixed(2);

    if (carrito.length > 0) {
        btnCobrar.removeAttribute('disabled');
        btnCobrar.className = "w-full bg-green-600 text-white font-bold py-4 rounded-xl text-lg transition-all shadow-md active:scale-95";
    } else {
        btnCobrar.setAttribute('disabled', 'true');
        btnCobrar.className = "w-full bg-gray-400 text-white font-bold py-4 rounded-xl text-lg opacity-50 cursor-not-allowed";
    }
}

// ====== 💵 MODAL DE COBRO Y PAGO ======
btnCobrar.addEventListener('click', () => {
    modalTotal.textContent = total.toFixed(2);
    pagoConInput.value = '';
    cambioVuelto.textContent = '0.00';
    seleccionarMetodo('efectivo');
    modalCobro.classList.remove('hidden');
});

window.cerrarModal = function () {
    modalCobro.classList.add('hidden');
};

window.seleccionarMetodo = function (metodo) {
    metodoSeleccionado = metodo;
    const mtodos = ['efectivo', 'tarjeta', 'transferencia'];

    mtodos.forEach(m => {
        const btn = document.getElementById(`btn-${m}`);
        if (m === metodo) {
            btn.className = "py-3 rounded-xl border-2 border-green-600 bg-green-50 text-green-700 font-bold text-sm";
        } else {
            btn.className = "py-3 rounded-xl border-2 border-gray-200 text-gray-600 font-bold text-sm";
        }
    });

    if (metodo === 'efectivo') {
        seccionCambio.classList.remove('hidden');
    } else {
        seccionCambio.classList.add('hidden');
    }
};

window.billeteRapido = function (cantidad) {
    pagoConInput.value = cantidad;
    calcularCambio();
};

pagoConInput.addEventListener('input', calcularCambio);

function calcularCambio() {
    const pago = parseFloat(pagoConInput.value) || 0;
    const vueltas = pago - total;
    cambioVuelto.textContent = vueltas > 0 ? vueltas.toFixed(2) : '0.00';
}

window.enviarVenta = async function () {
    const pagoConValue = parseFloat(pagoConInput.value) || 0;

    if (metodoSeleccionado === 'efectivo' && pagoConValue < total) {
        alert('El dinero recibido es menor al total de la venta.');
        return;
    }

    const datosVenta = {
        id_usuario: null,
        tipo_pago: metodoSeleccionado,
        pago_con: metodoSeleccionado === 'efectivo' ? pagoConValue : total,
        productos: carrito
    };

    try {
        const respuesta = await fetch('/api/ventas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datosVenta)
        });

        if (respuesta.ok) {
            document.getElementById('modal-exito').classList.remove('hidden');

            carrito = [];
            actualizarInterfazCarrito();
            cerrarModal();
            buscador.value = '';

            cargarPruductosInicio();
        } else {
            const resultado = await respuesta.json();
            alert(`❌ Error: ${resultado.msg}`);
        }
    } catch (error) {
        console.error('Error al enviar venta:', error);
    }
};

// ====== 📝 GESTIÓN DE PRODUCTOS (CRUD) ======
window.abrirFormularioProducto = function () {
    document.getElementById('form-titulo').textContent = "Agregar Producto";
    document.getElementById('form-id-producto').value = "";
    document.getElementById('form-codigo').value = "";
    document.getElementById('form-nombre').value = "";
    document.getElementById('form-compra').value = "";
    document.getElementById('form-venta').value = "";
    document.getElementById('form-stock').value = "";
    modalFormProd.classList.remove('hidden');
};

window.prepararEdicion = function (id) {
    const p = listaProductosGlobal.find(item => item.id_producto === id);
    if (!p) return;

    document.getElementById('form-titulo').textContent = "Editar Producto";
    document.getElementById('form-id-producto').value = p.id_producto;
    document.getElementById('form-codigo').value = p.codigo_barras || "";
    document.getElementById('form-nombre').value = p.nombre;
    document.getElementById('form-compra').value = p.precio_compra;
    document.getElementById('form-venta').value = p.precio_venta;
    document.getElementById('form-stock').value = p.stock;

    modalFormProd.classList.remove('hidden');
};

window.guardarProducto = async function () {
    const id = document.getElementById('form-id-producto').value;
    const datos = {
        codigo_barras: document.getElementById('form-codigo').value.trim(),
        nombre: document.getElementById('form-nombre').value.trim(),
        precio_compra: parseFloat(document.getElementById('form-compra').value) || 0,
        precio_venta: parseFloat(document.getElementById('form-venta').value) || 0,
        stock: parseFloat(document.getElementById('form-stock').value) || 0
    };

    if (!datos.nombre) return alert("El nombre del producto es obligatorio.");

    const url = id ? `/api/productos/${id}` : '/api/productos';
    const method = id ? 'PUT' : 'POST';

    try {
        const respuesta = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });

        if (respuesta.ok) {
            cerrarFormularioProducto();
            document.getElementById('modal-exito').classList.remove('hidden');

            try {
                await cargarDatosInventarioCRUD();
                cargarProductosInicio();
            } catch (err) {
                console.error("Error al refrescar las listas:", err);
            }
        }
        else {
            const errorServidor = await respuesta.json().catch(() => ({}));
            const mensajeError = errorServidor.msg || "Hubo un problema al guardar el producto.";
            alert(`⚠️ No se pudo guardar: ${mensajeError}\n\n(Verifica que el código de barras no esté repetido en otro producto)`);
        }

    } catch (error) {
        console.error("Error crítico en la petición:", error);
        alert("Error de conexión con el servidor. Inténtalo de nuevo.");
    }
};

window.eliminarProductoCRUD = async function (id) {
    if (!confirm("¿Seguro que deseas eliminar este producto por completo?")) return;

    try {
        const respuesta = await fetch(`/api/productos/${id}`, { method: 'DELETE' });
        if (respuesta.ok) {
            await cargarDatosInventarioCRUD();
            cargarProductosInicio();
        } else {
            alert("No se pudo eliminar el producto.");
        }
    } catch (error) {
        console.error(error);
    }
};

// ====== 📷 ESCÁNER DE CÓDIGO DE BARRAS ======
const btnEscaner = document.getElementById('btn-escaner');
const contenedorCamara = document.getElementById('contenedor-camara');
const btnCerrarCamara = document.getElementById('btn-cerrar-camara');
let html5QrcodeScanner = null;

function reproducirBip() {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.frequency.value = 1000;
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
}

btnEscaner.addEventListener('click', () => {
    contenedorCamara.classList.remove('hidden');
    html5QrcodeScanner = new Html5Qrcode("lector-codigo");

    const config = { fps: 15, qrbox: { width: 280, height: 120 } };

    html5QrcodeScanner.start(
        { facingMode: "environment" },
        config,
        onScanSuccess
    ).catch(err => {
        console.error("Error al abrir la cámara:", err);
        alert("No se pudo acceder a la cámara trasera.");
        contenedorCamara.classList.add('hidden');
    });
});

async function onScanSuccess(decodedText) {
    reproducirBip();
    apagarCamara();

    try {
        const respuesta = await fetch(`/api/productos/buscar?q=${encodeURIComponent(decodedText)}`);
        const productos = await respuesta.json();

        if (productos && productos.length > 0) {
            const prod = productos[0];
            agregarAlCarrito(prod.id_producto, prod.nombre, prod.precio_venta);
        } else {
            alert(`⚠️ Código no registrado: ${decodedText}`);
        }
    } catch (error) {
        console.error("Error al procesar código escaneado:", error);
    }
}

function apagarCamara() {
    if (html5QrcodeScanner) {
        html5QrcodeScanner.stop().then(() => {
            contenedorCamara.classList.add('hidden');
        }).catch(err => console.error("Error al detener el escáner:", err));
    } else {
        contenedorCamara.classList.add('hidden');
    }
}

btnCerrarCamara.addEventListener('click', apagarCamara);

window.cerrarModalExito = function () {
    document.getElementById('modal-exito').classList.add('hidden');
};

// ====== 📷 ESCÁNER EXCLUSIVO PARA EL FORMULARIO DE PRODUCTOS ======
let html5QrcodeScannerForm = null;

window.activarEscanerFormulario = function () {
    const contenedorCamaraForm = document.getElementById('contenedor-camara-form');
    contenedorCamaraForm.classList.remove('hidden');

    html5QrcodeScannerForm = new Html5Qrcode("lector-codigo-form");

    const config = {
        fps: 15,
        qrbox: { width: 240, height: 100 }
    };

    html5QrcodeScannerForm.start(
        { facingMode: "environment" },
        config,
        (decodedText) => {
            reproducirBip();
            document.getElementById('form-codigo').value = decodedText;
            apagarCamaraFormulario();
        }
    ).catch(err => {
        console.error("Error al abrir cámara del formulario:", err);
        alert("No se pudo acceder a la cámara trasera.");
        contenedorCamaraForm.classList.add('hidden');
    });
};

window.apagarCamaraFormulario = function () {
    const contenedorCamaraForm = document.getElementById('contenedor-camara-form');
    if (html5QrcodeScannerForm) {
        html5QrcodeScannerForm.stop().then(() => {
            contenedorCamaraForm.classList.add('hidden');
        }).catch(err => console.error("Error al detener escáner formulario:", err));
    } else {
        contenedorCamaraForm.classList.add('hidden');
    }
};

// ====== 🔄 CIERRE SEGURO DEL FORMULARIO DE PRODUCTOS ======
window.cerrarFormularioProducto = function () {
    try {
        if (html5QrcodeScannerForm) {
            html5QrcodeScannerForm.stop().catch(err => console.log("Lector ya estaba detenido o apagado"));
        }
    } catch (err) {
        console.error("Error al detener cámara del formulario:", err);
    }

    const contenedorCamaraForm = document.getElementById('contenedor-camara-form');
    if (contenedorCamaraForm) {
        contenedorCamaraForm.classList.add('hidden');
    }

    if (modalFormProd) {
        modalFormProd.classList.add('hidden');
    }
};

// ====== 📅 GENERACIÓN DINÁMICA DE MESES EN EL FILTRO ======
async function inicializarFiltrosPeriodo() {
    try {
        const respuesta = await fetch('/api/ventas/meses');
        const periodos = await respuesta.json();

        const selector = document.getElementById('filtro-periodo');
        if (!selector) return;

        selector.innerHTML = '<option value="hoy">📅 Solo Hoy (Corte actual)</option>';

        const nombresMeses = [
            "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
            "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
        ];

        periodos.forEach(p => {
            if (!p.anio || !p.mes) return;

            const mesFormateado = p.mes < 10 ? `0${p.mes}` : p.mes;
            const valorOption = `${p.anio}-${mesFormateado}`;
            const textoOption = `📅 ${nombresMeses[p.mes - 1]} ${p.anio}`;

            const opt = document.createElement('option');
            opt.value = valorOption;
            opt.textContent = textoOption;
            selector.appendChild(opt);
        });

    } catch (e) {
        console.error("Error al inicializar los meses del filtro:", e);
    }
}

// ====== 🔄 INICIALIZACIÓN GENERAL ======
async function cargarProductosInicio() {
    try {
        const respuesta = await fetch('/api/productos/buscar');
        const productos = await respuesta.json();
        renderizarResultados(productos);
    } catch (error) {
        console.error('Error al cargar productos iniciales:', error);
    }
}

const funcionInicioOriginal = cargarProductosInicio;
async function inicializarAppCompleta() {
    await funcionInicioOriginal();
    await inicializarFiltrosPeriodo();
}

document.addEventListener('DOMContentLoaded', inicializarAppCompleta);

// ====== 🎨 INTERRUPTOR DE TEMA GLOBAL ESTILO NEÓN (CYBERPUNK) ======
window.alternarTemaNeon = function() {
    // Aplicamos el tema neón directamente a toda la página (body)
    const esNeon = document.body.classList.toggle('tema-neon');
    const btnTema = document.getElementById('btn-tema');
    
    if (!btnTema) return;

    // Cambiamos los estilos y texto del botón del menú según el estado
    if (esNeon) {
        btnTema.className = "w-full flex items-center justify-center gap-2 bg-cyan-500 text-black font-black text-xs uppercase tracking-wider py-3.5 rounded-xl shadow-[0_0_15px_rgba(0,240,255,0.6)] active:scale-95 transition-all border-none";
        btnTema.innerHTML = `☀️ Modo Claro`;
    } else {
        btnTema.className = "w-full flex items-center justify-center gap-2 bg-gray-900 hover:bg-gray-800 text-gray-300 font-bold text-xs uppercase tracking-wider py-3.5 rounded-xl shadow-md active:scale-95 transition-all border border-gray-800";
        btnTema.innerHTML = `🕶️ Modo Neón`;
    }
};