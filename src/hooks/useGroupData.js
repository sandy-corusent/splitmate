import { useCallback, useMemo, useState } from 'react'
import { getExpensesForGroup, getGroupById } from '../data/storage.js'
import { computeGroupBalances } from '../utils/balances.js'

/** Loads a group + its live expenses and derives balances. Call reload() after writes. */
export default function useGroupData(groupId) {
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => setVersion((v) => v + 1), [])

  const data = useMemo(() => {
    const group = getGroupById(groupId)
    if (!group) return { group: null, expenses: [], net: {}, settlements: [] }
    const expenses = getExpensesForGroup(groupId)
    return { group, expenses, ...computeGroupBalances(group, expenses) }
  }, [groupId, version]) // eslint-disable-line react-hooks/exhaustive-deps

  return { ...data, reload }
}
