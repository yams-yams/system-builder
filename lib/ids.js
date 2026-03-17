let idCounter = 1;
export function uid() {
  return `node_${idCounter++}`;
}
export function resetIdCounter() {
  idCounter = 1;
}
