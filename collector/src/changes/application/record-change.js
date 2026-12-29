export function createRecordChange({ book, recoverChanges }) {
  return function recordChange(made) {
    if (!made) return;
    book.record(made.agentKey, [made.change]);
    recoverChanges(made.agentKey);
  };
}
