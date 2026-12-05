/** Merge committed inventory from the triggering collection event, not saved deltas.
 * Scoped to this refresh only: later ordinary reads may legitimately decrease.
 */
export function withCommittedInventory(data, inventory) {
  if (!data || !inventory || typeof inventory !== 'object') return data;
  const stats = {...data.stats};
  for (const [key, value] of Object.entries(inventory)) {
    if (/^n_[a-z_]+$/.test(key) && Number.isSafeInteger(value) && value >= 0) stats[key] = value;
  }
  return {...data, stats};
}
