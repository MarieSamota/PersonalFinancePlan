export const PLAN_ACTIONS = {
  HYDRATE: 'HYDRATE',
  HYDRATE_ERROR: 'HYDRATE_ERROR',
  RESET_MEMORY: 'RESET_MEMORY',
  ADD_ITEM: 'ADD_ITEM',
  INCREMENT: 'INCREMENT',
  DECREMENT: 'DECREMENT',
  REMOVE_ITEM: 'REMOVE_ITEM',
  CLEAR_PLAN: 'CLEAR_PLAN',
}

export const initialPlanState = {
  items: [],
  hydrated: false,
  integrityError: false,
  shouldSave: false,
}

export function planReducer(state, action) {
  switch (action.type) {
    case PLAN_ACTIONS.HYDRATE:
      return {
        items: Array.isArray(action.payload) ? action.payload : [],
        hydrated: true,
        integrityError: false,
        shouldSave: false,
      }
    case PLAN_ACTIONS.HYDRATE_ERROR:
      return {
        items: [],
        hydrated: true,
        integrityError: true,
        shouldSave: false,
      }
    case PLAN_ACTIONS.RESET_MEMORY:
      return initialPlanState
    case PLAN_ACTIONS.ADD_ITEM: {
      const item = action.payload
      const exists = state.items.some((entry) => entry.id === item.id)
      if (exists) {
        return {
          ...state,
          integrityError: false,
          shouldSave: true,
          items: state.items.map((entry) =>
            entry.id === item.id ? { ...entry, count: entry.count + 1 } : entry,
          ),
        }
      }
      return {
        ...state,
        integrityError: false,
        shouldSave: true,
        items: [...state.items, { ...item, count: 1 }],
      }
    }
    case PLAN_ACTIONS.INCREMENT:
      return {
        ...state,
        integrityError: false,
        shouldSave: true,
        items: state.items.map((entry) =>
          entry.id === action.payload.id ? { ...entry, count: entry.count + 1 } : entry,
        ),
      }
    case PLAN_ACTIONS.DECREMENT:
      return {
        ...state,
        integrityError: false,
        shouldSave: true,
        items: state.items
          .map((entry) =>
            entry.id === action.payload.id ? { ...entry, count: entry.count - 1 } : entry,
          )
          .filter((entry) => entry.count > 0),
      }
    case PLAN_ACTIONS.REMOVE_ITEM:
      return {
        ...state,
        integrityError: false,
        shouldSave: true,
        items: state.items.filter((entry) => entry.id !== action.payload.id),
      }
    case PLAN_ACTIONS.CLEAR_PLAN:
      return {
        ...state,
        integrityError: false,
        shouldSave: true,
        items: [],
      }
    default:
      return state
  }
}

export const addPlanItem = (transaction) => ({
  type: PLAN_ACTIONS.ADD_ITEM,
  payload: {
    id: transaction.id,
    title: transaction.description || transaction.category,
    category: transaction.category,
    amount: Number(transaction.amount),
    type: transaction.type,
  },
})

export const incrementPlanItem = (id) => ({
  type: PLAN_ACTIONS.INCREMENT,
  payload: { id },
})

export const decrementPlanItem = (id) => ({
  type: PLAN_ACTIONS.DECREMENT,
  payload: { id },
})

export const removePlanItem = (id) => ({
  type: PLAN_ACTIONS.REMOVE_ITEM,
  payload: { id },
})

export const clearPlan = () => ({
  type: PLAN_ACTIONS.CLEAR_PLAN,
})
