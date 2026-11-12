import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { todayISO } from '@/lib/ui'

export type EntryType = 'expense' | 'income'

interface UiState {
  showSheet: boolean
  toast: string | null
  draft: { type: EntryType; amount: string; category: string; note: string; date: string }
}

const initial = (type: EntryType = 'expense'): UiState['draft'] => ({
  type, amount: '', category: type === 'expense' ? 'Food' : 'Salary', note: '', date: todayISO(),
})

const initialState: UiState = { showSheet: false, toast: null, draft: initial() }

const ui = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openSheet: s => { s.showSheet = true },
    closeSheet: s => { s.showSheet = false },
    startEntry: (s, a: PayloadAction<EntryType>) => { s.showSheet = false; s.draft = initial(a.payload) },
    updateDraft: (s, a: PayloadAction<Partial<UiState['draft']>>) => { Object.assign(s.draft, a.payload) },
    appendAmount: (s, a: PayloadAction<string>) => {
      const next = (s.draft.amount + a.payload).replace(/^0+/, '')
      if (next.length <= 10) s.draft.amount = next
    },
    backspaceAmount: s => { s.draft.amount = s.draft.amount.slice(0, -1) },
    resetDraft: s => { s.draft = initial(s.draft.type) },
    setToast: (s, a: PayloadAction<string>) => { s.toast = a.payload },
    clearToast: s => { s.toast = null },
  },
})

export const actions = ui.actions
export default ui.reducer
