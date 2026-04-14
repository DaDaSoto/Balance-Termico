/**
 * guardar.js
 * Módulo de Gestión de Datos y Lógica de Colectores
 * Balcarce Ingeniería Térmica - 2025
 */

// ─── NOTIFICACIONES (TOAST) ──────────────────────────────────────────────────

(function crearToast() {
    if (document.getElementById('toast')) return;
    const t = document.createElement('div');
    t.id = 'toast';
    document.body.appendChild(t);
})();

function mostrarToast(mensaje, esError = false) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = mensaje;
    t.className = esError ? 'show error' : 'show';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.className = ''; }, 3000);
}

// ─── LÓGICA DE COLECTORES (NUEVA) ─────────────────────────────────────────────

/**
 * Calcula el desglose de vías agrupando por ID de colector.
 * Se debe llamar al final de la función calcular() principal.
 */
// Agrega esto dentro de actualizarDetalleColectores, al principio:
function actualizarDetalleColectores() {
    const tipo = _detectarTipo();
    if (tipo !== 'piso-radiante') return;

    const filas = document.querySelectorAll('#tablaPiso tbody tr');
    const maxL = parseFloat(document.getElementById('maxL')?.value) || 100;
    const grupos = {};

    filas.forEach(fila => {
        const id = fila.querySelector('.col-id')?.value.trim();
        // Importante: Asegúrate que la celda de metros de cañería tenga la clase 'res-pex'
        const metrosPex = parseFloat(fila.querySelector('.res-pex')?.textContent) || 0;

        if (id && id !== "") {
            if (!grupos[id]) grupos[id] = 0;
            grupos[id] += metrosPex;
        }
    });

    let detalleHTML = "";
    let totalViasGlobal = 0;

    const idsOrdenados = Object.keys(grupos).sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));

    idsOrdenados.forEach(id => {
        const vias = Math.ceil(grupos[id] / maxL);
        totalViasGlobal += vias;
        detalleHTML += `
            <div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,0.1); font-size: 0.85rem; font-family: sans-serif;">
                <span>Colector ${id}:</span>
                <strong style="color: #f0a070;">${vias} Vías</strong>
            </div>
        `;
    });

    // Inyectar el desglose
    const contenedorVias = document.getElementById('resultado-vias'); 
    if (contenedorVias) {
        contenedorVias.innerHTML = detalleHTML || "<span style='opacity:0.6; font-size:0.7rem;'>Defina ID de colector</span>";
    }

    // Actualizar el número total que ya tenías
    const totalCircEl = document.getElementById('totalCirc');
    if (totalCircEl) {
        totalCircEl.textContent = totalViasGlobal;
    }
}

// ─── UTILIDADES DE SISTEMA ───────────────────────────────────────────────────

function _detectarTipo() {
    if (window.TIPO_BALANCE) return window.TIPO_BALANCE;
    if (document.getElementById('tablaPiso'))      return 'piso-radiante';
    if (document.getElementById('tablaAmbientes')) return 'radiadores';
    return 'desconocido';
}

function _set(id, valor) {
    const el = document.getElementById(id);
    if (el && valor !== undefined) el.value = valor;
}

function _esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ─── GUARDAR ──────────────────────────────────────────────────────────────────

