/** WHY: a test file is not compiled for runes; this gives one a value the orchestrator can follow. */
export class Cell<T> {
  value = $state() as T;
  constructor(value: T) {
    this.value = value;
  }
}
