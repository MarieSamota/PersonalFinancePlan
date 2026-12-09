import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { useAuth } from './AuthContext.jsx'
import { loadEncryptedItem, saveEncryptedItem } from '../utils/cryptoStorage.js'
import { initialPlanState, PLAN_ACTIONS, planReducer } from './planReducer.js'

const PlanStateContext = createContext(null)
const PlanDispatchContext = createContext(null)

export function PlanProvider({ children }) {
  const { user, cryptoKey } = useAuth()
  const [state, dispatch] = useReducer(planReducer, initialPlanState)

  useEffect(() => {
    if (!user || !cryptoKey) {
      dispatch({ type: PLAN_ACTIONS.RESET_MEMORY })
      return
    }
    let active = true
    loadEncryptedItem(`fp_favorites_${user}`, cryptoKey).then((result) => {
      if (!active) {
        return
      }
      if (result.error) {
        dispatch({ type: PLAN_ACTIONS.HYDRATE_ERROR })
        return
      }
      dispatch({
        type: PLAN_ACTIONS.HYDRATE,
        payload: result.found && Array.isArray(result.value) ? result.value : [],
      })
    })
    return () => {
      active = false
    }
  }, [user, cryptoKey])

  useEffect(() => {
    if (!user || !cryptoKey || !state.hydrated || !state.shouldSave) {
      return
    }
    saveEncryptedItem(`fp_favorites_${user}`, cryptoKey, state.items)
  }, [user, cryptoKey, state.items, state.hydrated, state.shouldSave])

  const stateValue = useMemo(
    () => ({
      items: state.items,
      hydrated: state.hydrated,
      planIntegrityError: state.integrityError,
    }),
    [state.items, state.hydrated, state.integrityError],
  )

  return (
    <PlanDispatchContext.Provider value={dispatch}>
      <PlanStateContext.Provider value={stateValue}>{children}</PlanStateContext.Provider>
    </PlanDispatchContext.Provider>
  )
}

export function usePlanState() {
  const context = useContext(PlanStateContext)
  if (!context) {
    throw new Error('usePlanState must be used within PlanProvider')
  }
  return context
}

export function usePlanDispatch() {
  const context = useContext(PlanDispatchContext)
  if (!context) {
    throw new Error('usePlanDispatch must be used within PlanProvider')
  }
  return context
}