function guardarBalance() {
    const tipo = _detectarTipo();
    const datos = { _meta: {
        version: '1.4', 
        tipo,
        fecha: new Date().toISOString(),
        app: 'Calculador Térmico Balcarce'
    }};

    datos.cliente = {
        nombre:      document.getElementById('clienteNombre')?.value      || '',
        direccion:   document.getElementById('clienteDireccion')?.value   || '',
        presupuesto: document.getElementById('clientePresupuesto')?.value || ''
    };

    // Guardar Notas (tanto la general como la de AC)
    datos.notasGenerales = document.querySelector('.notas-proyecto')?.value || '';
    datos.notasAC = document.querySelector('.section-frigorias .notas-proyecto')?.value || '';

    datos.config = {
        tempExt: document.getElementById('tempExt')?.value || '',
        tempInt: document.getElementById('tempInt')?.value || '',
        tempImp: document.getElementById('tempImp')?.value || ''
    };

    if (tipo === 'radiadores') {
        datos.config.kcalNominal   = document.getElementById('kcalNominal')?.value    || '';
        datos.config.dtAguaCaldera = document.getElementById('dtAguaCaldera')?.value  || '';
        datos.config.maxSeccGlobal = document.getElementById('maxSeccGlobal')?.value  || '';

        datos.ambientes = [];
        document.querySelectorAll('#tablaAmbientes tbody tr').forEach(fila => {
            datos.ambientes.push({
                nombre:    fila.querySelector('.nombre-ambiente')?.value || '',
                sup:       fila.querySelector('.sup')?.value         || '0',
                uMuro:     fila.querySelector('.uMuro')?.value       || '',
                vid:       fila.querySelector('.vid')?.value         || '0',
                renov:     fila.querySelector('.renov')?.value       || '0.5',
                indivKcal: fila.querySelector('.indiv-kcal')?.value || '',
                indivMax:  fila.querySelector('.indiv-max')?.value  || ''
            });
        });
    } else {
        datos.config.maxL   = document.getElementById('maxL')?.value   || '';
        datos.config.margen = document.getElementById('margen')?.value || '';

        datos.ambientes = [];
        document.querySelectorAll('#tablaPiso tbody tr').forEach(fila => {
            datos.ambientes.push({
                grupo:  fila.querySelector('.col-id')?.value || '1',
                nombre: fila.querySelector('.nombre-ambiente')?.value || '',
                supT:   fila.querySelector('.supT')?.value  || '0',
                supU:   fila.querySelector('.supU')?.value  || '0',
                vid:    fila.querySelector('.vid')?.value   || '0',
                uMuro:  fila.querySelector('.uMuro')?.value || ''
            });
        });
    }

    // Frigorías AC — se guarda también el nombre para detectar filas eliminadas al restaurar
    datos.frigorias = [];
    if (document.getElementById('tbodyFrigorias')) {
        document.querySelectorAll('#tbodyFrigorias tr').forEach(fila => {
            datos.frigorias.push({
                nombre: fila.querySelector('.td-amb')?.innerText?.trim() || '',
                req:    fila.querySelector('.slider-req')?.value         || '150',
                oferta: fila.querySelector('.input-ofrecida')?.value     || ''
            });
        });
    }

    const limpiar = str => String(str || '').trim().replace(/[\\/:*?"<>|]/g, '').trim();
    const partNombre = limpiar(datos.cliente.nombre) || 'Sin Nombre';
    const partPres = limpiar(datos.cliente.presupuesto) || '0000';
    const hoy = new Date();
    const partFecha = `${String(hoy.getDate()).padStart(2,'0')}-${String(hoy.getMonth()+1).padStart(2,'0')}-${hoy.getFullYear()}`;

    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${partNombre} - Pres ${partPres} - ${partFecha}.json`;
    link.click();
    
    mostrarToast('✅ Balance guardado correctamente');
}

// ─── CARGAR ───────────────────────────────────────────────────────────────────

function cargarBalance(event) {
    const archivo = event.target.files[0];
    if (!archivo) return;
    event.target.value = '';

    const reader = new FileReader();
    reader.onload = function (e) {
        let datos;
        try {
            datos = JSON.parse(e.target.result);
        } catch {
            mostrarToast('❌ Archivo inválido.', true);
            return;
        }
        _restaurarBalance(datos);
    };
    reader.readAsText(archivo);
}

function _restaurarBalance(datos) {
    const tipo = datos._meta.tipo;

    _set('clienteNombre',      datos.cliente?.nombre);
    _set('clienteDireccion',   datos.cliente?.direccion);
    _set('clientePresupuesto', datos.cliente?.presupuesto);

    // Restaurar Notas
    const notaGen = document.querySelector('.notas-proyecto');
    if (notaGen && datos.notasGenerales) {
        notaGen.value = datos.notasGenerales;
        notaGen.style.height = notaGen.scrollHeight + 'px';
    }

    _set('tempExt', datos.config?.tempExt);
    _set('tempInt', datos.config?.tempInt);
    _set('tempImp', datos.config?.tempImp);

    if (tipo === 'radiadores') {
        _set('kcalNominal',   datos.config?.kcalNominal);
        _set('dtAguaCaldera', datos.config?.dtAguaCaldera);
        _set('maxSeccGlobal', datos.config?.maxSeccGlobal);
        _restaurarFilasRadiadores(datos.ambientes || []);
    } else {
        _set('maxL',   datos.config?.maxL);
        _set('margen', datos.config?.margen);
        _restaurarFilasPiso(datos.ambientes || []);
    }

    // Ejecutar cálculos generales
    if (typeof calcular === 'function') {
        calcular();
        // Forzamos el detalle de colectores tras cargar
        setTimeout(actualizarDetalleColectores, 100);
    }

    // Restaurar AC
    if (datos.frigorias?.length > 0) {
        setTimeout(() => {
            const notaAC = document.querySelector('.section-frigorias .notas-proyecto');
            if (notaAC && datos.notasAC) {
                notaAC.value = datos.notasAC;
                notaAC.style.height = notaAC.scrollHeight + 'px';
            }

            // Construir set de nombres guardados (solo los que el usuario dejó)
            const nombresFrig = datos.frigorias
                .map(f => (f.nombre || '').trim())
                .filter(n => n !== '');
            const tienaNombres = nombresFrig.length > 0 &&
                                 nombresFrig.length < datos.frigorias.length + 1;

            // Eliminar del DOM las filas cuyo ambiente no está en el JSON guardado
            if (tienaNombres || nombresFrig.length > 0) {
                document.querySelectorAll('#tbodyFrigorias tr').forEach(fila => {
                    const nom = fila.querySelector('.td-amb')?.innerText?.trim() || '';
                    if (nom !== '' && !nombresFrig.includes(nom)) {
                        fila.remove();
                    }
                });
            }

            // Aplicar req y oferta por nombre de ambiente
            document.querySelectorAll('#tbodyFrigorias tr').forEach(fila => {
                const nom  = fila.querySelector('.td-amb')?.innerText?.trim() || '';
                const frig = datos.frigorias.find(f => (f.nombre || '').trim() === nom);
                if (!frig) return;
                const slider = fila.querySelector('.slider-req');
                if (slider) slider.value = frig.req || '150';
                const ofr = fila.querySelector('.input-ofrecida');
                if (ofr) ofr.value = frig.oferta || '';
            });

            if (typeof window._frigoriasActualizar === 'function') window._frigoriasActualizar();
        }, 250);
    }
}

// ─── RESTAURAR FILAS (TABLAS) ────────────────────────────────────────────────

function _restaurarFilasRadiadores(ambientes) {
    const tbody = document.querySelector('#tablaAmbientes tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    ambientes.forEach(amb => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><button class="no-print btn-config" onclick="toggleExtra(this)">⚙️</button></td>
            <td>
                <textarea class="nombre-ambiente" rows="1" oninput="this.style.height = ''; this.style.height = this.scrollHeight + 'px'">${_esc(amb.nombre)}</textarea>
                <div class="extra-params">
                    <label>Kcal X Seccion:</label>
                    <input type="number" class="indiv-kcal" value="${_esc(amb.indivKcal)}" oninput="calcular()">
                    <label>Max Secciones:</label>
                    <input type="number" class="indiv-max" value="${_esc(amb.indivMax)}" oninput="calcular()">
                </div>
            </td>
            <td><input type="number" class="sup" value="${_esc(amb.sup)}" oninput="calcular()"></td>
            <td>
                <select class="uMuro" onchange="calcular()">
                    <option value="1.95" ${amb.uMuro==='1.95'?'selected':''}>A</option>
                    <option value="1.60" ${amb.uMuro==='1.60'?'selected':''}>B</option>
                    <option value="1.45" ${amb.uMuro==='1.45'?'selected':''}>C</option>
                    <option value="0.40" ${amb.uMuro==='0.40'?'selected':''}>D</option>
                </select>
            </td>
            <td><input type="number" class="vid" value="${_esc(amb.vid)}" oninput="calcular()"></td>
            <td><input type="number" class="renov" value="${_esc(amb.renov)}" oninput="calcular()"></td>
            <td class="res-kcal">0</td><td class="res-secc">0</td><td class="res-cant-rad">0</td>
            <td class="no-print td-del"><button class="btn-del" onclick="eliminarFila(this)">🗑️</button></td>
        `;
        tbody.appendChild(tr);
        const tx = tr.querySelector('textarea');
        tx.style.height = tx.scrollHeight + 'px';
    });
}

