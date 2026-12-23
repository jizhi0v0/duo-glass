"use client";

import { useCallback, useState } from "react";

export type WindowVisibility = "open" | "closed" | "minimized";

type Stack<ID> = {
  order: ID[];
  states: Map<ID, WindowVisibility>;
  active: boolean;
};

/** Front-to-back stacking is independent of DOM order. A menu can deactivate
 * the stack without changing which window is in front. Keep a window mounted
 * while closed or minimized to preserve its local state and exit motion. */
export function useWindowStack<ID extends string>(initial?: ID) {
  const initialStack = useCallback((): Stack<ID> => ({
    order: initial === undefined ? [] : [initial],
    states: new Map(initial === undefined ? [] : [[initial, "open"]]),
    active: initial !== undefined,
  }), [initial]);
  const [{ order, states, active }, set] = useState(initialStack);
  const reset = useCallback(() => set(initialStack()), [initialStack]);

  const show = useCallback((id: ID) => {
    set(previous => {
      if (previous.order[0] === id && previous.active) return previous;
      return {
        active: true,
        order: [id, ...previous.order.filter(item => item !== id)],
        states: previous.states.get(id) === "open" ? previous.states : new Map(previous.states).set(id, "open"),
      };
    });
  }, []);

  const dismiss = useCallback((id: ID, state: "closed" | "minimized" = "closed") => {
    set(previous => {
      if (previous.states.get(id) !== "open") return previous;
      const order = previous.order.filter(item => item !== id);
      return { order, states: new Map(previous.states).set(id, state), active: previous.active && order.length > 0 };
    });
  }, []);

  const deactivate = useCallback(() => {
    set(previous => previous.active ? { ...previous, active: false } : previous);
  }, []);

  const cycle = useCallback((reverse = false) => {
    set(previous => {
      if (!previous.order.length) return previous;
      const order = previous.order.slice();
      if (reverse) order.unshift(order.pop()!);
      else order.push(order.shift()!);
      return { ...previous, order, active: true };
    });
  }, []);

  const front = order.at(0);
  return {
    order: order as readonly ID[],
    states: states as ReadonlyMap<ID, WindowVisibility>,
    front,
    active: active ? front : undefined,
    show, dismiss, deactivate, cycle, reset,
  };
}
