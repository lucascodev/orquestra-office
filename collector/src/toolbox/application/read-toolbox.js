export function createReadToolbox({ book, projectNameOf }) {
  return function readToolbox() {
    const { shared, projects } = book.view();
    const rooms = projects.flatMap((project) => {
      const name = projectNameOf(project.key);
      return name === null ? [] : [{ ...project, name }];
    });
    return { shared, projects: rooms };
  };
}