function _restaurarFilasPiso(ambientes) {
    const tbody = document.querySelector('#tablaPiso tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    ambientes.forEach(amb => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="text" class="col-id" value="${_esc(amb.grupo)}" oninput="calcular()"></td>
            <td>
                <textarea class="nombre-ambiente" rows="1" oninput="this.style.height = ''; this.style.height = this.scrollHeight + 'px'">${_esc(amb.nombre)}</textarea>
            </td>
            <td><input type="number" class="supT" value="${_esc(amb.supT)}" oninput="calcular()"></td>
            <td><input type="number" class="supU" value="${_esc(amb.supU)}" oninput="calcular()"></td>
            <td><input type="number" class="vid"  value="${_esc(amb.vid)}"  oninput="calcular()"></td>
            <td>
                <select class="uMuro" onchange="calcular()">
                    <option value="1.95" ${amb.uMuro==='1.95'?'selected':''}>A</option>
                    <option value="1.60" ${amb.uMuro==='1.60'?'selected':''}>B</option>
                    <option value="1.45" ${amb.uMuro==='1.45'?'selected':''}>C</option>
                    <option value="0.40" ${amb.uMuro==='0.40'?'selected':''}>D</option>
                </select>
            </td>
            <td class="res-kcal">0</td>
            <td class="res-paso highlight-text">-</td>
            <td class="res-pex">0</td>
            <td class="res-circ">0</td>
            <td class="no-print td-del"><button class="btn-del" onclick="eliminarFila(this)">🗑️</button></td>
        `;
        tbody.appendChild(tr);
        const tx = tr.querySelector('textarea');
        tx.style.height = tx.scrollHeight + 'px';
    });
}

// Exportar funciones para uso global
window.actualizarDetalleColectores = actualizarDetalleColectores;

// ─── EXPORTAR A EXCEL (Dinámico + Estilizado) ────────────────────────────────

function exportarExcel() {
    const tipo = _detectarTipo();

    function _conSheetJS(cb) {
        if (window.XLSX) { cb(); return; }
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
        s.onload  = cb;
        s.onerror = () => mostrarToast('❌ No se pudo cargar el exportador Excel.', true);
        document.head.appendChild(s);
    }

    // ── Paleta corporativa Balcarce ───────────────────────────────────────────
    const C = {
        azul:       '152A87',   // Azul Balcarce
        naranja:    'B44A32',   // Naranja Balcarce
        azulClaro:  'D6DCF5',   // Fondo header tabla
        narClaro:   'F5DDD8',   // Fondo resultado
        amarillo:   'FFF3CD',   // Fondo parámetros
        verde:      'D4EDDA',   // Cálculo OK
        verdeOsc:   '155724',   // Texto cálculo
        blanco:     'FFFFFF',
        grisClaro:  'F8F9FA',
        grisMedio:  'DEE2E6',
        textoOsc:   '212529',
        azulTexto:  '0D1F6E',
    };

    // ── Helper: crear objeto de estilo de celda ───────────────────────────────
    function _estilo(opts = {}) {
        const e = {};
        if (opts.fondo)   e.fill   = { fgColor: { rgb: opts.fondo }, patternType: 'solid' };
        if (opts.negrita || opts.color || opts.tamaño || opts.fuente || opts.italica) {
            e.font = {};
            if (opts.negrita) e.font.bold   = true;
            if (opts.italica) e.font.italic = true;
            if (opts.color)   e.font.color  = { rgb: opts.color };
            if (opts.tamaño)  e.font.sz     = opts.tamaño;
            if (opts.fuente)  e.font.name   = opts.fuente;
        }
        if (opts.alinH || opts.alinV || opts.wrap) {
            e.alignment = {};
            if (opts.alinH) e.alignment.horizontal = opts.alinH;
            if (opts.alinV) e.alignment.vertical   = opts.alinV;
            if (opts.wrap)  e.alignment.wrapText   = true;
        }
        if (opts.borde) {
            const b = { style: opts.borde === 'fino' ? 'thin' : 'medium', color: { rgb: opts.bordeColor || '888888' } };
            e.border = { top: b, bottom: b, left: b, right: b };
        }
        if (opts.bordeInf) {
            e.border = e.border || {};
            e.border.bottom = { style: 'medium', color: { rgb: opts.bordeColor || C.naranja } };
        }
        if (opts.numFmt) e.numFmt = opts.numFmt;
        return e;
    }

    // ── Helper: aplicar estilo a rango "A1:D4" ────────────────────────────────
    function _estiloRango(ws, ref, opts) {
        const rng = XLSX.utils.decode_range(ref);
        for (let R = rng.s.r; R <= rng.e.r; R++) {
            for (let C2 = rng.s.c; C2 <= rng.e.c; C2++) {
                const addr = XLSX.utils.encode_cell({ r: R, c: C2 });
                if (!ws[addr]) ws[addr] = { v: '', t: 's' };
                ws[addr].s = _estilo(opts);
            }
        }
    }

    // ── Helper: escribir celda con estilo ─────────────────────────────────────
    function _cel(ws, addr, valor, opts = {}, tipo_cel) {
        const t = tipo_cel || (typeof valor === 'number' ? 'n' : (typeof valor === 'string' && valor.startsWith('=') ? 'n' : 's'));
        ws[addr] = { v: valor, t, s: _estilo(opts) };
        if (typeof valor === 'string' && valor.startsWith('=')) {
            ws[addr].f = valor.substring(1);
            ws[addr].t = 'n';
            ws[addr].v = 0;
        }
    }

    // ── Helper: fila de encabezado de sección ─────────────────────────────────
    function _seccion(ws, row, colFin, texto) {
        const addr = XLSX.utils.encode_cell({ r: row, c: 0 });
        _cel(ws, addr, texto, { fondo: C.azul, negrita: true, color: C.blanco, tamaño: 10, alinH: 'left', alinV: 'center' });
        for (let c = 1; c <= colFin; c++) {
            const a = XLSX.utils.encode_cell({ r: row, c });
            ws[a] = { v: '', t: 's', s: _estilo({ fondo: C.azul }) };
        }
    }

    // ── Helper: fila de dato etiqueta/valor ───────────────────────────────────
    function _dato(ws, row, label, valor, esNum = false) {
        _cel(ws, XLSX.utils.encode_cell({ r: row, c: 0 }), label,
             { fondo: C.grisClaro, negrita: true, color: C.azulTexto, alinH: 'left', borde: 'fino', bordeColor: C.grisMedio });
        _cel(ws, XLSX.utils.encode_cell({ r: row, c: 1 }), valor,
             { fondo: C.blanco, alinH: esNum ? 'right' : 'left', borde: 'fino', bordeColor: C.grisMedio }, esNum ? 'n' : 's');
    }

    _conSheetJS(function () {
        const wb = XLSX.utils.book_new();
        const hoy = new Date();
        const fechaStr = `${String(hoy.getDate()).padStart(2,'0')}/${String(hoy.getMonth()+1).padStart(2,'0')}/${hoy.getFullYear()}`;
        const limpiar  = str => String(str || '').trim().replace(/[\\/:*?"<>|]/g, '').trim();

        // ════════════════════════════════════════════════════════════════════
        //  HOJA 1 — PROYECTO
        // ════════════════════════════════════════════════════════════════════
        const wsP = {};

        // Título principal
        _cel(wsP, 'A1', 'BALCARCE INGENIERÍA TÉRMICA',
             { fondo: C.azul, negrita: true, color: C.blanco, tamaño: 14, alinH: 'center', alinV: 'center' });
        _cel(wsP, 'A2', tipo === 'radiadores' ? 'Cálculo Dinámico de Radiadores' : 'Cálculo Dinámico de Piso Radiante',
             { fondo: C.naranja, negrita: true, color: C.blanco, tamaño: 11, alinH: 'center', alinV: 'center' });
        wsP['!merges'] = [
            { s:{r:0,c:0}, e:{r:0,c:3} },
            { s:{r:1,c:0}, e:{r:1,c:3} },
        ];
        wsP['A1'].s.alignment = { horizontal: 'center', vertical: 'center' };
        wsP['A2'].s.alignment = { horizontal: 'center', vertical: 'center' };

        // Sección cliente (fila 3 = índice 2)
        _seccion(wsP, 3, 3, '  DATOS DEL PROYECTO');
        _dato(wsP, 4, 'Cliente',        document.getElementById('clienteNombre')?.value      || '—');
        _dato(wsP, 5, 'Dirección',      document.getElementById('clienteDireccion')?.value   || '—');
        _dato(wsP, 6, 'N° Presupuesto', document.getElementById('clientePresupuesto')?.value || '—');
        _dato(wsP, 7, 'Fecha',          fechaStr);
        _dato(wsP, 8, 'Tipo de Cálculo', tipo === 'radiadores' ? 'Radiadores' : 'Piso Radiante');

        // Sección parámetros (fila 10 = índice 9) — CELDAS EDITABLES (azul)
        _seccion(wsP, 10, 3, '  PARÁMETROS GLOBALES  (celdas en azul = editables)');

        const paramBase = [
            ['Temp. Exterior (°C)',       'tempExt',       true ],
            ['Temp. Interior (°C)',       'tempInt',       true ],
            ['Temp. Impulsión (°C)',      'tempImp',       true ],
        ];
        const paramExtra = tipo === 'radiadores' ? [
            ['Kcal/h Nominal (ΔT 60)',    'kcalNominal',   true ],
            ['ΔT Agua Caldera (°C)',       'dtAguaCaldera', true ],
            ['Máx. Secciones / Rad',      'maxSeccGlobal', true ],
        ] : [
            ['Largo Máx. Circuito (m)',   'maxL',          true ],
            ['Margen Seguridad (%)',       'margen',        true ],
        ];

        [...paramBase, ...paramExtra].forEach(([label, id, editable], i) => {
            const row  = 11 + i;
            const val  = parseFloat(document.getElementById(id)?.value) || 0;
            _cel(wsP, XLSX.utils.encode_cell({ r: row, c: 0 }), label,
                 { fondo: C.amarillo, negrita: true, color: C.azulTexto, alinH: 'left', borde: 'fino', bordeColor: C.grisMedio });
            _cel(wsP, XLSX.utils.encode_cell({ r: row, c: 1 }), val,
                 { fondo: C.blanco, color: '0000FF', negrita: true, alinH: 'right', borde: 'fino', bordeColor: C.grisMedio }, 'n');
        });

        // Notas
        const notasRow = 11 + paramBase.length + paramExtra.length + 1;
        _seccion(wsP, notasRow, 3, '  NOTAS DEL PROYECTO');
        const notaVal = document.querySelector('.notas-proyecto')?.value || '';
        _cel(wsP, XLSX.utils.encode_cell({ r: notasRow + 1, c: 0 }), notaVal,
             { fondo: C.blanco, alinH: 'left', wrap: true, borde: 'fino', bordeColor: C.grisMedio });
        wsP['!merges'].push({ s: { r: notasRow+1, c: 0 }, e: { r: notasRow+1, c: 3 } });

        wsP['!ref']  = `A1:D${notasRow + 2}`;
        wsP['!cols'] = [{ wch: 30 }, { wch: 28 }, { wch: 15 }, { wch: 15 }];
        wsP['!rows'] = [{ hpt: 26 }, { hpt: 20 }];
        XLSX.utils.book_append_sheet(wb, wsP, 'Proyecto');

        // ════════════════════════════════════════════════════════════════════
        //  HOJA 2 — BALANCE TÉRMICO
        // ════════════════════════════════════════════════════════════════════
        const wsB = {};
        wsB['!merges'] = [];

        // Referencia a parámetros en hoja Proyecto
        // Fila de índice en hoja Proyecto: tempExt=fila12(B12), tempInt=B13, tempImp=B14
        // Radiadores: kcalNom=B15, dtCaldera=B16, maxSecc=B17
        // Piso:       maxL=B15, margen=B16
        // (índice Excel base-1 = índice JS + 1)
        const pRef = (id) => {
            const mapa = tipo === 'radiadores'
                ? { tempExt: 12, tempInt: 13, tempImp: 14, kcalNominal: 15, dtAguaCaldera: 16, maxSeccGlobal: 17 }
                : { tempExt: 12, tempInt: 13, tempImp: 14, maxL: 15, margen: 16 };
            return `Proyecto!$B$${mapa[id]}`;
        };

        // ── Título hoja Balance ───────────────────────────────────────────────
        const tituloB = tipo === 'radiadores' ? 'BALANCE TÉRMICO — RADIADORES' : 'BALANCE TÉRMICO — PISO RADIANTE';
        _cel(wsB, 'A1', tituloB, { fondo: C.azul, negrita: true, color: C.blanco, tamaño: 12, alinH: 'center' });

        if (tipo === 'radiadores') {
            // ── Fórmulas intermedias (filas 2-3, ocultas visualmente) ─────────
            // B2 = dT_clima = tempInt - tempExt
            // B3 = dT_rad_amb = tempImp - 0.5*dtCaldera - tempInt
            // B4 = emisionBase = kcalNom * (dT_rad_amb/60)^1.3  (se usa por fila)
            _cel(wsB, 'A2', 'ΔT Clima (°C)',    { fondo: C.amarillo, negrita: true, color: C.azulTexto, borde: 'fino', bordeColor: C.grisMedio });
            wsB['B2'] = { f: `${pRef('tempInt')}-${pRef('tempExt')}`, t: 'n', v: 0,
                          s: _estilo({ fondo: C.amarillo, color: '0000FF', negrita: true, alinH: 'right', borde: 'fino', bordeColor: C.grisMedio }) };

            _cel(wsB, 'A3', 'ΔT Rad/Amb (°C)',  { fondo: C.amarillo, negrita: true, color: C.azulTexto, borde: 'fino', bordeColor: C.grisMedio });
            wsB['B3'] = { f: `${pRef('tempImp')}-0.5*${pRef('dtAguaCaldera')}-${pRef('tempInt')}`, t: 'n', v: 0,
                          s: _estilo({ fondo: C.amarillo, color: '0000FF', negrita: true, alinH: 'right', borde: 'fino', bordeColor: C.grisMedio }) };

            _cel(wsB, 'A4', 'Emisión Real (kcal/h/secc)', { fondo: C.amarillo, negrita: true, color: C.azulTexto, borde: 'fino', bordeColor: C.grisMedio });
            wsB['B4'] = { f: `${pRef('kcalNominal')}*(B3/60)^1.3`, t: 'n', v: 0,
                          s: _estilo({ fondo: C.amarillo, color: '0000FF', negrita: true, alinH: 'right', numFmt: '0.00', borde: 'fino', bordeColor: C.grisMedio }) };

            wsB['!merges'].push({ s:{r:0,c:0}, e:{r:0,c:7} });

            // ── Encabezados tabla ─────────────────────────────────────────────
            const hdrs = ['Ambiente','Sup. (m²)','Coef. U Muro','Vidrio (m²)','Renov/h','Kcal/h','Secciones','Radiadores'];
            const hdrOpts = { fondo: C.azul, negrita: true, color: C.blanco, alinH: 'center', alinV: 'center', borde: 'fino', bordeColor: C.azul };
            hdrs.forEach((h, c) => _cel(wsB, XLSX.utils.encode_cell({ r: 5, c }), h, hdrOpts));

            // ── Filas de datos con fórmulas ───────────────────────────────────
            const filasDom = Array.from(document.querySelectorAll('#tablaAmbientes tbody tr'));
            const DATA_START = 6; // fila índice 6 = Excel fila 7

            filasDom.forEach((fila, i) => {
                const r   = DATA_START + i;
                const rEx = r + 1; // Excel base-1
                const par = i % 2 === 0;

                const nombre    = fila.querySelector('.nombre-ambiente')?.value?.trim() || '';
                const sup       = parseFloat(fila.querySelector('.sup')?.value)         || 0;
                const uMuro     = parseFloat(fila.querySelector('.uMuro')?.value)       || 0;
                const vid       = parseFloat(fila.querySelector('.vid')?.value)         || 0;
                const renov     = parseFloat(fila.querySelector('.renov')?.value)       || 0;
                const indivKcal = parseFloat(fila.querySelector('.indiv-kcal')?.value)  || 0;
                const indivMax  = parseFloat(fila.querySelector('.indiv-max')?.value)   || 0;

                // Kcal/secc individuales: si el ambiente tiene valor propio, se usa; si no, emisión global
                // Usamos el valor directo para la kcal/secc individual (no tiene celda de referencia en Excel)
                const kcalSeccInd = indivKcal > 0 ? indivKcal : null;
                const maxSeccInd  = indivMax  > 0 ? indivMax  : null;

                // Emisión de este ambiente = kcalSeccInd*(dT_rad_amb/60)^1.3  ó  B4 si no tiene individual
                const emRef = kcalSeccInd ? `(${kcalSeccInd}*($B$3/60)^1.3)` : `$B$4`;
                // maxSecc: individual o global
                const maxRef = maxSeccInd ? maxSeccInd : `${pRef('maxSeccGlobal')}`;

                const colFondo = par ? C.blanco : C.grisClaro;
                const baseOpts = { fondo: colFondo, borde: 'fino', bordeColor: C.grisMedio };
                const numOpts  = { ...baseOpts, alinH: 'right' };

                // Col A: nombre
                _cel(wsB, XLSX.utils.encode_cell({r,c:0}), nombre,
                     { ...baseOpts, negrita: true, color: C.azulTexto, alinH: 'left' });
                // Col B: sup
                _cel(wsB, XLSX.utils.encode_cell({r,c:1}), sup, { ...numOpts, color:'0000FF', negrita:true }, 'n');
                // Col C: U muro
                _cel(wsB, XLSX.utils.encode_cell({r,c:2}), uMuro, { ...numOpts, color:'0000FF', negrita:true }, 'n');
                // Col D: vidrio
                _cel(wsB, XLSX.utils.encode_cell({r,c:3}), vid, { ...numOpts, color:'0000FF', negrita:true }, 'n');
                // Col E: renov
                _cel(wsB, XLSX.utils.encode_cell({r,c:4}), renov, { ...numOpts, color:'0000FF', negrita:true }, 'n');

                // Col F: Kcal/h = ROUND( ((sup*1.55*uMuro + vid*5)*dT_clima) + (sup*2.7*renov*0.30*dT_clima) )
                const cB = XLSX.utils.encode_cell({r,c:1});
                const cC = XLSX.utils.encode_cell({r,c:2});
                const cD = XLSX.utils.encode_cell({r,c:3});
                const cE = XLSX.utils.encode_cell({r,c:4});
                const fKcal = `=ROUND((((${cB}*1.55*${cC})+(${cD}*5.0))*$B$2)+((${cB}*2.7)*${cE}*0.30*$B$2),0)`;
                wsB[XLSX.utils.encode_cell({r,c:5})] = {
                    f: fKcal.substring(1), t:'n', v:0,
                    s: _estilo({ fondo: C.verde, color: C.verdeOsc, negrita:true, alinH:'right', numFmt:'#,##0', borde:'fino', bordeColor: C.grisMedio })
                };

                // Col G: Secciones = CEILING(Kcal / emision, 1)
                const cF = XLSX.utils.encode_cell({r,c:5});
                const fSecc = `=IF(${emRef}>0,CEILING(${cF}/${emRef},1),0)`;
                wsB[XLSX.utils.encode_cell({r,c:6})] = {
                    f: fSecc.substring(1), t:'n', v:0,
                    s: _estilo({ fondo: colFondo, negrita:true, alinH:'right', numFmt:'0', borde:'fino', bordeColor: C.grisMedio })
                };

                // Col H: Radiadores = CEILING(Secciones / maxSecc, 1)
                const cG = XLSX.utils.encode_cell({r,c:6});
                const fRad = `=IF(${cG}>0,CEILING(${cG}/${maxRef},1),0)`;
                wsB[XLSX.utils.encode_cell({r,c:7})] = {
                    f: fRad.substring(1), t:'n', v:0,
                    s: _estilo({ fondo: colFondo, negrita:true, color: C.naranja, alinH:'right', numFmt:'0', borde:'fino', bordeColor: C.grisMedio })
                };
            });

            // ── Fila de TOTALES ───────────────────────────────────────────────
            const totRow = DATA_START + filasDom.length;
            const totEx  = totRow + 1;
            const dEx    = DATA_START + 1;

            const totOpts = { fondo: C.azul, negrita: true, color: C.blanco, alinH: 'center', borde: 'fino', bordeColor: C.azul };
            _cel(wsB, XLSX.utils.encode_cell({r:totRow,c:0}), 'TOTALES', totOpts);

            // Suma sup
            wsB[XLSX.utils.encode_cell({r:totRow,c:1})] = {
                f:`SUM(B${dEx}:B${totEx-1})`, t:'n', v:0,
                s:_estilo({...totOpts, numFmt:'0.0'})};
            // Suma vid
            wsB[XLSX.utils.encode_cell({r:totRow,c:3})] = {
                f:`SUM(D${dEx}:D${totEx-1})`, t:'n', v:0,
                s:_estilo({...totOpts, numFmt:'0.0'})};

            // Carga total
            wsB[XLSX.utils.encode_cell({r:totRow,c:5})] = {
                f:`SUM(F${dEx}:F${totEx-1})`, t:'n', v:0,
                s:_estilo({fondo:C.naranja,negrita:true,color:C.blanco,alinH:'right',numFmt:'#,##0',borde:'fino',bordeColor:C.naranja})};
            // Total secciones
            wsB[XLSX.utils.encode_cell({r:totRow,c:6})] = {
                f:`SUM(G${dEx}:G${totEx-1})`, t:'n', v:0,
                s:_estilo({fondo:C.naranja,negrita:true,color:C.blanco,alinH:'right',numFmt:'0',borde:'fino',bordeColor:C.naranja})};
            // Total radiadores
            wsB[XLSX.utils.encode_cell({r:totRow,c:7})] = {
                f:`SUM(H${dEx}:H${totEx-1})`, t:'n', v:0,
                s:_estilo({fondo:C.naranja,negrita:true,color:C.blanco,alinH:'right',numFmt:'0',borde:'fino',bordeColor:C.naranja})};

            // ── Resumen final ─────────────────────────────────────────────────
            const resRow = totRow + 2;
            _seccion(wsB, resRow, 7, '  RESUMEN DE RESULTADOS');
            const resData = [
                ['Carga Térmica Total',  `=F${totEx}`,             '#,##0', ' kcal/h'],
                ['Potencia Caldera +15%',`=ROUND(F${totEx}*1.15,0)`, '#,##0', ' kcal/h'],
                ['Total Secciones',      `=G${totEx}`,             '0',     ' secciones'],
                ['Total Radiadores',     `=H${totEx}`,             '0',     ' unidades'],
            ];
            resData.forEach(([lbl, formula, fmt, unid], i) => {
                const rr = resRow + 1 + i;
                _cel(wsB, XLSX.utils.encode_cell({r:rr,c:0}), lbl,
                     { fondo: C.azulClaro, negrita: true, color: C.azulTexto, alinH: 'left', borde: 'fino', bordeColor: C.grisMedio });
                wsB[XLSX.utils.encode_cell({r:rr,c:1})] = {
                    f: formula.substring(1), t:'n', v:0,
                    s: _estilo({ fondo: C.narClaro, negrita:true, color: C.naranja, alinH:'right', numFmt: fmt, borde:'fino', bordeColor: C.grisMedio })
                };
                _cel(wsB, XLSX.utils.encode_cell({r:rr,c:2}), unid,
                     { fondo: C.narClaro, italica: true, color: C.azulTexto, alinH: 'left', borde: 'fino', bordeColor: C.grisMedio });
            });

            wsB['!ref']  = `A1:H${resRow + resData.length + 1}`;
            wsB['!cols'] = [{wch:26},{wch:11},{wch:12},{wch:12},{wch:10},{wch:14},{wch:12},{wch:13}];
            wsB['!rows'] = [{hpt:22},{hpt:18},{hpt:18},{hpt:18},{hpt:18},{hpt:20}];

        } else {
            // ════ PISO RADIANTE ═══════════════════════════════════════════════

            // Parámetros intermedios visibles (fila 2 a 4, índice 1 a 3)
            _cel(wsB, 'A2', 'ΔT Clima (°C)', { fondo: C.amarillo, negrita:true, color: C.azulTexto, borde:'fino', bordeColor: C.grisMedio });
            wsB['B2'] = { f:`${pRef('tempInt')}-${pRef('tempExt')}`, t:'n', v:0,
                          s: _estilo({fondo:C.amarillo,color:'0000FF',negrita:true,alinH:'right',borde:'fino',bordeColor:C.grisMedio}) };

            _cel(wsB, 'A3', 'Rinde por metro (kcal/h·m)', { fondo: C.amarillo, negrita:true, color: C.azulTexto, borde:'fino', bordeColor: C.grisMedio });
            wsB['B3'] = { f:`1.15*(${pRef('tempImp')}-${pRef('tempInt')})`, t:'n', v:0,
                          s: _estilo({fondo:C.amarillo,color:'0000FF',negrita:true,alinH:'right',numFmt:'0.00',borde:'fino',bordeColor:C.grisMedio}) };

            _cel(wsB, 'A4', 'Multiplicador Margen', { fondo: C.amarillo, negrita:true, color: C.azulTexto, borde:'fino', bordeColor: C.grisMedio });
            wsB['B4'] = { f:`1+(${pRef('margen')}/100)`, t:'n', v:0,
                          s: _estilo({fondo:C.amarillo,color:'0000FF',negrita:true,alinH:'right',numFmt:'0.000',borde:'fino',bordeColor:C.grisMedio}) };

            wsB['!merges'].push({ s:{r:0,c:0}, e:{r:0,c:8} });

            // Encabezados
            const hdrs = ['ID Colector','Ambiente','Sup. Total (m²)','Sup. Útil (m²)','Vidrio (m²)','Coef. U Muro','Kcal/h','Paso (cm)','Long. PEX (m)'];
            hdrs.forEach((h,c) => _cel(wsB, XLSX.utils.encode_cell({r:5,c}), h,
                { fondo: C.azul, negrita:true, color: C.blanco, alinH:'center', borde:'fino', bordeColor: C.azul }));

            const filasDom = Array.from(document.querySelectorAll('#tablaPiso tbody tr'));
            const DATA_START = 6;

            filasDom.forEach((fila, i) => {
                const r   = DATA_START + i;
                const par = i % 2 === 0;

                const gid   = fila.querySelector('.col-id')?.value?.trim() || '1';
                const nombre= fila.querySelector('.nombre-ambiente')?.value?.trim() || '';
                const sT    = parseFloat(fila.querySelector('.supT')?.value) || 0;
                const sU    = parseFloat(fila.querySelector('.supU')?.value) || 0;
                const vid   = parseFloat(fila.querySelector('.vid')?.value)  || 0;
                const uMuro = parseFloat(fila.querySelector('.uMuro')?.value)|| 0;

                const colFondo = par ? C.blanco : C.grisClaro;
                const baseOpts = { fondo: colFondo, borde:'fino', bordeColor: C.grisMedio };

                _cel(wsB, XLSX.utils.encode_cell({r,c:0}), gid,
                     {...baseOpts, negrita:true, color:C.azulTexto, alinH:'center'});
                _cel(wsB, XLSX.utils.encode_cell({r,c:1}), nombre,
                     {...baseOpts, negrita:true, color:C.azulTexto, alinH:'left'});
                _cel(wsB, XLSX.utils.encode_cell({r,c:2}), sT,  {...baseOpts, color:'0000FF', negrita:true, alinH:'right'}, 'n');
                _cel(wsB, XLSX.utils.encode_cell({r,c:3}), sU,  {...baseOpts, color:'0000FF', negrita:true, alinH:'right'}, 'n');
                _cel(wsB, XLSX.utils.encode_cell({r,c:4}), vid, {...baseOpts, color:'0000FF', negrita:true, alinH:'right'}, 'n');
                _cel(wsB, XLSX.utils.encode_cell({r,c:5}), uMuro,{...baseOpts, color:'0000FF', negrita:true, alinH:'right'}, 'n');

                const cC = XLSX.utils.encode_cell({r,c:2}); // supT
                const cD = XLSX.utils.encode_cell({r,c:3}); // supU
                const cE = XLSX.utils.encode_cell({r,c:4}); // vid
                const cF = XLSX.utils.encode_cell({r,c:5}); // uMuro

                // Kcal/h = ROUND( ((sT*1.55*uMuro + vid*5 + sT*2.7*0.30) * dT_clima) * margen, 0 )
                const fKcal = `=ROUND(((${cC}*1.55*${cF})+(${cE}*5.0)+(${cC}*2.7*0.30))*$B$2*$B$4,0)`;
                wsB[XLSX.utils.encode_cell({r,c:6})] = {
                    f: fKcal.substring(1), t:'n', v:0,
                    s: _estilo({fondo:C.verde,color:C.verdeOsc,negrita:true,alinH:'right',numFmt:'#,##0',borde:'fino',bordeColor:C.grisMedio})
                };

                const cG = XLSX.utils.encode_cell({r,c:6}); // kcal
                // pasoM = sU / (Kcal/rinde)  → paso_cm = pasoM*100, limitado 10-22
                // =MIN(22, MAX(10, ROUND( IF(B3>0, cD / (cG/B3), 20)*100, 0 ) ))
                const fPaso = `=MIN(22,MAX(10,ROUND(IF($B$3>0,${cD}/(${cG}/$B$3),20)*100,0)))`;
                wsB[XLSX.utils.encode_cell({r,c:7})] = {
                    f: fPaso.substring(1), t:'n', v:0,
                    s: _estilo({fondo:colFondo,negrita:true,color:C.azul,alinH:'right',numFmt:'0" cm"',borde:'fino',bordeColor:C.grisMedio})
                };

                const cH = XLSX.utils.encode_cell({r,c:7}); // paso_cm
                // PEX = CEILING( sU / (paso_cm/100) * margen, 1 )
                const fPex = `=CEILING(${cD}/(${cH}/100)*$B$4,1)`;
                wsB[XLSX.utils.encode_cell({r,c:8})] = {
                    f: fPex.substring(1), t:'n', v:0,
                    s: _estilo({fondo:colFondo,negrita:true,color:C.naranja,alinH:'right',numFmt:'0" m"',borde:'fino',bordeColor:C.grisMedio})
                };
            });

            // Totales piso
            const totRow = DATA_START + filasDom.length;
            const totEx  = totRow + 1;
            const dEx    = DATA_START + 1;
            const totOpts = { fondo:C.azul, negrita:true, color:C.blanco, alinH:'center', borde:'fino', bordeColor:C.azul };

            _cel(wsB, XLSX.utils.encode_cell({r:totRow,c:0}), 'TOTALES', totOpts);
            _cel(wsB, XLSX.utils.encode_cell({r:totRow,c:1}), '', { fondo:C.azul });
            wsB[XLSX.utils.encode_cell({r:totRow,c:2})] = {
                f:`SUM(C${dEx}:C${totEx-1})`, t:'n', v:0, s:_estilo({...totOpts,numFmt:'0.0'})};
            wsB[XLSX.utils.encode_cell({r:totRow,c:3})] = {
                f:`SUM(D${dEx}:D${totEx-1})`, t:'n', v:0, s:_estilo({...totOpts,numFmt:'0.0'})};
            wsB[XLSX.utils.encode_cell({r:totRow,c:4})] = {
                f:`SUM(E${dEx}:E${totEx-1})`, t:'n', v:0, s:_estilo({...totOpts,numFmt:'0.0'})};
            wsB[XLSX.utils.encode_cell({r:totRow,c:6})] = {
                f:`SUM(G${dEx}:G${totEx-1})`, t:'n', v:0,
                s:_estilo({fondo:C.naranja,negrita:true,color:C.blanco,alinH:'right',numFmt:'#,##0',borde:'fino',bordeColor:C.naranja})};
            wsB[XLSX.utils.encode_cell({r:totRow,c:8})] = {
                f:`SUM(I${dEx}:I${totEx-1})`, t:'n', v:0,
                s:_estilo({fondo:C.naranja,negrita:true,color:C.blanco,alinH:'right',numFmt:'0',borde:'fino',bordeColor:C.naranja})};

            // Resumen piso
            const resRow = totRow + 2;
            _seccion(wsB, resRow, 8, '  RESUMEN DE RESULTADOS');
            const resData = [
                ['Carga Térmica Total',  `=G${totEx}`,                         '#,##0', ' kcal/h'],
                ['Total Metros PEX',     `=I${totEx}`,                         '#,##0', ' m'],
                ['Vías de Colector',     `=CEILING(I${totEx}/${pRef('maxL')},1)`, '0', ' vías totales'],
                ['Caudal',               `=ROUND(G${totEx}/(10*1.16),0)`,      '#,##0', ' L/h'],
            ];
            resData.forEach(([lbl, formula, fmt, unid], i) => {
                const rr = resRow + 1 + i;
                _cel(wsB, XLSX.utils.encode_cell({r:rr,c:0}), lbl,
                     { fondo: C.azulClaro, negrita:true, color: C.azulTexto, alinH:'left', borde:'fino', bordeColor: C.grisMedio });
                wsB[XLSX.utils.encode_cell({r:rr,c:1})] = {
                    f: formula.substring(1), t:'n', v:0,
                    s: _estilo({fondo:C.narClaro,negrita:true,color:C.naranja,alinH:'right',numFmt:fmt,borde:'fino',bordeColor:C.grisMedio})
                };
                _cel(wsB, XLSX.utils.encode_cell({r:rr,c:2}), unid,
                     { fondo: C.narClaro, italica:true, color: C.azulTexto, alinH:'left', borde:'fino', bordeColor: C.grisMedio });
            });

            wsB['!ref']  = `A1:I${resRow + resData.length + 1}`;
            wsB['!cols'] = [{wch:12},{wch:22},{wch:14},{wch:13},{wch:12},{wch:12},{wch:14},{wch:11},{wch:14}];
            wsB['!rows'] = [{hpt:22},{hpt:18},{hpt:18},{hpt:18},{hpt:18},{hpt:20}];
        }

        XLSX.utils.book_append_sheet(wb, wsB, 'Balance Térmico');

        // ════════════════════════════════════════════════════════════════════
        //  HOJA 3 — FRIGORÍAS AC
        // ════════════════════════════════════════════════════════════════════
        const tbodyFrig = document.getElementById('tbodyFrigorias');
        if (tbodyFrig && tbodyFrig.rows.length > 0) {
            const wsF = {};
            wsF['!merges'] = [];

            _cel(wsF, 'A1', 'CÁLCULO DE FRIGORÍAS — AIRE ACONDICIONADO',
                 { fondo: C.azul, negrita:true, color: C.blanco, tamaño:12, alinH:'center' });
            wsF['!merges'].push({ s:{r:0,c:0}, e:{r:0,c:4} });

            const hdrsF = ['Ambiente','Sup. (m²)','Req. (frig/m²)','Frig/h Calculadas','Frig/h Ofrecidas'];
            hdrsF.forEach((h,c) => _cel(wsF, XLSX.utils.encode_cell({r:2,c}), h,
                { fondo: C.azul, negrita:true, color: C.blanco, alinH:'center', borde:'fino', bordeColor: C.azul }));

            const frigFilas = Array.from(tbodyFrig.querySelectorAll('tr'));
            const DATA_F = 3;

            frigFilas.forEach((fila, i) => {
                const r   = DATA_F + i;
                const par = i % 2 === 0;
                const colFondo = par ? C.blanco : C.grisClaro;

                const nombre  = fila.querySelector('.td-amb')?.innerText?.trim() || '';
                const sup     = parseFloat(fila.querySelector('.td-sup')?.innerText) || 0;
                const req     = parseFloat(fila.querySelector('.slider-req')?.value) || 150;
                const ofrecida= parseFloat(fila.querySelector('.input-ofrecida')?.value) || 0;

                _cel(wsF, XLSX.utils.encode_cell({r,c:0}), nombre,
                     { fondo:colFondo, negrita:true, color:C.azulTexto, alinH:'left', borde:'fino', bordeColor:C.grisMedio });
                _cel(wsF, XLSX.utils.encode_cell({r,c:1}), sup,
                     { fondo:colFondo, color:'0000FF', negrita:true, alinH:'right', numFmt:'0.00', borde:'fino', bordeColor:C.grisMedio }, 'n');
                _cel(wsF, XLSX.utils.encode_cell({r,c:2}), req,
                     { fondo:colFondo, color:'0000FF', negrita:true, alinH:'right', numFmt:'0', borde:'fino', bordeColor:C.grisMedio }, 'n');

                // Frig calculadas = ROUND(B * C, 0)
                const cB = XLSX.utils.encode_cell({r,c:1});
                const cC = XLSX.utils.encode_cell({r,c:2});
                wsF[XLSX.utils.encode_cell({r,c:3})] = {
                    f:`ROUND(${cB}*${cC},0)`, t:'n', v:0,
                    s:_estilo({fondo:C.verde,color:C.verdeOsc,negrita:true,alinH:'right',numFmt:'#,##0',borde:'fino',bordeColor:C.grisMedio})
                };

                // Ofrecidas: editable + formato condicional visual (color naranja si > calculadas)
                _cel(wsF, XLSX.utils.encode_cell({r,c:4}), ofrecida,
                     { fondo: ofrecida >= sup*req ? C.verde : (ofrecida > 0 ? 'FFF5F5' : colFondo),
                       color: ofrecida >= sup*req ? C.verdeOsc : (ofrecida > 0 ? 'DC3545' : '0000FF'),
                       negrita:true, alinH:'right', numFmt:'#,##0', borde:'fino', bordeColor:C.grisMedio }, 'n');
            });

            // Totales frigorías
            const totFRow = DATA_F + frigFilas.length;
            const totFEx  = totFRow + 1;
            const dFEx    = DATA_F + 1;
            const totFOpts = { fondo:C.azul, negrita:true, color:C.blanco, alinH:'center', borde:'fino', bordeColor:C.azul };
            _cel(wsF, XLSX.utils.encode_cell({r:totFRow,c:0}), 'TOTALES', totFOpts);
            [1,2].forEach(c => { wsF[XLSX.utils.encode_cell({r:totFRow,c})] = { v:'', t:'s', s:_estilo(totFOpts) }; });
            wsF[XLSX.utils.encode_cell({r:totFRow,c:3})] = {
                f:`SUM(D${dFEx}:D${totFEx-1})`, t:'n', v:0,
                s:_estilo({fondo:C.naranja,negrita:true,color:C.blanco,alinH:'right',numFmt:'#,##0',borde:'fino',bordeColor:C.naranja})};
            wsF[XLSX.utils.encode_cell({r:totFRow,c:4})] = {
                f:`SUM(E${dFEx}:E${totFEx-1})`, t:'n', v:0,
                s:_estilo({fondo:C.naranja,negrita:true,color:C.blanco,alinH:'right',numFmt:'#,##0',borde:'fino',bordeColor:C.naranja})};

            // Diferencia Ofr - Req
            const difRow = totFRow + 1;
            _cel(wsF, XLSX.utils.encode_cell({r:difRow,c:0}), 'Diferencia (Ofrecidas − Requeridas)',
                 { fondo:C.azulClaro, negrita:true, color:C.azulTexto, alinH:'left', borde:'fino', bordeColor:C.grisMedio });
            wsF[XLSX.utils.encode_cell({r:difRow,c:4})] = {
                f:`E${totFEx}-D${totFEx}`, t:'n', v:0,
                s:_estilo({fondo:C.narClaro,negrita:true,color:C.naranja,alinH:'right',numFmt:'+#,##0;-#,##0;0',borde:'fino',bordeColor:C.grisMedio})
            };

            // Notas AC
            const notaAC = document.querySelector('.section-frigorias .notas-proyecto')?.value || '';
            if (notaAC) {
                const notaFRow = difRow + 2;
                _seccion(wsF, notaFRow, 4, '  NOTAS DE CLIMATIZACIÓN (AC)');
                _cel(wsF, XLSX.utils.encode_cell({r:notaFRow+1,c:0}), notaAC,
                     { fondo:C.blanco, alinH:'left', wrap:true, borde:'fino', bordeColor:C.grisMedio });
                wsF['!merges'].push({ s:{r:notaFRow+1,c:0}, e:{r:notaFRow+1,c:4} });
            }

            wsF['!ref']  = `A1:E${totFRow + 6}`;
            wsF['!cols'] = [{wch:26},{wch:11},{wch:15},{wch:18},{wch:18}];
            wsF['!rows'] = [{hpt:22},{hpt:16},{hpt:20}];
            XLSX.utils.book_append_sheet(wb, wsF, 'Frigorías AC');
        }

        // ── Descarga ──────────────────────────────────────────────────────────
        const partNombre = limpiar(document.getElementById('clienteNombre')?.value)      || 'Sin Nombre';
        const partPres   = limpiar(document.getElementById('clientePresupuesto')?.value) || '0000';
        const partFecha  = `${String(hoy.getDate()).padStart(2,'0')}-${String(hoy.getMonth()+1).padStart(2,'0')}-${hoy.getFullYear()}`;

        XLSX.writeFile(wb, `${partNombre} - Pres ${partPres} - ${partFecha}.xlsx`);
        mostrarToast('✅ Excel exportado correctamente');
    });
}

window.exportarExcel = exportarExcel;