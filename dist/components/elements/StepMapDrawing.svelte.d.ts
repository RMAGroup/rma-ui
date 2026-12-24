/** WHY: named for what the person holds, never for a role: which person it stands for is the app's. */
export type StepMapDrawingName = 'document' | 'tick' | 'building';
type $$ComponentProps = {
    name: StepMapDrawingName;
};
declare const StepMapDrawing: import("svelte").Component<$$ComponentProps, {}, "">;
type StepMapDrawing = ReturnType<typeof StepMapDrawing>;
export default StepMapDrawing;
