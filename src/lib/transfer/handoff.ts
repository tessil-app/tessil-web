// A transfer's page asks the list to delete it, so the list can offer Undo.

let waiting: string | null = null;

export function askListToDelete(id: string): void {
  waiting = id;
}

export function takeDeleteRequest(): string | null {
  const id = waiting;
  waiting = null;
  return id;
}
