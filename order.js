"use strict";
/** A single spot limit order. Base units are whole INJ, quote units are cents. */
var OrderDemo;
(function (OrderDemo) {
    OrderDemo.SIZE = 10, OrderDemo.LIMIT = 2480, OrderDemo.START = 50000;
    const first = { id: 'F-01', units: 4, price: 2465 };
    const second = { id: 'F-02', units: 3, price: 2472 };
    const third = { id: 'F-03', units: 3, price: 2478 };
    OrderDemo.sequence = [
        { time: '10:00:00', action: 'submit', fills: [], mark: 2484 },
        { time: '10:00:04', action: 'fill', fills: [first], mark: first.price },
        { time: '10:00:05', action: 'duplicate', fills: [first], mark: 2469 },
        { time: '10:00:12', action: 'reconnect', fills: [first, second], mark: second.price },
        { time: '10:00:16', action: 'fill', fills: [third], mark: third.price }
    ];
    function initial() {
        return { filled: 0, spent: 0, cancelled: false, ids: [] };
    }
    OrderDemo.initial = initial;
    function apply(s, e) {
        if (s.cancelled || s.filled === OrderDemo.SIZE)
            return s;
        if (e.action === 'cancel')
            return { ...s, cancelled: true };
        return e.fills.reduce((prev, item) => {
            if (prev.ids.includes(item.id))
                return prev;
            if (!item.id || !Number.isSafeInteger(item.units) || item.units <= 0 ||
                item.units > OrderDemo.SIZE - prev.filled || !Number.isSafeInteger(item.price) ||
                item.price <= 0 || item.price > OrderDemo.LIMIT)
                throw new RangeError('Bad fill');
            return { ...prev, filled: prev.filled + item.units,
                spent: prev.spent + item.units * item.price, ids: [...prev.ids, item.id] };
        }, s);
    }
    OrderDemo.apply = apply;
    function balance(s) {
        const reserved = s.cancelled ? 0 : (OrderDemo.SIZE - s.filled) * OrderDemo.LIMIT;
        return { reserved, free: OrderDemo.START - reserved - s.spent };
    }
    OrderDemo.balance = balance;
    function checkFill(filled, amount) {
        if (!Number.isSafeInteger(amount) || amount <= 0)
            return 'invalid';
        return amount > OrderDemo.SIZE - filled ? 'over' : 'ok';
    }
    OrderDemo.checkFill = checkFill;
    OrderDemo.history = [2408, 2417, 2414, 2421, 2420, 2403, 2408, 2406, 2413, 2417, 2421,
        2446, 2439, 2443, 2436, 2437, 2421, 2423, 2415, 2424, 2425, 2437, 2428, 2430, 2438, 2453,
        2450, 2456, 2448, 2454, 2450, 2467, 2472, 2467, 2470, 2461, 2457, 2466, 2450, 2446, 2453,
        2449, 2457, 2447, 2453, 2462, 2460, 2473, 2471, 2490, 2488, 2496, 2489, 2493, 2478, 2485];
    function chart(events) {
        const prices = [...OrderDemo.history, ...events.map(e => e.mark)];
        const step = 480 / (OrderDemo.history.length + OrderDemo.sequence.length - 1);
        const points = prices.map((p, i) => [Number((step * i).toFixed(2)), (2500 - p) * 1.12 + 9]);
        const [x, y] = points[points.length - 1];
        const d = 'M' + points.map(([x, y]) => x + ' ' + y.toFixed(2)).join(' L');
        return { d, x, y, area: d + ' L' + x + ' 135 L0 135 Z', price: prices[prices.length - 1] };
    }
    OrderDemo.chart = chart;
})(OrderDemo || (OrderDemo = {}));
