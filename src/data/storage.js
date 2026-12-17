// ---------------------------------------------------------------------------
// Splitmate data layer.
//
// This is the ONLY module in the app that reads or writes localStorage.
// Everything else goes through the functions exported here, so swapping this
// file for a Supabase-backed implementation later should not touch the UI.
//
// Money is always stored as integer cents to avoid floating point drift.
// ---------------------------------------------------------------------------

const PREFIX = 'splitmate:v1:'
const KEYS = {
  users: 'users',
  groups: 'groups',
  expenses: 'expenses',
  session: 'session',
}

const SEED_USERS = [
  { name: 'Sandy', email: 'sandy@test.com', password: 'password' },
  { name: 'Bob', email: 'bob@test.com', password: 'password' },
  { name: 'Rahul', email: 'rahul@test.com', password: 'password' },
  { name: 'Eva', email: 'eva@test.com', password: 'password' },
]

// --- low-level helpers -----------------------------------------------------

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

function write(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value))
}

function remove(key) {
  localStorage.removeItem(PREFIX + key)
}

function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase()
}

const now = () => new Date().toISOString()

// --- init ------------------------------------------------------------------

/** Seeds the test accounts on first load. Safe to call repeatedly. */
export function initStorage() {
  const users = read(KEYS.users, null)
  if (users === null) {
    write(
      KEYS.users,
      SEED_USERS.map((u) => ({ id: newId(), ...u, createdAt: now() })),
    )
  }
  if (read(KEYS.groups, null) === null) write(KEYS.groups, [])
  if (read(KEYS.expenses, null) === null) write(KEYS.expenses, [])
}

// --- users -----------------------------------------------------------------

export function getUserById(id) {
  return read(KEYS.users, []).find((u) => u.id === id) ?? null
}

export function getUserByEmail(email) {
  const e = normalizeEmail(email)
  return read(KEYS.users, []).find((u) => u.email === e) ?? null
}

/**
 * Creates a user and activates any pending group memberships that were
 * created for their email before they registered.
 */
export function createUser({ name, email, password }) {
  const users = read(KEYS.users, [])
  const e = normalizeEmail(email)
  if (users.some((u) => u.email === e)) {
    throw new Error('An account with that email already exists')
  }
  const user = { id: newId(), name: name.trim(), email: e, password, createdAt: now() }
  write(KEYS.users, [...users, user])

  const groups = read(KEYS.groups, [])
  let changed = false
  for (const g of groups) {
    for (const m of g.members) {
      if (!m.userId && m.email === e) {
        m.userId = user.id
        changed = true
      }
    }
  }
  if (changed) write(KEYS.groups, groups)

  return user
}

// --- session ---------------------------------------------------------------

export function getSessionUserId() {
  return read(KEYS.session, null)?.userId ?? null
}

export function setSessionUserId(userId) {
  write(KEYS.session, { userId, createdAt: now() })
}

export function clearSession() {
  remove(KEYS.session)
}

// --- groups ----------------------------------------------------------------

/** Attaches display name + active/pending status to each member. */
function hydrateGroup(group) {
  const users = read(KEYS.users, [])
  return {
    ...group,
    members: group.members.map((m) => {
      const user = m.userId ? users.find((u) => u.id === m.userId) : null
      return {
        ...m,
        name: user?.name ?? m.email,
        status: user ? 'active' : 'pending',
      }
    }),
  }
}

/** Groups where the user is an active member, newest first. */
export function getGroupsForUser(userId) {
  return read(KEYS.groups, [])
    .filter((g) => g.members.some((m) => m.userId === userId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(hydrateGroup)
}

export function getGroupById(groupId) {
  const group = read(KEYS.groups, []).find((g) => g.id === groupId)
  return group ? hydrateGroup(group) : null
}

/**
 * Creates a group. The creator is always added as the first member.
 * Each email becomes an active member if it belongs to a registered user,
 * otherwise a pending member that activates when they register.
 */
export function createGroup({ name, creatorId, memberEmails = [] }) {
  const creator = getUserById(creatorId)
  if (!creator) throw new Error('Unknown user')

  const seen = new Set([creator.email])
  const members = [{ id: newId(), email: creator.email, userId: creator.id }]
  for (const raw of memberEmails) {
    const email = normalizeEmail(raw)
    if (!email || seen.has(email)) continue
    seen.add(email)
    members.push({ id: newId(), email, userId: getUserByEmail(email)?.id ?? null })
  }

  const group = {
    id: newId(),
    name: name.trim(),
    createdBy: creatorId,
    createdAt: now(),
    members,
  }
  write(KEYS.groups, [...read(KEYS.groups, []), group])
  return hydrateGroup(group)
}

// --- expenses --------------------------------------------------------------

/**
 * Expenses for a group, newest first. Soft-deleted expenses are excluded
 * unless includeDeleted is set.
 */
export function getExpensesForGroup(groupId, { includeDeleted = false } = {}) {
  return read(KEYS.expenses, [])
    .filter((x) => x.groupId === groupId && (includeDeleted || !x.isDeleted))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
}

/**
 * @param {object} input
 * @param {string} input.groupId
 * @param {string} input.description
 * @param {number} input.amountCents   total, integer cents
 * @param {string} input.date          YYYY-MM-DD
 * @param {string} input.paidBy        member id
 * @param {'equal'|'percent'} [input.splitType]
 * @param {{memberId: string, amountCents: number, percentBp?: number}[]} input.splits
 *        amountCents is always the authoritative share; percentBp (basis
 *        points, 10000 = 100%) is kept for display when splitType is 'percent'.
 * @param {string} input.createdBy     user id
 */
export function addExpense({ groupId, description, amountCents, date, paidBy, splitType = 'equal', splits, createdBy }) {
  const expense = {
    id: newId(),
    groupId,
    splitType,
    description: description.trim(),
    amountCents,
    date,
    paidBy,
    splits,
    createdBy,
    createdAt: now(),
    isDeleted: false,
    deletedAt: null,
    deletedBy: null,
  }
  write(KEYS.expenses, [...read(KEYS.expenses, []), expense])
  return expense
}

/** Soft delete: the record is kept, only flagged. */
export function softDeleteExpense(expenseId, deletedBy) {
  const expenses = read(KEYS.expenses, [])
  const x = expenses.find((e) => e.id === expenseId)
  if (!x) return
  x.isDeleted = true
  x.deletedAt = now()
  x.deletedBy = deletedBy
  write(KEYS.expenses, expenses)
}
