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
        overlay.appendChild(box);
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

        function pintarPaso() {
            limpiarResaltado();
            const s = steps[paso];
            if (s.target) {
                const el = document.getElementById(s.target);
                if (el) {
                    el.classList.add('tour-highlight');
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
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
