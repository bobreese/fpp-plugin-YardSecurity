/* Yard Security plugin page. Loaded by status.php with a version in the URL. */
(function () {
    'use strict';

    var API = 'api/plugin/fpp-plugin-YardSecurity/';
    var FAN_DEG = 60;      // LD2450 sees about +/-60 degrees
    var VIEW_FT = 22;      // how far the drawing goes (at least; further when an area reaches past it)
    var MAX_VIEW_FT = 32;  // never further than this

    var DEFAULTS = {
        enabled: false,
        logLevel: 'info',
        trialUntil: 0,
        show: { host: '', username: 'admin' },
        arming: { mode: 'afterShow', graceMinutes: 2, startTime: '', endTime: '' },
        mqtt: { mode: 'builtin', host: '127.0.0.1', port: 1883, username: 'yardsecurity', topicPrefix: 'yardsecurity' },
        areas: [],
        sensors: {}
    };
    var AREA_DEFAULTS = {
        id: '', name: '', enabled: true, sensor: '', minFt: 0, maxFt: 15, leftFt: 0, rightFt: 0,
        enterMs: 300, holdSec: 5, cooldownSec: 30, onEnter: { type: 'none' }, onExit: { type: 'none' }
    };

    var cfg = null;
    var presetInfo = { loaded: false, ok: false, count: 0, error: '' };
    var brokerInfo = { loaded: false, configured: false, active: false, wanted: false };
    var configInfo = { hasMqttPassword: false, hasShowPassword: false, walkthroughDone: true };
    var lastStatus = null;
    var dirty = false;
    var revealedMqttPassword = null;  // the saved password, while Show displays it

    // Sensors (live) size switch: Bootstrap columns per size. Remembered per
    // browser; the page works the same if the browser will not store it.
    var SENSOR_SIZES = {
        small: 'col-6 col-md-4 col-lg-3 col-xxl-2',  // 2 on a phone, up to 6 per row
        medium: 'col-12 col-md-6 col-xl-4',          // 1, 2 or 3 per row
        large: 'col-12'                              // one big view per row
    };
    var sensorSize = 'medium';
    try {
        var savedSize = window.localStorage.getItem('yardsecurity.sensorSize');
        if (SENSOR_SIZES[savedSize]) { sensorSize = savedSize; }
    } catch (e) { /* storage blocked: keep the default */ }

    function $(id) { return document.getElementById(id); }

    function esc(s) {
        return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function merge(def, val) {
        var out = {};
        Object.keys(def).forEach(function (k) {
            var d = def[k];
            var v = val && Object.prototype.hasOwnProperty.call(val, k) ? val[k] : undefined;
            if (d && typeof d === 'object' && !Array.isArray(d)) {
                out[k] = merge(d, v && typeof v === 'object' ? v : {});
            } else {
                out[k] = v === undefined ? JSON.parse(JSON.stringify(d)) : v;
            }
        });
        return out;
    }

    function toast(msg, ok) {
        if (window.jQuery && jQuery.jGrowl) {
            jQuery.jGrowl(msg, { themeState: ok === false ? 'danger' : 'success' });
        } else {
            window.alert(msg);
        }
    }

    function api(path, method, body) {
        var opts = { method: method || 'GET', headers: {} };
        if (body !== undefined) {
            opts.headers['Content-Type'] = 'application/json';
            opts.body = JSON.stringify(body);
        }
        return fetch(API + path, opts).then(function (r) { return r.json(); });
    }

    function setDirty(v) {
        dirty = v;
        $('ys-dirty').classList.toggle('d-none', !v);
    }

    // ------------------------------------------------------------------ areas

    function newId() {
        var used = {};
        cfg.areas.forEach(function (a) { used[a.id] = true; });
        for (var i = 1; ; i++) {
            if (!used['area' + i]) { return 'area' + i; }
        }
    }

    function actionHtml(prefix, a) {
        a = a || { type: 'none' };
        var args = (a.args || []).join('\n');
        return '' +
            '<div class="row g-2 align-items-start">' +
            '  <div class="col-12 col-sm-4">' +
            '    <select class="form-select" data-f="' + prefix + 'Type">' +
            '      <option value="none"' + (a.type === 'none' ? ' selected' : '') + '>Do nothing</option>' +
            '      <option value="preset"' + (a.type === 'preset' ? ' selected' : '') + '>Command Preset</option>' +
            '      <option value="command"' + (a.type === 'command' ? ' selected' : '') + '>FPP command</option>' +
            '    </select>' +
            '  </div>' +
            '  <div class="col-12 col-sm-8 ys-act-preset' + (a.type === 'preset' ? '' : ' d-none') + '">' +
            '    <input class="form-control" list="ys-preset-list" data-f="' + prefix + 'Preset" placeholder="Preset name on the show player" value="' + esc(a.preset || '') + '">' +
            '  </div>' +
            '  <div class="col-12 col-sm-8 ys-act-command' + (a.type === 'command' ? '' : ' d-none') + '">' +
            '    <input class="form-control mb-1" data-f="' + prefix + 'Command" placeholder="Command, e.g. Overlay Model Fill" value="' + esc(a.command || '') + '">' +
            '    <textarea class="form-control" rows="3" data-f="' + prefix + 'Args" placeholder="One argument per line, e.g.&#10;Arch&#10;Enabled&#10;#FF0000">' + esc(args) + '</textarea>' +
            '  </div>' +
            '</div>';
    }

    function num(label, f, val, step, unit, help) {
        return '<div class="col-6 col-md-3">' +
            '<label class="form-label small mb-0">' + label + '</label>' +
            '<div class="input-group input-group-sm"><input class="form-control" type="number" min="0" step="' + step + '" data-f="' + f + '" value="' + esc(val) + '">' +
            '<span class="input-group-text">' + unit + '</span></div>' +
            (help ? '<div class="form-text">' + help + '</div>' : '') + '</div>';
    }

    function areaHtml(a) {
        return '' +
            '<div class="border rounded p-2 mb-3 ys-area" data-id="' + esc(a.id) + '">' +
            '  <div class="d-flex flex-wrap align-items-center gap-2 mb-2">' +
            '    <input class="form-control fw-bold ys-name" data-f="name" value="' + esc(a.name) + '" placeholder="Area name" maxlength="40">' +
            '    <span class="badge text-bg-secondary ys-area-state">...</span>' +
            '    <div class="form-check form-switch mb-0">' +
            '      <input class="form-check-input" type="checkbox" role="switch" data-f="enabled"' + (a.enabled ? ' checked' : '') + '>' +
            '      <label class="form-check-label small">On</label>' +
            '    </div>' +
            '  </div>' +
            '  <div class="row g-2 mb-2">' +
            '    <div class="col-12 col-md-3">' +
            '      <label class="form-label small mb-0">Sensor</label>' +
            '      <input class="form-control form-control-sm" list="ys-sensor-list" data-f="sensor" value="' + esc(a.sensor) + '" placeholder="e.g. yard-sensor-1">' +
            '    </div>' +
            num('Trigger distance', 'maxFt', a.maxFt, '0.5', 'ft', 'Lights when someone is this close') +
            num('Ignore closer than', 'minFt', a.minFt, '0.5', 'ft', '0 = no limit') +
            '    <div class="col-12 col-md-3">' +
            '      <label class="form-label small mb-0">Side limits, ft (0 = full width)</label>' +
            '      <div class="input-group input-group-sm">' +
            '        <span class="input-group-text">L</span><input class="form-control" type="number" min="0" step="0.5" data-f="leftFt" value="' + esc(a.leftFt) + '">' +
            '        <span class="input-group-text">R</span><input class="form-control" type="number" min="0" step="0.5" data-f="rightFt" value="' + esc(a.rightFt) + '">' +
            '        <span class="input-group-text">ft</span>' +
            '      </div>' +
            '    </div>' +
            num('Must be there for', 'enterMs', a.enterMs, '100', 'ms', 'Ignores quick blips') +
            num('Stay lit after they leave', 'holdSec', a.holdSec, '1', 's', '') +
            num('Then wait before relighting', 'cooldownSec', a.cooldownSec, '1', 's', '') +
            '  </div>' +
            '  <div class="mb-2"><div class="small fw-bold">When someone enters</div>' + actionHtml('enter', a.onEnter) + '</div>' +
            '  <div class="mb-2"><div class="small fw-bold">When the area is clear again</div>' + actionHtml('exit', a.onExit) + '</div>' +
            '  <div class="d-flex flex-wrap gap-2">' +
            '    <button type="button" class="btn btn-sm btn-outline-success" data-test="enter" title="Run this area&#39;s On action now, without anyone in the area">Test enter</button>' +
            '    <button type="button" class="btn btn-sm btn-outline-secondary" data-test="exit" title="Run this area&#39;s Off action now">Test exit</button>' +
            '    <button type="button" class="btn btn-sm btn-outline-danger ms-auto" data-del="1" title="Delete this area (asks first)">Remove area</button>' +
            '  </div>' +
            '</div>';
    }

    function renderAreas() {
        var box = $('ys-areas');
        if (!cfg.areas.length) {
            box.innerHTML = '<p class="text-body-secondary">No areas yet. Press <b>Add area</b>.</p>';
            return;
        }
        box.innerHTML = cfg.areas.map(areaHtml).join('');
        updateAreaBadges();
        // FPP turns [title] into its own tooltips; run it again for the new buttons.
        if (typeof SetupToolTips === 'function') { SetupToolTips(); }
    }

    function readAction(el, prefix) {
        var t = el.querySelector('[data-f="' + prefix + 'Type"]').value;
        if (t === 'preset') {
            return { type: 'preset', preset: el.querySelector('[data-f="' + prefix + 'Preset"]').value.trim() };
        }
        if (t === 'command') {
            var args = el.querySelector('[data-f="' + prefix + 'Args"]').value.split('\n')
                .map(function (s) { return s.replace(/\r$/, ''); });
            while (args.length && args[args.length - 1] === '') { args.pop(); }
            return { type: 'command', command: el.querySelector('[data-f="' + prefix + 'Command"]').value.trim(), args: args };
        }
        return { type: 'none' };
    }

    function readAreas() {
        var out = [];
        document.querySelectorAll('#ys-areas .ys-area').forEach(function (el) {
            function v(f) { return el.querySelector('[data-f="' + f + '"]'); }
            function n(f, d) { var x = parseFloat(v(f).value); return isNaN(x) ? d : x; }
            out.push({
                id: el.getAttribute('data-id'),
                name: v('name').value.trim(),
                enabled: v('enabled').checked,
                sensor: v('sensor').value.trim(),
                maxFt: n('maxFt', 15), minFt: n('minFt', 0),
                leftFt: n('leftFt', 0), rightFt: n('rightFt', 0),
                enterMs: n('enterMs', 300), holdSec: n('holdSec', 5), cooldownSec: n('cooldownSec', 30),
                onEnter: readAction(el, 'enter'), onExit: readAction(el, 'exit')
            });
        });
        return out;
    }

    function updateAreaBadges() {
        if (!lastStatus || !lastStatus.areas) { return; }
        var byId = {};
        lastStatus.areas.forEach(function (a) { byId[a.id] = a; });
        document.querySelectorAll('#ys-areas .ys-area').forEach(function (el) {
            var st = byId[el.getAttribute('data-id')];
            var b = el.querySelector('.ys-area-state');
            if (!st) { b.className = 'badge text-bg-secondary ys-area-state'; b.textContent = 'not saved'; return; }
            if (st.lit) { b.className = 'badge text-bg-warning ys-area-state'; b.textContent = 'LIT'; }
            else if (st.occupied) { b.className = 'badge text-bg-info ys-area-state'; b.textContent = st.cooldownLeft > 0 ? 'someone there (cooldown ' + Math.ceil(st.cooldownLeft) + ' s)' : 'someone there'; }
            else { b.className = 'badge text-bg-secondary ys-area-state'; b.textContent = 'clear'; }
        });
    }

    // ---------------------------------------------------------------- settings

    function fillSettings() {
        $('ys-enabled').checked = !!cfg.enabled;
        $('ys-show-host').value = cfg.show.host;
        $('ys-show-user').value = cfg.show.username;
        $('ys-arm-mode').value = cfg.arming.mode;
        $('ys-grace').value = cfg.arming.graceMinutes;
        $('ys-start').value = cfg.arming.startTime;
        $('ys-end').value = cfg.arming.endTime;
        $('ys-mqtt-mode').value = cfg.mqtt.mode;
        $('ys-mqtt-host').value = cfg.mqtt.host;
        $('ys-mqtt-port').value = cfg.mqtt.port;
        $('ys-mqtt-user').value = cfg.mqtt.username;
        $('ys-mqtt-prefix').value = cfg.mqtt.topicPrefix;
        $('ys-debug').checked = cfg.logLevel === 'debug';
        showTrialState();
        modeVisibility();
    }

    function showTrialState() {
        var trialOn = cfg.trialUntil * 1000 > Date.now();
        $('ys-trial').checked = trialOn;
        $('ys-trial-state').textContent = trialOn ?
            'On until ' + new Date(cfg.trialUntil * 1000).toLocaleString() + '. It records where people walked; it turns itself off then. Lines are in the plugin log (Help -> Logs).' :
            (cfg.trialUntil ? 'Off (the last trial ended ' + new Date(cfg.trialUntil * 1000).toLocaleString() + ').' :
                'Off. It records where people walked, so it turns itself off after 7 days.');
    }

    function readSettings() {
        cfg.enabled = $('ys-enabled').checked;
        cfg.show.host = $('ys-show-host').value.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
        cfg.show.username = $('ys-show-user').value.trim() || 'admin';
        cfg.arming.mode = $('ys-arm-mode').value;
        cfg.arming.graceMinutes = parseFloat($('ys-grace').value) || 0;
        cfg.arming.startTime = $('ys-start').value;
        cfg.arming.endTime = $('ys-end').value;
        cfg.mqtt.mode = $('ys-mqtt-mode').value;
        cfg.mqtt.host = $('ys-mqtt-host').value.trim();
        cfg.mqtt.port = parseInt($('ys-mqtt-port').value, 10) || 1883;
        cfg.mqtt.username = $('ys-mqtt-user').value.trim();
        cfg.mqtt.topicPrefix = $('ys-mqtt-prefix').value.trim() || 'yardsecurity';
        cfg.logLevel = $('ys-debug').checked ? 'debug' : 'info';
        if ($('ys-trial').checked) {
            // Keep a trial that is still running; otherwise start 7 days from now.
            if (!(cfg.trialUntil * 1000 > Date.now())) { cfg.trialUntil = Math.floor(Date.now() / 1000) + 7 * 24 * 3600; }
        } else {
            cfg.trialUntil = cfg.trialUntil * 1000 > Date.now() ? Math.floor(Date.now() / 1000) : cfg.trialUntil;
        }
        cfg.areas = readAreas();
    }

    var MODE_HELP = {
        afterShow: 'Arms when the show player stops playing (or is switched off) and disarms when a show starts.',
        schedule: 'Add "Yard Security - Arm" and "Yard Security - Disarm" commands to the FPP Scheduler on this device (Content Setup -> Scheduler).',
        always: 'Armed all the time, except while disarmed by the button or a command.'
    };

    function modeVisibility() {
        var mode = $('ys-arm-mode').value;
        document.querySelectorAll('.ys-aftershow').forEach(function (e) { e.classList.toggle('d-none', mode !== 'afterShow'); });
        document.querySelectorAll('.ys-window').forEach(function (e) { e.classList.toggle('d-none', mode === 'schedule'); });
        $('ys-mode-help').textContent = MODE_HELP[mode] || '';
        var builtin = $('ys-mqtt-mode').value === 'builtin';
        document.querySelectorAll('.ys-external').forEach(function (e) { e.classList.toggle('d-none', builtin); });
        document.querySelectorAll('.ys-builtin').forEach(function (e) { e.classList.toggle('d-none', !builtin); });
    }

    function save() {
        readSettings();
        var names = {};
        for (var i = 0; i < cfg.areas.length; i++) {
            var a = cfg.areas[i];
            if (!a.name) { toast('Every area needs a name', false); return; }
            if (names[a.name.toLowerCase()]) { toast('Two areas are called "' + a.name + '"', false); return; }
            names[a.name.toLowerCase()] = true;
        }
        var body = { config: cfg };
        var sp = $('ys-show-password').value;
        var mp = $('ys-mqtt-password').value;
        if (sp) { body.showPassword = sp; }
        // The saved password shown by Show is not a change: sending it again would
        // rewrite the broker's password file and restart the broker for nothing.
        if (mp && mp !== revealedMqttPassword) { body.mqttPassword = mp; }
        api('config', 'POST', body).then(function (r) {
            if (!r.ok) { toast(r.error || 'Could not save', false); return; }
            $('ys-show-password').value = '';
            $('ys-mqtt-password').value = '';
            $('ys-mqtt-password').type = 'password';
            $('ys-show-mqtt-password').textContent = 'Show';
            revealedMqttPassword = null;
            setDirty(false);
            toast('Saved');
            if (r.broker) { toast(r.broker.message, r.broker.ok); refreshBroker(); }
            loadConfig(false).then(showTrialState);
        }).catch(function () { toast('Could not save', false); });
    }

    function loadConfig(render) {
        return api('config').then(function (r) {
            cfg = merge(DEFAULTS, r.config || {});
            cfg.areas = (Array.isArray(r.config && r.config.areas) ? r.config.areas : []).map(function (a) {
                var m = merge(AREA_DEFAULTS, a);
                // Actions keep all their fields (preset, command, args), not just the defaults' keys.
                m.onEnter = a && a.onEnter && typeof a.onEnter === 'object' ? a.onEnter : { type: 'none' };
                m.onExit = a && a.onExit && typeof a.onExit === 'object' ? a.onExit : { type: 'none' };
                return m;
            });
            // Per-sensor options keep every sensor name, not just the defaults' keys.
            cfg.sensors = (r.config && r.config.sensors && typeof r.config.sensors === 'object' && !Array.isArray(r.config.sensors)) ?
                r.config.sensors : {};
            configInfo.hasMqttPassword = !!r.hasMqttPassword;
            configInfo.hasShowPassword = !!r.hasShowPassword;
            configInfo.walkthroughDone = !!r.walkthroughDone;
            $('ys-show-password').placeholder = r.hasShowPassword ? '(saved)' : '';
            $('ys-mqtt-password').placeholder = r.hasMqttPassword ? '(saved)' : 'not set';
            if (render !== false) {
                fillSettings();
                renderAreas();
            }
        });
    }

    function loadPresets() {
        var host = $('ys-show-host').value.trim();
        var q = host ? '?host=' + encodeURIComponent(host.replace(/^https?:\/\//, '').replace(/\/+$/, '')) : '';
        $('ys-presets-note').textContent = 'Loading presets from the show player...';
        api('presets' + q).then(function (r) {
            var list = $('ys-preset-list');
            list.innerHTML = '';
            presetInfo = { loaded: true, ok: !!r.ok, count: r.ok ? r.presets.length : 0, error: r.ok ? '' : r.error };
            if (!r.ok) {
                $('ys-presets-note').className = 'small mb-2 text-warning-emphasis';
                $('ys-presets-note').textContent = r.error + ' You can still type preset names.';
                return;
            }
            r.presets.forEach(function (p) {
                var o = document.createElement('option');
                o.value = p;
                list.appendChild(o);
            });
            $('ys-presets-note').className = 'small mb-2 text-body-secondary';
            $('ys-presets-note').textContent = r.presets.length ? r.presets.length + ' presets found on the show player.' : 'The show player has no Command Presets yet.';
        }).catch(function () {
            presetInfo = { loaded: true, ok: false, count: 0, error: 'Could not load presets.' };
            $('ys-presets-note').textContent = 'Could not load presets.';
        });
    }

    function refreshBroker() {
        api('broker').then(function (r) {
            brokerInfo = { loaded: true, configured: !!r.configured, active: !!r.active, wanted: !!r.wanted };
            var s = !r.ok ? 'unknown' : (r.configured ? (r.active ? 'on' : 'configured, but Mosquitto is not running') :
                (r.wanted ? 'off (removed by an FPP OS upgrade?)' : 'off'));
            $('ys-broker-state').textContent = s;
            showBrokerLost();
        }).catch(function () { $('ys-broker-state').textContent = 'unknown'; });
    }

    // An FPP OS upgrade replaces /etc, which removes the built-in broker's
    // settings. The plugin remembers it was on; offer to turn it back on.
    function brokerLost() {
        return !!(cfg && cfg.mqtt.mode === 'builtin' && brokerInfo.loaded && brokerInfo.wanted && !brokerInfo.configured);
    }

    function showBrokerLost() {
        $('ys-broker-lost').classList.toggle('d-none', !brokerLost());
    }

    // ------------------------------------------------------------------ status

    function polar(r, deg) {
        var t = deg * Math.PI / 180;
        return [r * Math.sin(t), -r * Math.cos(t)];
    }

    function sectorPath(rIn, rOut) {
        var a = polar(rOut, -FAN_DEG), b = polar(rOut, FAN_DEG);
        var p = 'M' + polar(rIn, -FAN_DEG).join(',') + ' L' + a.join(',') +
            ' A' + rOut + ',' + rOut + ' 0 0 1 ' + b.join(',') + ' L' + polar(rIn, FAN_DEG).join(',');
        if (rIn > 0) {
            p += ' A' + rIn + ',' + rIn + ' 0 0 0 ' + polar(rIn, -FAN_DEG).join(',');
        }
        return p + ' Z';
    }

    // How far a sensor's drawing reaches: its furthest area plus a margin,
    // at least VIEW_FT, at most MAX_VIEW_FT.
    function viewFt(areas) {
        var far = 0;
        areas.forEach(function (a) { far = Math.max(far, Number(a.maxFt) || 0); });
        return Math.min(MAX_VIEW_FT, Math.max(VIEW_FT, Math.ceil(far + 3)));
    }

    function sensorSvg(name, s, areas, idx) {
        // The drawing is always VIEW_FT units across, so text and line sizes
        // stay the same; a longer reach is scaled down into it by k.
        var reach = viewFt(areas), k = VIEW_FT / reach;
        var w = VIEW_FT * Math.sin(FAN_DEG * Math.PI / 180) + 1;
        var rings = [];
        for (var rr = 5; rr < reach; rr += 5) { rings.push(rr); }
        var parts = [];
        parts.push('<svg class="ys-radar" viewBox="' + (-w) + ' ' + (-VIEW_FT - 1) + ' ' + (2 * w) + ' ' + (VIEW_FT + 2) + '" role="img" aria-label="Radar view of ' + esc(name) + '">');
        parts.push('<path class="ys-fan" d="' + sectorPath(0, VIEW_FT) + '"/>');
        rings.forEach(function (r) {
            var rk = r * k;
            parts.push('<path class="ys-ring" d="M' + polar(rk, -FAN_DEG).join(',') + ' A' + rk + ',' + rk + ' 0 0 1 ' + polar(rk, FAN_DEG).join(',') + '"/>');
            var lp = polar(rk, 0);
            parts.push('<text class="ys-ring-label" x="0.3" y="' + (lp[1] + 0.9) + '">' + r + ' ft</text>');
        });
        areas.forEach(function (a, i) {
            var cid = 'ys-clip-' + idx + '-' + i;
            var l = a.leftFt > 0 ? a.leftFt * k : w, r = a.rightFt > 0 ? a.rightFt * k : w;
            parts.push('<clipPath id="' + cid + '"><rect x="' + (-l) + '" y="' + (-VIEW_FT - 1) + '" width="' + (l + r) + '" height="' + (VIEW_FT + 2) + '"/></clipPath>');
            parts.push('<path class="ys-zone ys-zone-' + (i % 4) + '" clip-path="url(#' + cid + ')" d="' + sectorPath(Math.min(a.minFt, a.maxFt) * k, Math.min(a.maxFt, reach) * k) + '"><title>' + esc(a.name) + '</title></path>');
        });
        // Short, larger distance labels for the Small size (CSS shows them only
        // there), drawn over the areas so they stay readable.
        rings.forEach(function (r) {
            parts.push('<text class="ys-ring-num" x="0" y="' + (-r * k + 1.8) + '" text-anchor="middle">' + r + '</text>');
        });
        var trail = trails[name] ? trails[name].points : [];
        trail.forEach(function (p, i) {
            var o = (0.15 + 0.6 * (i + 1) / trail.length).toFixed(2);
            parts.push('<circle class="ys-trail" cx="' + (p[0] * k) + '" cy="' + (-p[1] * k) + '" r="0.35" opacity="' + o + '"/>');
        });
        (s.targets || []).forEach(function (t) {
            parts.push('<circle class="ys-target" cx=""' + (t.xFt * k) + '" cy="' + (-t.yFt * k) + '" r="0.7"/>');
        });
        parts.push('<circle class="ys-sensor-dot" cx="0" cy="0" r="0.6"/>');
        parts.push('</svg>');
        return parts.join('');
    }

    // Why the live view is empty (or stale), most basic reason first.
    function sensorsNote(st, haveCards) {
        var mq = st.mqtt || {};
        if (st.sim && st.sim.active) {
            return '';  // pretend sensors need no broker and run while switched off
        }
        var warn = function (html) {
            return '<div class="col-12"><div class="alert alert-warning mb-0">' + html + '</div></div>';
        };
        if (!st.enabled) {
            return warn('<b>Yard Security is switched off, so it is not listening to the sensors.</b> ' +
                'Turn on <b>Yard Security is on</b> under Settings and press <b>Save settings</b>.');
        }
        if (mq.pahoMissing) {
            return warn('<b>The MQTT library (python3-paho-mqtt) is missing.</b> Reinstall the plugin from the Plugin Manager.');
        }
        if (!mq.connected) {
            var why = mq.error ? ' (' + esc(mq.error) + ')' : '';
            var hint = cfg && cfg.mqtt.mode === 'builtin' && brokerInfo.loaded && !brokerInfo.configured ?
                ' The built-in broker is off: press <b>Turn on</b> under Settings.' :
                ' Check the broker settings, and that the MQTT password is saved.';
            return warn('<b>Not connected to the sensor broker' + why + '.</b>' + hint);
        }
        if (!haveCards) {
            var prefix = cfg ? esc(cfg.mqtt.topicPrefix) : 'yardsecurity';
            return '<div class="col-12 text-body-secondary">Connected to the broker, but no sensors have reported yet. ' +
                'Check that the ESP32s are powered and use the same MQTT user, password and topic prefix (<code>' + prefix + '</code>).</div>';
        }
        return '';
    }

    // "Swap left/right": whether a radar calls your left negative depends on how
    // it is mounted. Walk to your left; if the dot goes right, turn this on.
    function flipSwitchHtml(name, idx) {
        var on = !!(cfg && cfg.sensors && cfg.sensors[name] && cfg.sensors[name].flipX);
        var id = 'ys-flip-' + idx;
        return '<div class="form-check form-switch small mt-1 mb-0">' +
            '<input class="form-check-input" type="checkbox" role="switch" id="' + id + '" data-flip="' + esc(name) + '"' + (on ? ' checked' : '') + '>' +
            '<label class="form-check-label" for="' + id + '">Swap left/right</label></div>';
    }

    // Record button: positions are kept in a CSV file on the FPP, and the page
    // draws a trail of where the dots have been while it runs.
    var trails = {};          // sensor -> {file, points: [[xFt, yFt], ...]}
    var TRAIL_MAX = 600;
    var lastRecording = '';

    function recordHtml(name, rec, reporting) {
        if (rec) {
            var left = rec.secondsLeft || 0;
            return '<div class="small mt-1 d-flex flex-wrap align-items-center gap-2">' +
                '<span class="badge text-bg-danger">REC</span>' +
                '<span>' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2) + ' left, ' + (rec.rows || 0) + ' readings</span>' +
                '<button type="button" class="btn btn-sm btn-outline-danger py-0" data-recstop="' + esc(name) + '" title="Stop recording now and keep what was recorded">Stop</button></div>';
        }
        var why = 'This sensor is not reporting, so there is nothing to record';
        return '<div class="small mt-1 d-flex flex-wrap align-items-center gap-2"><span>Record:</span>' +
            // A disabled button shows no tooltip, so the group carries it.
            '<div class="btn-group btn-group-sm"' + (reporting ? '' : ' title="' + why + '"') + '>' + [2, 5, 10].map(function (m) {
                return '<button type="button" class="btn btn-outline-secondary py-0" data-rec="' + esc(name) + '" data-min="' + m + '"' +
                    (reporting ? ' title="Save every position this sensor reports for ' + m + ' minutes, and draw a trail"' : ' disabled') + '>' + m + ' min</button>';
            }).join('') + '</div></div>';
    }

    function updateTrails(st) {
        var rec = st.recording || {};
        Object.keys(rec).forEach(function (n) {
            if (!trails[n] || trails[n].file !== rec[n].file) { trails[n] = { file: rec[n].file, points: [] }; }
            var s = (st.sensors || {})[n];
            ((s && s.targets) || []).forEach(function (t) { trails[n].points.push([t.xFt, t.yFt]); });
            if (trails[n].points.length > TRAIL_MAX) { trails[n].points.splice(0, trails[n].points.length - TRAIL_MAX); }
        });
        var key = Object.keys(rec).sort().join(',');
        if (key !== lastRecording) { lastRecording = key; loadRecordings(); }
    }

    function loadRecordings() {
        api('recordings').then(function (r) {
            var files = (r && r.files) || [];
            $('ys-recordings').innerHTML = files.length ?
                '<div class="fw-semibold mb-1">Recordings <span class="fw-normal text-body-secondary">(newest 10 kept; also in Content Setup &rarr; File Manager &rarr; Uploads)</span></div><ul class="list-unstyled mb-0">' +
                files.map(function (f) {
                    var when = new Date(f.mtime * 1000).toLocaleString();
                    return '<li><a href="' + API + 'recordings/' + encodeURIComponent(f.name.replace(/\.csv$/, '')) + '" download="' + esc(f.name) + '">' + esc(f.name) + '</a> ' +
                        '<span class="text-body-secondary">' + Math.max(1, Math.round(f.size / 1024)) + ' KB, ' + esc(when) + '</span></li>';
                }).join('') + '</ul>' : '';
        }).catch(function () { /* keep the last list */ });
    }

    // '2026.12.18.2' -> [2026, 12, 18, 2]; compare part by part.
    function versionCmp(a, b) {
        var pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
        for (var i = 0; i < Math.max(pa.length, pb.length); i++) {
            var x = pa[i] || 0, y = pb[i] || 0;
            if (x !== y) { return x < y ? -1 : 1; }
        }
        return 0;
    }

    // The sensor's firmware, with "update available" when the plugin ships newer.
    function firmwareHtml(s, latest) {
        if (s.simulated || s.ageSec === null || s.ageSec === undefined) { return ''; }
        var help = 'Re-flash it with the files in this plugin&#39;s esphome folder (see the ESPHome page in the docs)';
        var upd = function (title) {
            return ' <span class="badge text-bg-warning" title="' + title + '">update available</span>';
        };
        if (!s.fw) {
            return '<div class="small text-body-secondary">Firmware: older' +
                (latest ? upd('This sensor does not report its version, so it is older than ' + esc(latest) + '. ' + help) : '') + '</div>';
        }
        var old = latest && versionCmp(s.fw, latest) < 0;
        return '<div class="small text-body-secondary">Firmware: ' + esc(s.fw) +
            (old ? upd('The plugin has firmware ' + esc(latest) + '. ' + help) : '') + '</div>';
    }

    function renderSensors(st) {
        updateTrails(st);
        var names = Object.keys(st.sensors || {});
        var areaSensors = {};
        (cfg ? cfg.areas : []).forEach(function (a) { if (a.sensor) { areaSensors[a.sensor] = true; } });
        Object.keys(areaSensors).forEach(function (n) { if (names.indexOf(n) < 0) { names.push(n); } });
        names.sort();
        var dl = $('ys-sensor-list');
        var opts = names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');
        if (dl.innerHTML !== opts) { dl.innerHTML = opts; }
        var note = sensorsNote(st, names.length > 0);
        if (!names.length) {
            $('ys-sensors').innerHTML = note;
            return;
        }
        $('ys-sensors').innerHTML = note + names.map(function (n, idx) {
            var s = (st.sensors || {})[n] || { online: false, targets: [], ageSec: null };
            var state;
            if (s.simulated) { state = '<span class="badge text-bg-info">simulated</span>'; }
            else if (s.ageSec === null || s.ageSec === undefined) { state = '<span class="badge text-bg-secondary">never heard from</span>'; }
            else if (!s.online) { state = '<span class="badge text-bg-danger">offline</span>'; }
            else if (!s.radarOk) { state = '<span class="badge text-bg-danger">radar not answering</span>'; }
            else if (s.ageSec > 2) { state = '<span class="badge text-bg-warning">no data for ' + Math.round(s.ageSec) + ' s</span>'; }
            else { state = '<span class="badge text-bg-success">online</span>'; }
            var areas = (cfg ? cfg.areas : []).filter(function (a) { return a.sensor === n && a.enabled; });
            var targets = (s.targets || []).map(function (t) {
                var side = Math.abs(t.xFt) < 0.5 ? 'straight ahead' : Math.abs(t.xFt).toFixed(1) + ' ft ' + (t.xFt < 0 ? 'left' : 'right');
                return t.distFt.toFixed(1) + ' ft away, ' + side;
            });
            return '<div class="' + SENSOR_SIZES[sensorSize] + '"><div class="border rounded p-2 h-100">' +
                '<div class="d-flex justify-content-between align-items-center mb-1"><b>' + esc(n) + '</b>' + state + '</div>' +
                sensorSvg(n, s, areas, idx) +
                '<div class="small">' + (targets.length ? targets.map(esc).join('<br>') : '<span class="text-body-secondary">Nobody seen</span>') + '</div>' +
                (areas.length ? '<div class="small text-body-secondary">Areas: ' + areas.map(function (a) { return '<strong class="text-body">' + esc(a.name) + '</strong>'; }).join(', ') + '</div>' : '') +
                firmwareHtml(s, st.fwLatest) +
                (s.simulated ? '' : flipSwitchHtml(n, idx) + recordHtml(n, (st.recording || {})[n], s.online && s.ageSec !== null && s.ageSec !== undefined && s.ageSec <= 5)) +
                '</div></div>';
        }).join('');
    }

    // "#1 yard-sensor-1": the number from the end of the name, then the name.
    function sensorLabel(name) {
        if (!name) { return ''; }
        var m = /(\d+)$/.exec(name);
        return (m ? '<b>#' + esc(m[1]) + '</b> ' : '') + esc(name);
    }

    var MODE_NAMES = { afterShow: 'after the show', schedule: 'FPP Scheduler', always: 'always' };

    function renderStatus(st) {
        lastStatus = st;
        $('ys-daemon-down').classList.toggle('d-none', st.ok !== false || st.daemon !== false);
        if (st.ok === false) {
            $('ys-armed-badge').className = 'badge text-bg-secondary fs-6';
            $('ys-armed-badge').textContent = 'Not running';
            $('ys-arm-reason').textContent = st.error || '';
            return;
        }
        var b = $('ys-armed-badge');
        var sim = st.sim || { active: false };
        b.className = 'badge fs-6 ' + (sim.active ? 'text-bg-info' : (st.armed ? 'text-bg-success' : 'text-bg-secondary'));
        b.textContent = sim.active ? 'SIMULATING' : (st.armed ? 'ARMED' : 'Disarmed');
        $('ys-sim-running').classList.toggle('d-none', !sim.active);
        if (sim.active) {
            var left = sim.secondsLeft || 0;
            $('ys-sim-text').textContent = (sim.sensors || []).join(', ') + ' - ' + Math.floor(left / 60) + ':' +
                ('0' + (left % 60)).slice(-2) + ' left - ' +
                (sim.sendCommands ? 'commands are sent to the show player' : 'commands are NOT sent (lights stay as they are)');
            $('ys-sim-form').classList.add('d-none');
        }
        $('ys-arm-reason').textContent = st.armReason + (st.override ? ' - press Automatic to go back to the arming mode.' : '');
        var sh = st.show || {};
        $('ys-show-status').textContent = !sh.host ? 'not set' : sh.host + ' - ' + (sh.reachable ? sh.status : (sh.status === 'unknown' ? 'not checked yet' : 'not answering'));
        var mq = st.mqtt || {};
        $('ys-mqtt-status').textContent = mq.pahoMissing ? 'python3-paho-mqtt is missing' :
            (mq.connected ? 'connected' : (st.enabled ? 'not connected' + (mq.error ? ' (' + mq.error + ')' : '') : 'off'));
        $('ys-mode-status').textContent = MODE_NAMES[st.mode] || st.mode;
        renderSensors(st);
        updateAreaBadges();
        var ev = st.events || [];
        $('ys-events').innerHTML = ev.length ? ev.map(function (e) {
            var t = new Date(e.t * 1000).toLocaleTimeString();
            var what = { occupied: 'someone entered', clear: 'clear', sent: 'sent', error: 'error', armed: 'ARMED', disarmed: 'disarmed', test: 'test' }[e.kind] || e.kind;
            return '<tr><td class="text-nowrap">' + esc(t) + '</td><td>' + esc(e.area) + '</td><td class="text-nowrap">' + sensorLabel(e.sensor) +
                '</td><td>' + esc(what) + '</td><td class="small text-body-secondary">' + esc(e.detail) + '</td></tr>';
        }).join('') : '<tr><td colspan="5" class="text-body-secondary">Nothing yet.</td></tr>';
    }

    var pollCount = 0;

    function poll() {
        if (document.hidden) { return; }
        pollCount++;
        if (pollCount % 30 === 0) { refreshBroker(); }
        api('status').then(renderStatus).catch(function () { /* keep the last view */ });
    }

    // ------------------------------------------------------------------- wire

    function init() {
        var app = $('ys-app');
        if (!app) { return; }  // another page of this plugin

        $('ys-this-host').textContent = window.location.hostname;

        document.querySelectorAll('[data-ys-cmd]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                api(btn.getAttribute('data-ys-cmd'), 'POST', {}).then(function (r) {
                    if (!r.ok) { toast(r.error || 'Failed', false); }
                    poll();
                });
            });
        });

        $('ys-add-area').addEventListener('click', function () {
            cfg.areas = readAreas();
            var n = cfg.areas.length + 1;
            var a = merge(AREA_DEFAULTS, { id: newId(), name: 'Area ' + n });
            var known = Object.keys((lastStatus && lastStatus.sensors) || {}).sort();
            if (known.length) { a.sensor = known[Math.min(n - 1, known.length - 1)]; }
            cfg.areas.push(a);
            renderAreas();
            setDirty(true);
        });

        $('ys-areas').addEventListener('click', function (e) {
            var el = e.target.closest('.ys-area');
            if (!el) { return; }
            if (e.target.hasAttribute('data-del')) {
                if (!window.confirm('Remove this area?')) { return; }
                cfg.areas = readAreas().filter(function (a) { return a.id !== el.getAttribute('data-id'); });
                renderAreas();
                setDirty(true);
            } else if (e.target.hasAttribute('data-test')) {
                if (dirty) { toast('Save first, then test', false); return; }
                var name = el.querySelector('[data-f="name"]').value.trim();
                api('test', 'POST', { area: name, phase: e.target.getAttribute('data-test') }).then(function (r) {
                    toast(r.ok ? 'Sent to the show player' : (r.error || 'Failed'), !!r.ok);
                });
            }
        });

        $('ys-areas').addEventListener('change', function (e) {
            var f = e.target.getAttribute('data-f') || '';
            if (/Type$/.test(f)) {
                var row = e.target.closest('.row');
                row.querySelector('.ys-act-preset').classList.toggle('d-none', e.target.value !== 'preset');
                row.querySelector('.ys-act-command').classList.toggle('d-none', e.target.value !== 'command');
            }
            setDirty(true);
        });
        $('ys-areas').addEventListener('input', function () { setDirty(true); });

        document.querySelectorAll('#ys-app .card-body input, #ys-app .card-body select').forEach(function (el) {
            if (el.closest('#ys-areas')) { return; }
            el.addEventListener('change', function () { setDirty(true); modeVisibility(); });
        });

        $('ys-save').addEventListener('click', save);
        $('ys-refresh-presets').addEventListener('click', loadPresets);

        $('ys-mqtt-password').addEventListener('input', function () {
            revealedMqttPassword = null;  // edited: now a new password to save
        });

        $('ys-gen-password').addEventListener('click', function () {
            var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
            var buf = new Uint32Array(20);
            window.crypto.getRandomValues(buf);
            var pw = '';
            for (var i = 0; i < buf.length; i++) { pw += chars[buf[i] % chars.length]; }
            var f = $('ys-mqtt-password');
            revealedMqttPassword = null;
            f.value = pw;
            f.type = 'text';
            $('ys-show-mqtt-password').textContent = 'Hide';
            setDirty(true);
        });
        $('ys-show-mqtt-password').addEventListener('click', function () {
            var f = $('ys-mqtt-password');
            var btn = this;
            if (f.type === 'text') {
                // Hide. A shown saved password goes away again, so the box reads "(saved)".
                if (f.value === revealedMqttPassword) { f.value = ''; }
                revealedMqttPassword = null;
                f.type = 'password';
                btn.textContent = 'Show';
                return;
            }
            if (f.value) {
                // Something typed or made with New: just unmask it.
                f.type = 'text';
                btn.textContent = 'Hide';
                return;
            }
            // Empty box: fetch the saved password, for copying into ESPHome.
            if (!configInfo.hasMqttPassword) {
                toast('No MQTT password is saved yet. Press New, then Save settings.', false);
                return;
            }
            btn.disabled = true;
            api('mqttpassword', 'POST', {}).then(function (r) {
                btn.disabled = false;
                if (!r.ok) { toast(r.error || 'Could not load the password', false); return; }
                revealedMqttPassword = r.password;
                f.value = r.password;
                f.type = 'text';
                btn.textContent = 'Hide';
            }).catch(function () {
                btn.disabled = false;
                toast('Could not load the password', false);
            });
        });

        function showSensorSize() {
            $('ys-sensors').setAttribute('data-size', sensorSize);
            document.querySelectorAll('#ys-sensor-size [data-size]').forEach(function (b) {
                var on = b.getAttribute('data-size') === sensorSize;
                b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
        }
        document.querySelectorAll('#ys-sensor-size [data-size]').forEach(function (b) {
            b.addEventListener('click', function () {
                sensorSize = b.getAttribute('data-size');
                try { window.localStorage.setItem('yardsecurity.sensorSize', sensorSize); } catch (e) { /* not kept */ }
                showSensorSize();
                if (lastStatus && lastStatus.ok !== false) { renderSensors(lastStatus); }
            });
        });
        showSensorSize();

        $('ys-sensors').addEventListener('click', function (e) {
            var btn = e.target.closest('[data-rec],[data-recstop]');
            if (!btn) { return; }
            var stop = btn.hasAttribute('data-recstop');
            var name = btn.getAttribute(stop ? 'data-recstop' : 'data-rec');
            btn.disabled = true;
            var req = stop ? api('recstop', 'POST', { sensor: name }) :
                api('record', 'POST', { sensor: name, minutes: Number(btn.getAttribute('data-min')) });
            req.then(function (r) {
                if (r && r.ok) {
                    toast(stop ? (r.file ? 'Recording saved: ' + r.file : 'Nobody was seen, so no file was kept') : 'Recording ' + name + ' - walk the area now');
                } else {
                    toast((r && r.error) || 'Could not start the recording', false);
                }
                poll();
            }).catch(function () { toast('Could not reach the Yard Security daemon', false); });
        });
        loadRecordings();

        $('ys-sensors').addEventListener('change', function (e) {
            var name = e.target.getAttribute('data-flip');
            if (name === null) { return; }
            cfg.sensors = cfg.sensors || {};
            if (e.target.checked) { cfg.sensors[name] = { flipX: true }; } else { delete cfg.sensors[name]; }
            setDirty(true);
            toast('Press Save settings to swap left and right for ' + name);
        });

        $('ys-sim-open').addEventListener('click', function () {
            $('ys-sim-form').classList.toggle('d-none');
        });
        $('ys-sim-cancel').addEventListener('click', function () {
            $('ys-sim-form').classList.add('d-none');
        });
        $('ys-sim-start').addEventListener('click', function () {
            if (dirty) { toast('Save settings first, then simulate', false); return; }
            var send = $('ys-sim-send').checked;
            api('simulate', 'POST', { minutes: parseInt($('ys-sim-minutes').value, 10), sendCommands: send }).then(function (r) {
                if (!r.ok) { toast(r.error || 'Could not start the simulation', false); return; }
                $('ys-sim-form').classList.add('d-none');
                var msg = 'Simulating ' + (r.sensors || []).join(', ');
                if (r.assigned && r.assigned.length) {
                    msg += '. Sensor names given: ' + r.assigned.map(function (x) { return x.area + ' \u2192 ' + x.sensor; }).join(', ');
                    loadConfig();  // show the new sensor names in the areas
                }
                toast(msg);
                poll();
            }).catch(function () { toast('Could not start the simulation', false); });
        });
        $('ys-sim-stop').addEventListener('click', function () {
            api('simstop', 'POST', {}).then(function () { poll(); });
        });

        $('ys-broker-restore').addEventListener('click', function () {
            var btn = this;
            btn.disabled = true;
            api('broker/enable', 'POST', {}).then(function (r) {
                toast(r.message, !!r.ok);
                btn.disabled = false;
                refreshBroker();
                poll();
            }).catch(function () { btn.disabled = false; toast('Could not turn the broker on', false); });
        });

        $('ys-broker-on').addEventListener('click', function () {
            if (dirty) { toast('Save the settings first', false); return; }
            api('broker/enable', 'POST', {}).then(function (r) { toast(r.message, !!r.ok); refreshBroker(); poll(); });
        });
        $('ys-broker-off').addEventListener('click', function () {
            if (!window.confirm('Turn off the built-in broker? The sensors will stop reporting.')) { return; }
            api('broker/disable', 'POST', {}).then(function (r) { toast(r.message, !!r.ok); refreshBroker(); poll(); });
        });

        window.addEventListener('beforeunload', function (e) {
            if (dirty) { e.preventDefault(); e.returnValue = ''; }
        });

        // State the walkthrough (assets/yardsecurity-tour.js) reads for its live checks.
        window.YardSecurity = {
            status: function () { return lastStatus; },
            config: function () { return cfg; },
            presets: function () { return presetInfo; },
            broker: function () { return brokerInfo; },
            info: function () { return configInfo; },
            isDirty: function () { return dirty; },
            reloadPresets: loadPresets,
            refreshBroker: refreshBroker,
            markWalkthrough: function (done) {
                configInfo.walkthroughDone = !!done;
                return api('walkthrough', 'POST', { done: !!done });
            }
        };

        loadConfig().then(function () {
            loadPresets();
            refreshBroker();
            poll();
            window.setInterval(poll, 1000);
            window.YardSecurity.ready = true;
            document.dispatchEvent(new CustomEvent('ys:ready'));
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
}());
