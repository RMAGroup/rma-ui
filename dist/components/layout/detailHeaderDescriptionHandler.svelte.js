// WHY: it remembers WHICH text, not a bare flag, so another record's description starts closed and
// unmeasured with no reset effect. While a text is open the clamp is lifted and nothing overflows,
// so a report then is ignored and the button stays, as "Less".
class DetailHeaderDescriptionHandler {
    openText = $state(null);
    overflowText = $state(null);
    needsToggle = (text) => text !== undefined && (this.openText === text || this.overflowText === text);
    isOpen = (text) => text !== undefined && this.openText === text;
    toggle = (text) => {
        if (text === undefined)
            return;
        this.openText = this.openText === text ? null : text;
    };
    reportOverflow = (text, overflowing) => {
        if (text === undefined || this.openText === text)
            return;
        if (overflowing) {
            if (this.overflowText !== text)
                this.overflowText = text;
        }
        else if (this.overflowText === text) {
            this.overflowText = null;
        }
    };
}
export const detailHeaderDescriptionHandler = new DetailHeaderDescriptionHandler();
