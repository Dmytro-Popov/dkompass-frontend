// Ticking rules for the required documents of a service.
// Only the LOWEST items (no sub-items) are saved on the server. A group is never
// saved: its box is worked out from its sub-items.
//   - a group is ticked when ALL its sub-items are ticked, "partial" when some are
//   - a click on a group ticks all its sub-items (or unticks them if all are ticked)
// A group marked "one of these is enough" is different: only the alternative the user
// really ticked is saved. The group counts as done as soon as one alternative is
// ticked, and the other alternatives are shown muted (not chosen, not missing).
// Clicking such a group never ticks all its alternatives: the user picks one.
// The same rules are in the backend (api/src/lib/serviceDocuments.ts): keep them equal.

export interface DocumentShape {
  level: number;
  anyOf: boolean;
  optional: boolean;
  // A remark, not a document ("the office may ask for further documents"): no checkbox, not counted.
  note: boolean;
}

export type DocumentState = 'done' | 'partial' | 'open';

export function getDocumentChildren(docs: readonly DocumentShape[]): number[][] {
  const children: number[][] = docs.map(() => []);
  const stack: number[] = [];
  docs.forEach((doc, index) => {
    // A remark belongs to no group: it is never ticked and never blocks a group.
    if (doc.note) return;
    while (stack.length > 0 && docs[stack[stack.length - 1]!]!.level >= doc.level) {
      stack.pop();
    }
    const parent = stack[stack.length - 1];
    if (parent !== undefined) children[parent]!.push(index);
    stack.push(index);
  });
  return children;
}

export function getDocumentStates(
  docs: readonly DocumentShape[],
  children: readonly number[][],
  isTicked: (index: number) => boolean,
): DocumentState[] {
  const done: boolean[] = [];
  const anyTicked: boolean[] = [];

  // Sub-items always come after their group, so going backwards is enough.
  for (let index = docs.length - 1; index >= 0; index--) {
    const kids = children[index]!;
    if (kids.length === 0) {
      done[index] = isTicked(index);
      anyTicked[index] = done[index]!;
    } else {
      done[index] = docs[index]!.anyOf
        ? kids.some((kid) => done[kid])
        : kids.every((kid) => done[kid]);
      anyTicked[index] = kids.some((kid) => anyTicked[kid]);
    }
  }
  return docs.map((_, index) =>
    done[index] ? 'done' : anyTicked[index] ? 'partial' : 'open',
  );
}

// The numbers for "2 / 5": every lowest item and every anyOf group counts once.
// Optional items ("only if it applies") are not counted until the user has ticked
// something inside them: ticking tells us that they apply. "skipped" = how many
// optional items are still left out.
export function getRequiredProgress(
  docs: readonly DocumentShape[],
  children: readonly number[][],
  states: readonly DocumentState[],
  // Optional items the user confirmed "this applies to me": they count like required ones.
  applied: ReadonlySet<number> = new Set(),
): { done: number; total: number; skipped: number } {
  let done = 0;
  let total = 0;
  let skipped = 0;
  const hasParent = new Set(children.flat());
  // optionalRoot = the outermost optional item we are inside of (if any)
  const visit = (index: number, optionalRoot: number | null) => {
    const root = optionalRoot ?? (docs[index]!.optional ? index : null);
    const kids = children[index]!;
    if (kids.length === 0 || docs[index]!.anyOf) {
      if (root !== null && states[root] === 'open' && !applied.has(root)) {
        skipped += 1;
        return;
      }
      total += 1;
      if (states[index] === 'done') done += 1;
      return;
    }
    kids.forEach((kid) => visit(kid, root));
  };
  docs.forEach((doc, index) => {
    if (!hasParent.has(index) && !doc.note) visit(index, null);
  });
  return { done, total, skipped };
}

export function getDocumentParents(
  children: readonly number[][],
): (number | null)[] {
  const parents: (number | null)[] = children.map(() => null);
  children.forEach((kids, parent) => {
    for (const kid of kids) parents[kid] = parent;
  });
  return parents;
}

// All lowest items under a group. A click on the group ticks (or unticks) all of them.
export function getGroupLeaves(
  children: readonly number[][],
  index: number,
): number[] {
  const leaves: number[] = [];
  const walk = (parent: number) => {
    for (const kid of children[parent]!) {
      if (children[kid]!.length === 0) leaves.push(kid);
      else walk(kid);
    }
  };
  walk(index);
  return leaves;
}

// What the checkbox of an item SHOWS. A group is ticked when ALL its sub-items are
// ticked, and shows a dash when only some are. An "anyOf" group is ticked as soon as
// one of its alternatives is (same answer as getDocumentStates).
export function getTickStates(
  children: readonly number[][],
  isTicked: (index: number) => boolean,
  isAnyOf: (index: number) => boolean = () => false,
): DocumentState[] {
  const all: boolean[] = [];
  const some: boolean[] = [];
  for (let index = children.length - 1; index >= 0; index--) {
    const kids = children[index]!;
    if (kids.length === 0) {
      all[index] = isTicked(index);
      some[index] = all[index]!;
    } else {
      all[index] = isAnyOf(index)
        ? kids.some((kid) => all[kid])
        : kids.every((kid) => all[kid]);
      some[index] = kids.some((kid) => some[kid]);
    }
  }
  return children.map((_, index) =>
    all[index] ? 'done' : some[index] ? 'partial' : 'open',
  );
}

// Alternatives the user did not choose: inside an "anyOf" group where ANOTHER
// alternative is ticked, an alternative that has nothing ticked is muted (shown
// grey). Everything inside a muted item is muted too.
export function getMutedItems(
  docs: readonly DocumentShape[],
  children: readonly number[][],
  tickStates: readonly DocumentState[],
): boolean[] {
  const muted: boolean[] = docs.map(() => false);
  // Groups come before their sub-items, so going forwards is enough.
  children.forEach((kids, parent) => {
    for (const kid of kids) {
      const lostToSibling =
        docs[parent]!.anyOf &&
        tickStates[kid] === 'open' &&
        kids.some((other) => other !== kid && tickStates[other] === 'done');
      muted[kid] = muted[parent]! || lostToSibling;
    }
  });
  return muted;
}

// The lowest items a click may TICK under a group: the alternatives of "anyOf" groups
// are left out, because the user has to pick one of them (unticking still clears all).
export function getTickableLeaves(
  docs: readonly DocumentShape[],
  children: readonly number[][],
  index: number,
): number[] {
  if (children[index]!.length === 0) return [index];
  const leaves: number[] = [];
  const walk = (parent: number) => {
    for (const kid of children[parent]!) {
      if (children[kid]!.length === 0) leaves.push(kid);
      else if (!docs[kid]!.anyOf) walk(kid);
    }
  };
  walk(index);
  return leaves;
}

// "In case of X: documents ..." -> the condition "In case of X:" is shown in bold.
// Only for items that are only needed in some cases. No colon: nothing is split.
export function splitCondition(
  text: string,
  optional: boolean,
): { condition: string; rest: string } {
  const colon = text.indexOf(':');
  if (!optional || colon < 1 || colon > 140) return { condition: '', rest: text };
  return { condition: text.slice(0, colon + 1), rest: text.slice(colon + 1) };
}
