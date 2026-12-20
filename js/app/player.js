// Odtwarzacz: automatyczne przechodzenie przez partię z regulowaną szybkością.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { timeline, session, go } from './session.js';

export const BASE_DELAY_MS = 1200;   // czas jednego półruchu przy szybkości 1×

let timer = null;
export const player = {
    playing: false,
    hasGone: false,     // czy bieżące odtwarzanie już ruszyło (po intro)
    hooks: { beforeStart: null },   // np. intro: async, wykonywane przed pierwszym ruchem
    delay: () => BASE_DELAY_MS / settings.get('speed'),

    start() {
        if (player.playing) return false;
        if (timeline.atEnd) return false;
        const resume = player.hasGone;   // wznowienie po pauzie (muzyka/lektor grają dalej) vs. start od nowa
        player.playing = true;
        bus.emit("player", { playing: true });
        const gate = !resume && timeline.atStart && player.hooks.beforeStart ? player.hooks.beforeStart() : null;
        Promise.resolve(gate).catch(() => {}).then(() => {
            if (!player.playing) return;
            player.hasGone = true;
            bus.emit("player:go", { resume });
            schedule();
        });
        return true;
    },

    stop(reason = 'manual') {
        if (!player.playing) return;
        player.playing = false;
        if (reason !== "manual") player.hasGone = false;
        clearTimeout(timer); timer = null;
        bus.emit('player', { playing: false, reason });
    },

    toggle() { player.playing ? player.stop() : player.start(); }
};

function schedule() {
    clearTimeout(timer);
    timer = setTimeout(tick, player.delay());
}

function tick() {
    if (!player.playing) return;
    if (timeline.atEnd) { player.stop('end'); return; }
    go(timeline.index + 1);
    if (timeline.atEnd || timeline.status().over && timeline.atEnd) { player.stop('end'); return; }
    schedule();
}

// Zmiana szybkości w trakcie odtwarzania działa od następnego ruchu
settings.on('speed', () => { if (player.playing) schedule(); });
// Ręczna zmiana pozycji (przycisk, skok) zatrzymuje odtwarzanie, ale nie ruch zrobiony przez sam odtwarzacz
bus.on("position", ({ reason }) => {
    if (player.playing && reason !== "step") player.stop("manual");
    if (reason !== "step" && reason !== "move") player.hasGone = false;   // skok/wczytanie = kolejny start od początku
});
bus.on('mode', () => player.stop('mode'));
