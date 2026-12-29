const byCreation = (a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0) || a.key.localeCompare(b.key);
const byLastUse = (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0);
const hasSomeoneIn = (project) => Object.keys(project.agents).length > 0;
const busyThenRecent = (a, b) => Number(hasSomeoneIn(b)) - Number(hasSomeoneIn(a)) || byLastUse(a, b);

// With more projects than places, the ones in use come first, then the most recent; whoever stays keeps the order of arrival.
export const hostedProjects = (projects, placeCount) => [...projects].sort(busyThenRecent).slice(0, placeCount).sort(byCreation);
