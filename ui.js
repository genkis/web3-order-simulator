"use strict";
(() => {
    const host = document.getElementById('order-demo');
    if (!host || typeof Vue === 'undefined')
        return;
    const { h, ref, createApp, onBeforeUnmount } = Vue;
    const { SIZE, LIMIT, sequence, initial, apply, chart, balance, checkFill } = OrderDemo;
    const pl = document.documentElement.lang === 'pl';
    const t = (en, pol) => pl ? pol : en;
    const fmt = (cents) => (cents / 100).toFixed(2).replace('.', pl ? ',' : '.');
    const fig = (s) => h('span', {}, s);
    const icon = (path) => h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'icon' }, [h('path', { d: path })]);
    const label = (title, value) => h('div', {}, [fig(title), h('strong', {}, value)]);
    const tabs = [t('Order', 'Zlecenie'), t('Events', 'Zdarzenia'), t('Contract', 'Kontrakt')];
    const actions = (event) => {
        switch (event.action) {
            case 'submit': return t('Order placed', 'Złożenie zlecenia');
            case 'duplicate': return t('Duplicate ignored', 'Pominięty duplikat');
            case 'cancel': return t('Remainder cancelled', 'Anulowanie reszty');
            case 'reconnect': return t('Reconnected', 'Ponowne połączenie');
            case 'fill': return t('Trade', 'Transakcja') + ' ' + event.fills[0].id;
        }
    };
    const explain = (event) => {
        switch (event.action) {
            case 'submit': return t('Reserved 248 USDT to buy 10 INJ at up to 24.80 each.', 'Blokada 248 USDT na zakup 10 INJ po maks. 24,80.');
            case 'duplicate': return t('F-01 arrived twice. Your balance stays the same.', 'F-01 dotarła drugi raz. Saldo bez zmian.');
            case 'cancel': return t('Unused funds released. Completed trades are kept.', 'Blokada zdjęta. Wykonane transakcje pozostają w mocy.');
            case 'reconnect': return t('Synced F-01 and F-02. Only F-02 added 3 INJ.', 'Synchronizacja F-01 i F-02. Tylko F-02 dodaje 3 INJ.');
            case 'fill': {
                const f = event.fills[0];
                return f.id + ' · ' + f.units + ' INJ × ' + fmt(f.price) + ' = ' + fmt(f.units * f.price) + ' USDT';
            }
        }
    };
    function plot(data) {
        const { x, y, d, area } = chart(data);
        return h('svg', { class: 'spark', viewBox: '-7 0 494 142', role: 'img', 'aria-label': t('Simulated INJ price history in USDT', 'Symulowana historia ceny INJ w USDT') }, [
            h('defs', {}, [h('linearGradient', { id: 'curveFill', x1: '0', x2: '0', y1: '0', y2: '1' }, [
                    h('stop', { offset: '0%', 'stop-color': '#31e3d1', 'stop-opacity': '.38' }),
                    h('stop', { offset: '100%', 'stop-color': '#31e3d1', 'stop-opacity': '0' })
                ])]),
            ...[11, 51, 91, 131].map(n => h('path', { d: 'M0 ' + n + 'h480', stroke: '#294761', 'stroke-dasharray': '4 5' })),
            ...[0, 80, 160, 240, 320, 400, 480].map(n => h('path', { d: 'M' + n + ' 10v121', stroke: '#203d55' })),
            h('path', { d: area, fill: 'url(#curveFill)' }),
            h('path', { d, fill: 'none', stroke: '#4eead3', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
            h('circle', { cx: x, cy: y, r: 9, fill: '#4eead3', opacity: '.22' }),
            h('circle', { cx: x, cy: y, r: 4.5, fill: '#71fff0' })
        ]);
    }
    createApp({ setup() {
            const view = ref(0), entries = ref(sequence.slice(0, 2)), playing = ref(false), filter = ref('');
            const count = ref(4), amount = ref('3'), result = ref('');
            const done = () => entries.value.length >= sequence.length || entries.value.some(e => e.action === 'cancel');
            let timer;
            function stop() { window.clearInterval(timer); playing.value = false; }
            function reset() { stop(); entries.value = sequence.slice(0, 1); filter.value = ''; }
            function advance() {
                if (!done())
                    entries.value.push(sequence[entries.value.length]);
                if (done())
                    stop();
            }
            function play() {
                if (playing.value) {
                    stop();
                    return;
                }
                if (done())
                    reset();
                playing.value = true;
                timer = window.setInterval(advance, 2500);
            }
            function cancel() {
                if (done())
                    return;
                stop();
                const last = entries.value[entries.value.length - 1];
                entries.value.push({ time: last.time.slice(0, -2) + String(Number(last.time.slice(-2)) + 1).padStart(2, '0'), action: 'cancel', fills: [], mark: last.mark });
            }
            function pauseIfHidden() { if (document.hidden)
                stop(); }
            document.addEventListener('visibilitychange', pauseIfHidden);
            onBeforeUnmount(() => { stop(); document.removeEventListener('visibilitychange', pauseIfHidden); });
            function btn(key, caption, fn, path, disabled = false) {
                return h('button', { class: 'demo-btn ' + key, type: 'button', onClick: fn, disabled }, path ? [icon(path), caption] : caption);
            }
            function order() {
                const events = entries.value, last = events[events.length - 1];
                const s = events.reduce(apply, initial()), { reserved, free } = balance(s);
                const status = s.cancelled ? t('Cancelled', 'Anulowane') : s.filled === SIZE ? t('Filled', 'Zrealizowane') :
                    s.filled ? t('Partially filled', 'Częściowo zrealizowane') : t('Open', 'Otwarte');
                return h('div', { class: 'trade' }, [
                    h('div', { class: 'trade-price' }, [
                        h('div', {}, [h('strong', {}, fmt(last.mark)), fig(' USDT')]),
                        h('span', { class: 'clock' }, last.time + ' UTC')
                    ]),
                    plot(events),
                    h('div', { class: 'trade-info', 'aria-live': 'polite', 'aria-atomic': 'true' }, [
                        h('div', { class: 'trade-line' }, [h('b', {}, status), fig(s.filled + ' / ' + SIZE + ' INJ')]),
                        h('div', { class: 'trade-track' }, [h('div', { style: { width: (100 * s.filled / SIZE) + '%' } })]),
                        h('div', { class: 'trade-money' }, [
                            label(t('Spent', 'Wydano'), fmt(s.spent)), label(t('Reserved', 'Blokada'), fmt(reserved)), label(t('Available', 'Dostępne'), fmt(free))
                        ]),
                        h('div', { class: 'trade-msg' }, explain(last))
                    ]),
                    h('div', { class: 'trade-controls' }, [
                        btn('play', playing.value ? t('Pause', 'Pauza') : done() ? t('Replay', 'Powtórz') : t('Play', 'Odtwórz'), play, playing.value ? 'M8 5v14M16 5v14' : 'M6 4v16l13-8Z'),
                        btn('next', t('Next', 'Dalej'), () => { stop(); advance(); }, 'M5 5v14l10-7ZM19 5v14', done()),
                        btn('stop', done() ? t('Reset', 'Od nowa') : t('Cancel order', 'Anuluj'), done() ? reset : cancel)
                    ])
                ]);
            }
            function explorer() {
                const records = entries.value.map((e, i) => {
                    const ids = e.fills.map(f => f.id).join(' · ');
                    const text = actions(e) + ' ' + explain(e) + ' ' + ids + ' ' + e.time;
                    const s = entries.value.slice(0, i + 1).reduce(apply, initial());
                    return { text: text.toLowerCase(), e, ids, filled: s.filled, spent: s.spent };
                }).reverse().filter(row => row.text.includes(filter.value.trim().toLowerCase()));
                return h('div', { class: 'journal' }, [
                    h('h3', {}, t('Order events', 'Historia zlecenia')),
                    h('div', { class: 'hint' }, t('Select an event to inspect the balance after it arrived.', 'Wybierz zdarzenie, by sprawdzić, jak zmieniło się saldo.')),
                    h('input', { type: 'search', value: filter.value, placeholder: t('Search by ID or time', 'Szukaj po ID lub godzinie'), 'aria-label': t('Search events', 'Szukaj zdarzeń'), onInput: (e) => filter.value = e.target.value }),
                    h('div', { class: 'events' }, records.length ? records.map(row => h('details', { key: row.e.time + row.e.action }, [
                        h('summary', {}, [h('time', {}, row.e.time), fig(actions(row.e))]),
                        h('div', {}, [fig(explain(row.e)), h('br'), fig(row.filled + ' INJ · ' + fmt(row.spent) + ' USDT')])
                    ])) : [fig(t('No matching events.', 'Brak pasujących zdarzeń.'))]),
                    btn('next', t('Back to order', 'Wróć do zlecenia'), () => view.value = 0)
                ]);
            }
            function playground() {
                return h('div', { class: 'lab' }, [
                    h('h3', {}, t('Solidity playground', 'Przykład w Solidity')),
                    h('div', { class: 'hint' }, t('Try the fill limit in a separate local model of FillCounter.sol. No blockchain calls.', 'Sprawdź limit w osobnym modelu kontraktu FillCounter.sol. Symulacja działa lokalnie.')),
                    h('pre', {}, [h('code', {}, 'require(amount > 0);\nrequire(amount <= SIZE - filled);\nfilled += amount;')]),
                    h('div', { class: 'trade-line' }, [fig(t('Filled', 'Zrealizowano')), h('b', {}, count.value + ' / 10 INJ')]),
                    h('form', { noValidate: true, onSubmit: (e) => {
                            e.preventDefault();
                            const n = Number(amount.value);
                            const outcome = checkFill(count.value, n);
                            if (outcome === 'ok') {
                                count.value += n;
                                result.value = t('Accepted. New total', 'Przyjęto. Nowa suma') + ' ' + count.value + ' INJ.';
                            }
                            else
                                result.value = outcome === 'invalid' ? t('Enter a positive whole number.', 'Wpisz dodatnią liczbę całkowitą.') : t('Rejected. The total would exceed 10 INJ.', 'Odrzucono. Suma przekroczyłaby 10 INJ.');
                        } }, [
                        h('input', { type: 'number', step: 1, min: 1, inputmode: 'numeric', value: amount.value, 'aria-label': t('INJ to add', 'Liczba INJ'), onInput: (e) => amount.value = e.target.value }),
                        h('button', { class: 'demo-btn play', type: 'submit' }, 'fill()'),
                        btn('next', t('Reset', 'Od nowa'), () => { count.value = 0; amount.value = '3'; result.value = t('Reset to 0 INJ.', 'Wyzerowano licznik.'); })
                    ]),
                    h('div', { role: 'status', class: 'trade-msg' }, result.value || t('Try 3 INJ, then 5 INJ.', 'Spróbuj dodać 3 INJ, a potem 5 INJ.'))
                ]);
            }
            return () => h('div', { class: 'market' }, [
                h('div', { class: 'trade-head' }, [
                    h('div', { class: 'pair' }, [h('svg', { class: 'pair-mark', viewBox: '0 0 32 32', 'aria-hidden': true }, [
                            h('circle', { cx: 16, cy: 16, r: 16, fill: '#154f72' }), h('path', { d: 'M7 17l6-6 5 5 6-6M8 23l5-5 5 5 7-7', stroke: '#54ebd6', 'stroke-width': 2.2, fill: 'none', 'stroke-linejoin': 'round' })
                        ]), 'INJ / USDT']),
                    h('span', { class: 'sim' }, t('Simulation', 'Symulacja'))
                ]),
                h('div', { class: 'trade-tabs', role: 'group', 'aria-label': t('Demo view', 'Widok demonstracji') }, tabs.map((name, i) => h('button', { type: 'button', 'aria-pressed': i === view.value, onClick: () => { stop(); view.value = i; } }, name))),
                view.value === 0 ? order() : view.value === 1 ? explorer() : playground()
            ]);
        } }).mount(host);
})();
