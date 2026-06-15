import type { ScenarioDefinition } from '../types';

export const reconciliationDrift: ScenarioDefinition = {
  id: 'reconciliation-drift',
  name: 'Reconciliation drift',
  group: 'data-integrity',
  concept: 'Detecting inconsistency after the fact',
  description:
    'Ledger writes one side of a DR/CR pair then crashes. The reconciler detects DR ≠ CR for the payment and surfaces the drift. Shows why reconciliation exists.',
  steps: [],
};
