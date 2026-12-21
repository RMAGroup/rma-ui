export type StepperStepState = 'done' | 'active' | 'blocked' | 'upcoming';
export interface StepperStep {
    label: string;
    sub?: string;
    note?: string;
    state: StepperStepState;
}
interface Props {
    steps: StepperStep[];
}
declare const Stepper: import("svelte").Component<Props, {}, "">;
type Stepper = ReturnType<typeof Stepper>;
export default Stepper;
