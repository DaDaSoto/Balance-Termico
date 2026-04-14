/**
 * frigorias.js
 * Módulo de cálculo de frigorías para Aire Acondicionado
 * Compatible con: Index.html (Radiadores) e Index2.html (Piso Radiante)
 * Balcarce Ingeniería Térmica - 2025
 */

(function () {
    'use strict';

    // ─── CSS ─────────────────────────────────────────────────────────────────

    const estilos = `
        .section-frigorias { margin-top: 40px; }
        .section-frigorias h2 {
            color: #152A87;
            font-size: 1.1rem;
            text-transform: uppercase;
            border-bottom: 4px solid #B44A32;
            padding-bottom: 8px;
            margin-bottom: 0;
        }
        .info-badge-frig {
            background: #e8f4fd;
            color: #0d4f8c;
            padding: 8px 12px;
            margin: 8px 0 10px 0;
            border-radius: 4px;
            font-size: 0.82rem;
            border-left: 4px solid #152A87;
        }
        #tablaFrigorias {
            width: 100%;
            border-collapse: collapse;
            margin-top: 4px;
        }
        #tablaFrigorias th {
            background: #152A87;
            color: white;
            padding: 9px 8px;
            font-size: 0.78rem;
            text-align: center;
            vertical-align: middle;
        }
        #tablaFrigorias td {
            border-bottom: 2px solid #B44A32;
            padding: 6px 8px;
            text-align: center;
            vertical-align: middle;
            font-size: 0.85rem;
        }
        #tablaFrigorias td.td-amb  { text-align: left; font-weight: bold; color: #152A87; }
        #tablaFrigorias td.td-calc { font-weight: bold; color: #155724; background: #d4edda; }
        #tablaFrigorias td.td-ofrecidas input {
            width: 90px; padding: 4px 6px;
            border: 1px solid #152A87; border-radius: 3px;
            text-align: center; font-size: 0.85rem;
        }
        #tablaFrigorias td.td-ofrecidas input.ok    { border-color: #28a745; background: #f0fff4; }
        #tablaFrigorias td.td-ofrecidas input.insuf { border-color: #dc3545; background: #fff5f5; }

        .slider-wrap { display: flex; align-items: center; gap: 6px; justify-content: center; }
        .slider-req {
            -webkit-appearance: none; appearance: none;
            width: 100px; height: 5px;
            background: #ccd6f6; border-radius: 3px;
            outline: none; cursor: pointer;
        }
        .slider-req::-webkit-slider-thumb {
            -webkit-appearance: none;
            width: 14px; height: 14px; border-radius: 50%;
            background: #B44A32; cursor: pointer;
        }
        .slider-req::-moz-range-thumb {
            width: 14px; height: 14px; border-radius: 50%;
            background: #B44A32; border: none; cursor: pointer;
        }
        .slider-val { min-width: 32px; font-weight: bold; color: #B44A32; font-size: 0.8rem; }

        /* Estilos para Notas y Resultados */
        .notas-frig-container {
            margin-top: 25px; 
            margin-bottom: 30px;
            border-top: 2px solid #eee;
            padding-top: 15px;
        }
        .notas-proyecto {
            width: 100%;
            min-height: 80px;
            border: 1px solid #d1d1d1;
            border-radius: 4px;
            background: white;
            padding: 12px;
            resize: none;
            overflow: hidden;
            box-sizing: border-box;
            font-size: 14px;
            line-height: 1.5;
            font-family: inherit;
        }

        .results-grid-frig {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 15px;
        }
        .card-frig {
            background: #152A87; color: white;
            padding: 14px; border-radius: 5px; text-align: center;
        }
        .card-frig h3   { font-size: 0.68rem; margin: 0; opacity: 0.85; }
        .card-frig p    { font-size: 1.3rem; font-weight: bold; margin: 5px 0; color: #f0a070; }
        .card-frig span { font-size: 0.7rem; opacity: 0.8; }

        @media print { 
            .section-frigorias .no-print { display: none !important; } 
            .notas-proyecto { border: none; padding: 0; background: transparent; }
        }
    `;

    const styleTag = document.createElement('style');
    styleTag.textContent = estilos;
    document.head.appendChild(styleTag);

    // ─── DETECTAR TABLA FUENTE ────────────────────────────────────────────────

    function obtenerAmbientesOriginales() {
        // Lógica para Radiadores (Index.html)
        const filasRad = document.querySelectorAll('#tablaAmbientes tbody tr');
        if (filasRad.length > 0) {
            return Array.from(filasRad).map(fila => ({
                nombre: fila.querySelector('td:nth-child(2) textarea')?.value.trim() ||
                        fila.querySelector('td:nth-child(2) input[type="text"]')?.value.trim() || 'Ambiente',
                sup:    parseFloat(fila.querySelector('.sup')?.value) || 0
            }));
        }

        // Lógica para Piso Radiante (Index2.html) - Adaptado a columna ID
        const filasPiso = document.querySelectorAll('#tablaPiso tbody tr');
        return Array.from(filasPiso).map(fila => {
            const celdaNombre = fila.querySelector('td:nth-child(2)');
            const nombre = celdaNombre?.querySelector('textarea')?.value.trim() || 
                           celdaNombre?.querySelector('input')?.value.trim() || 
                           'Ambiente';
            
            return {
                nombre: nombre,
                sup: parseFloat(fila.querySelector('.supT')?.value) || 0
            };
        });
    }

    // ─── CREAR SECCIÓN HTML ───────────────────────────────────────────────────

    function crearSeccionFrigorias() {
        const mainWrapper = document.querySelector('.main-wrapper');
        if (!mainWrapper) return;

        const seccion = document.createElement('section');
        seccion.className = 'section-frigorias';
        seccion.innerHTML = `
            <h2>❄️ Cálculo de Frigorías — Aire Acondicionado</h2>
            <p class="info-badge-frig">
                <strong>Ambiente</strong> y <strong>Superficie (m²)</strong> se sincronizan automáticamente
                desde la tabla de calefacción. Ajuste el requerimiento con el slider
                y complete las frigorías ofrecidas por equipo.
            </p>
            <table id="tablaFrigorias">
                <thead>
                    <tr>
                        <th>Ambiente</th>
                        <th>Superficie (m²)</th>
                        <th>Requerimiento (frig/m²)</th>
                        <th>Frig/h Calculadas</th>
                        <th>Frig/h Ofrecidas</th>
                        <th class="no-print"></th>
                    </tr>
                </thead>
                <tbody id="tbodyFrigorias"></tbody>
            </table>

            <div class="notas-frig-container">
                <label style="color: #152A87; font-weight: bold; display: block; margin-bottom: 8px; text-transform: uppercase; font-size: 0.85rem;">
                    📝 Notas de Climatización (AC):
                </label>
                <textarea class="notas-proyecto" 
                          placeholder="Escriba aquí observaciones técnicas sobre la instalación de AC..." 
                          oninput="this.style.height = ''; this.style.height = this.scrollHeight + 'px'"></textarea>
            </div>

            <div class="results-grid-frig">
                <div class="card-frig">
                    <h3>Total Frig/h Requeridas</h3><p id="frig-total-req">0</p><span>frig/h</span>
                </div>
                <div class="card-frig">
                    <h3>Total Frig/h Ofrecidas</h3><p id="frig-total-ofr">0</p><span>frig/h</span>
                </div>
                <div class="card-frig">
                    <h3>Diferencia (Ofr − Req)</h3><p id="frig-diferencia">0</p><span>frig/h</span>
                </div>
            </div>
        `;
        mainWrapper.appendChild(seccion);
    }

    // ─── SINCRONIZAR ─────────────────────────────────────────────────────────

    function sincronizarTablaFrigorias() {
        const tbody = document.getElementById('tbodyFrigorias');
        if (!tbody) return;

        const ambientes     = obtenerAmbientesOriginales();
        const filasActuales = tbody.querySelectorAll('tr');

        const estadoAnterior = {};
        filasActuales.forEach((fila, i) => {
            estadoAnterior[i] = {
                req:    parseFloat(fila.querySelector('.slider-req')?.value) || 150,
                oferta: fila.querySelector('.input-ofrecida')?.value          || ''
            };
        });

        tbody.innerHTML = '';

        ambientes.forEach((amb, idx) => {
            const prev = estadoAnterior[idx] || { req: 150, oferta: '' };
            const fila = document.createElement('tr');
            fila.dataset.idx = idx;
            fila.innerHTML = `
                <td class="td-amb">${escHtml(amb.nombre)}</td>
                <td class="td-sup">${amb.sup.toFixed(2)}</td>
                <td>
                    <div class="slider-wrap">
                        <input type="range" class="slider-req"
                               min="150" max="200" step="5" value="${prev.req}"
                               oninput="window._frigoriasActualizar()">
                        <span class="slider-val">${prev.req}</span>
                    </div>
                </td>
                <td class="td-calc res-frig-calc">0</td>
                <td class="td-ofrecidas">
                    <input type="number" class="input-ofrecida"
                           placeholder="0" value="${escHtml(prev.oferta)}"
                           oninput="window._frigoriasActualizar()">
                </td>
                <td class="no-print td-del">
                    <button class="btn-del" onclick="window._frigoriasEliminar(this)"
                            title="Eliminar ambiente AC">🗑️</button>
                </td>
            `;
            tbody.appendChild(fila);
        });

        actualizarCalculosFrigorias();
    }

    // ─── ELIMINAR FILA AC ─────────────────────────────────────────────────────

    window._frigoriasEliminar = function (btn) {
        const tbody = document.getElementById('tbodyFrigorias');
        if (!tbody || tbody.rows.length <= 1) return;
        btn.closest('tr').remove();
        actualizarCalculosFrigorias();
    };

    // ─── CALCULAR ─────────────────────────────────────────────────────────────

    function actualizarCalculosFrigorias() {
        const tbody = document.getElementById('tbodyFrigorias');
        if (!tbody) return;

        let totalReq = 0, totalOfr = 0;

        tbody.querySelectorAll('tr').forEach(fila => {
            const tdSup     = fila.querySelector('.td-sup');
            const slider    = fila.querySelector('.slider-req');
            const sliderVal = fila.querySelector('.slider-val');
            const tdCalc    = fila.querySelector('.res-frig-calc');
            const inputOfr  = fila.querySelector('.input-ofrecida');

            const sup      = parseFloat(tdSup?.textContent) || 0;
            const req      = parseFloat(slider?.value)      || 150;
            const ofrecida = parseFloat(inputOfr?.value)    || 0;

            if (sliderVal) sliderVal.textContent = req;

            const calculada = Math.round(sup * req);
            if (tdCalc) tdCalc.textContent = calculada.toLocaleString('es-AR');

            if (inputOfr) {
                inputOfr.classList.remove('ok', 'insuf');
                if (ofrecida > 0) inputOfr.classList.add(ofrecida >= calculada ? 'ok' : 'insuf');
            }

            totalReq += calculada;
            totalOfr += ofrecida;
        });

        document.getElementById('frig-total-req').textContent = totalReq.toLocaleString('es-AR');
        document.getElementById('frig-total-ofr').textContent = totalOfr.toLocaleString('es-AR');

        const dif   = totalOfr - totalReq;
        const difEl = document.getElementById('frig-diferencia');
        if (difEl) {
            difEl.textContent = (dif >= 0 ? '+' : '') + dif.toLocaleString('es-AR');
            difEl.style.color = dif >= 0 ? '#90ee90' : '#ff9090';
        }
    }

    // ─── HELPER ──────────────────────────────────────────────────────────────

    function escHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // ─── OBSERVAR TABLA FUENTE ────────────────────────────────────────────────

    function observarTablaOriginal() {
        const tbody = document.querySelector('#tablaAmbientes tbody') ||
                      document.querySelector('#tablaPiso tbody');
        if (!tbody) return;

        new MutationObserver(() => sincronizarTablaFrigorias())
            .observe(tbody, { childList: true });

        tbody.addEventListener('input', function (e) {
            const t = e.target;
            // Escuchar cambios en superficies y nombres (input o textarea)
            if (t.classList.contains('sup')  || t.classList.contains('supT') ||
                t.tagName === 'TEXTAREA' ||
                (t.type === 'text' && !t.classList.contains('indiv-kcal') && !t.classList.contains('indiv-max'))) {
                sincronizarTablaFrigorias();
            }
        });
    }

    // ─── GLOBALES ─────────────────────────────────────────────────────────────

    window._frigoriasActualizar      = actualizarCalculosFrigorias;
    window.sincronizarTablaFrigorias = sincronizarTablaFrigorias;

    // ─── INIT ─────────────────────────────────────────────────────────────────

    function init() {
        crearSeccionFrigorias();
        sincronizarTablaFrigorias();
        observarTablaOriginal();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();