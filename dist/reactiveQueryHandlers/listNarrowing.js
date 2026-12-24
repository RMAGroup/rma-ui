// INVARIANT(listNarrowing.test.ts): every count follows the other controls but ignores its own
// dimension (a stage's count ignores the pressed stage, a tick's its tick, a dropdown's its
// dropdown), so each reads "what you would get if you chose this". Rows are never paged: the table
// draws the newest LIST_ROW_CAP, so counts, options and Download stay true. This half has no runes,
// DOM or router so every rule is unit tested; the design is in .claude/skills/filtering-views.
import { countNumbers } from './listCount';
import { formatNumber } from '../util/formatNumber';
/** WHY: more rows are kept, counted and downloaded; a list is never paged. */
export const LIST_ROW_CAP = 500;
export const ALL_STAGES = 'all';
const DIM_TEXT = 'text';
const DIM_STAGE = 'stage';
const tickDim = (key) => `tick:${key}`;
const facetDim = (key) => `facet:${key}`;
export function normalizeText(text) {
    return text.trim().toLowerCase();
}
/**
 * WHY: one pass records which dimensions each row fails; a row that fails only dimension D still
 * counts toward D's own numbers.
 */
export function analyze(rows, config, state) {
    const q = normalizeText(state.text);
    const stageDefs = config.stages?.items ?? [];
    const allMatches = config.stages?.allMatches ?? (() => true);
    const pressed = state.stage === null ? null : stageDefs.find((s) => s.key === state.stage) ?? null;
    const ticks = (config.ticks ?? []).filter((t) => t.available?.() ?? true);
    const facets = config.facets ?? [];
    const matching = [];
    const stageCounts = new Map(stageDefs.map((s) => [s.key, 0]));
    const stageSizes = Object.fromEntries(stageDefs.map((s) => [s.key, 0]));
    let allCount = 0;
    let baseCount = 0;
    const tickCounts = new Map(ticks.map((t) => [t.key, 0]));
    // WHY: records every option a LOADED row carries, whatever else the row fails, so the dropdown lists
    // all of them and a chosen one that nothing passes keeps its real label.
    const facetAll = facets.map(() => new Map());
    const facetCounts = facets.map(() => new Map());
    let facetOrder = 0;
    for (const row of rows) {
        const failed = [];
        if (q && config.searchText && !config.searchText(row).toLowerCase().includes(q))
            failed.push(DIM_TEXT);
        const inAll = allMatches(row);
        if (inAll)
            baseCount++;
        for (const s of stageDefs)
            if (s.matches(row))
                stageSizes[s.key]++;
        if (pressed ? !pressed.matches(row) : !inAll)
            failed.push(DIM_STAGE);
        for (const t of ticks) {
            if (state.ticks[t.key] && !t.matches(row))
                failed.push(tickDim(t.key));
        }
        const chosen = facets.map((f) => state.facets[f.key] ?? null);
        const rowOptions = facets.map((f) => f.optionsOf(row));
        rowOptions.forEach((options, i) => {
            for (const o of options)
                if (!facetAll[i].has(o.value))
                    facetAll[i].set(o.value, { label: o.label, first: facetOrder++ });
        });
        facets.forEach((f, i) => {
            const want = chosen[i];
            if (want !== null && !rowOptions[i].some((o) => o.value === want))
                failed.push(facetDim(f.key));
        });
        const passesAllBut = (dim) => failed.length === 0 || (failed.length === 1 && failed[0] === dim);
        if (failed.length === 0)
            matching.push(row);
        if (stageDefs.length > 0 && passesAllBut(DIM_STAGE)) {
            if (inAll)
                allCount++;
            for (const s of stageDefs) {
                if (s.matches(row))
                    stageCounts.set(s.key, (stageCounts.get(s.key) ?? 0) + 1);
            }
        }
        for (const t of ticks) {
            if (passesAllBut(tickDim(t.key)) && t.matches(row))
                tickCounts.set(t.key, (tickCounts.get(t.key) ?? 0) + 1);
        }
        facets.forEach((f, i) => {
            if (!passesAllBut(facetDim(f.key)))
                return;
            for (const o of rowOptions[i])
                facetCounts[i].set(o.value, (facetCounts[i].get(o.value) ?? 0) + 1);
        });
    }
    return {
        matching,
        allCount,
        baseCount,
        stageSizes,
        stages: stageDefs.map((s) => ({ key: s.key, label: s.label, mark: s.mark, count: stageCounts.get(s.key) ?? 0 })),
        ticks: ticks.map((t) => ({
            key: t.key,
            label: t.label,
            mark: t.mark ?? null,
            count: tickCounts.get(t.key) ?? 0,
            checked: !!state.ticks[t.key],
        })),
        facets: facets.map((f, i) => facetView(f, facetAll[i], facetCounts[i], state.facets[f.key] ?? null)),
    };
}
function facetView(def, all, counts, chosen) {
    const entries = [...all.entries()].map(([value, v]) => ({
        value,
        label: v.label,
        count: counts.get(value) ?? 0,
        first: v.first,
    }));
    if (def.order === 'given')
        entries.sort((a, b) => a.first - b.first);
    else
        entries.sort((a, b) => b.count - a.count || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0));
    // WHY: a chosen value no loaded row carries (a new window replaced the rows) stays listed at zero,
    // under its real label, so it can be seen and undone.
    if (chosen !== null && !all.has(chosen)) {
        entries.unshift({ value: chosen, label: def.labelFor?.(chosen) ?? chosen, count: 0, first: -1 });
    }
    // WHY: "All 3 requesters" counts values left after text, stage and ticks narrow the rows, while
    // the list below keeps every value.
    const present = entries.filter((e) => e.count > 0).length;
    return {
        key: def.key,
        placeholder: present === 0 ? `No ${def.plural}` : (def.allLabel ?? `All ${present} ${present === 1 ? def.singular : def.plural}`),
        offered: def.alwaysOffered === true || all.size >= 2 || chosen !== null,
        value: chosen,
        items: entries.map((e) => ({
            value: e.value,
            label: `${e.label} (${formatNumber(e.count)})`,
            count: e.count,
            resting: e.count === 0,
        })),
    };
}
export function countFigure(matching, base, cap = LIST_ROW_CAP) {
    const { shown, total } = countNumbers(matching, base, cap);
    if (shown < total)
        return { text: `${formatNumber(shown)} of ${formatNumber(total)}`, singular: false };
    return { text: formatNumber(total), singular: total === 1 };
}
export function countLabel(figure, noun) {
    return `${figure.text} ${figure.singular ? noun.one : noun.many}`;
}
export function downloadLabel(matching, cap = LIST_ROW_CAP) {
    return matching > cap ? `Download all ${formatNumber(matching)}` : 'Download';
}
