/** Everything remembered of the projects: the office's own notes first, then the ones Claude Code keeps by itself. */
export function createProjectMemory({ book, claudeMemory }) {
  const all = () => [...book.all(), ...claudeMemory.all()];
  return {
    all,
    notesOf: (projectKey) => [...book.notesOf(projectKey), ...claudeMemory.notesOf(projectKey)],
    counts() {
      const perProject = {};
      for (const { projectKey } of all()) perProject[projectKey] = (perProject[projectKey] ?? 0) + 1;
      return perProject;
    },
    version: () => book.version() + claudeMemory.version(),
    onChange(listener) {
      const stops = [book.onChange(listener), claudeMemory.onChange(listener)];
      return () => stops.forEach((stop) => stop());
    },
  };
}
