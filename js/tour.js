/* ===== AloTour: motor de onboarding compartido (menucliente / formulario / mantencionretiro) ===== */
const AloTour = {
    WEBHOOK: 'https://n8n.alo-group.com/webhook/sap/markTourSeen',

    /**
     * storageKey: clave de sessionStorage que decide si se muestra ('false' = mostrar).
     * tipo: 'menu' | 'formulario' | 'mantencion' (columna que se marca en la hoja OTP).
     */
    run: function (steps, storageKey, tipo) {
        if (sessionStorage.getItem(storageKey) !== 'false') return;

        let paso = 0;
        const overlay = document.createElement('div');
        overlay.className = 'tour-overlay';
        const box = document.createElement('div');
        box.className = 'tour-box';
        const arrow = document.createElement('div');
        arrow.className = 'tour-arrow';
        arrow.style.display = 'none';
        overlay.appendChild(box);
        overlay.appendChild(arrow);
        document.body.appendChild(overlay);

        function limpiarResaltado() {
            document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
        }

        function cerrar() {
            limpiarResaltado();
            overlay.remove();
            sessionStorage.setItem(storageKey, 'true');
            AloTour.marcarVisto(tipo);
        }

        // Coloca el tooltip junto al elemento resaltado (abajo si hay espacio, si no arriba).
        // Sin target, lo centra en pantalla (pasos de bienvenida/cierre).
        function posicionar(targetEl) {
            const MARGEN = 16;
            if (!targetEl) {
                overlay.classList.add('tour-centered');
                box.style.position = '';
                box.style.left = '';
                box.style.top = '';
                arrow.style.display = 'none';
                return;
            }
            overlay.classList.remove('tour-centered');
            const rect = targetEl.getBoundingClientRect();
            const boxRect = box.getBoundingClientRect();
            const boxW = boxRect.width || 380;
            const boxH = boxRect.height || 160;

            let top = rect.bottom + MARGEN + 8;
            let arrowTop = rect.bottom + 2;
            let arrowRotate = 'rotate(45deg)'; // apunta hacia arriba, al elemento
            if (top + boxH > window.innerHeight - MARGEN) {
                top = rect.top - boxH - MARGEN - 8;
                arrowTop = rect.top - 10;
                arrowRotate = 'rotate(225deg)'; // apunta hacia abajo, al elemento
                if (top < MARGEN) top = MARGEN; // sin espacio arriba ni abajo: pegado arriba del viewport
            }

            let left = rect.left + rect.width / 2 - boxW / 2;
            if (left < MARGEN) left = MARGEN;
            if (left + boxW > window.innerWidth - MARGEN) left = window.innerWidth - boxW - MARGEN;

            box.style.position = 'fixed';
            box.style.top = top + 'px';
            box.style.left = left + 'px';

            let arrowLeft = rect.left + rect.width / 2 - 7;
            if (arrowLeft < MARGEN) arrowLeft = MARGEN;
            if (arrowLeft > window.innerWidth - MARGEN - 14) arrowLeft = window.innerWidth - MARGEN - 14;
            arrow.style.display = 'block';
            arrow.style.top = arrowTop + 'px';
            arrow.style.left = arrowLeft + 'px';
            arrow.style.transform = arrowRotate;
        }

        function pintarPaso() {
            limpiarResaltado();
            const s = steps[paso];
            box.innerHTML =
                '<div class="tour-dots">' + steps.map((_, i) => '<span class="' + (i === paso ? 'on' : '') + '"></span>').join('') + '</div>' +
                '<h3>' + s.title + '</h3>' +
                '<p>' + s.text + '</p>' +
                '<div class="tour-actions">' +
                    '<button type="button" class="tour-skip">Omitir</button>' +
                    '<button type="button" class="tour-next">' + s.button + '</button>' +
                '</div>';
            box.querySelector('.tour-skip').onclick = cerrar;
            box.querySelector('.tour-next').onclick = function () {
                paso++;
                if (paso >= steps.length) { cerrar(); return; }
                pintarPaso();
            };

            let targetEl = null;
            if (s.target) {
                targetEl = document.getElementById(s.target);
                if (targetEl) {
                    targetEl.classList.add('tour-highlight');
                    targetEl.scrollIntoView({ behavior: 'auto', block: 'center' });
                }
            }
            requestAnimationFrame(() => posicionar(targetEl));
        }

        pintarPaso();
    },

    marcarVisto: function (tipo) {
        let email = null;
        try { email = JSON.parse(sessionStorage.getItem('sapClientData') || '{}').Contactos?.Adquisiciones?.Email; }
        catch (e) {}
        if (!email) return;
        fetch(AloTour.WEBHOOK, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, tipo: tipo })
        }).catch(() => {});
    }
};
