'use client'

import { useState } from 'react'
import { formatCurrency } from '@/utils/currency'
import { formatDate } from '@/utils/date'
import type { Transaction, RecurringTransaction } from '@/types'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface CalendarClientProps {
  transactions: Transaction[]
  recurring: RecurringTransaction[]
}

interface DayEvent {
  type: 'income' | 'expense' | 'recurring'
  description: string
  amount: number
  icon?: string
}

export default function CalendarClient({ transactions, recurring }: CalendarClientProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDay, setSelectedDay] = useState<number | null>(null)

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = new Date()

  // Build events map
  const eventsByDay: Record<number, DayEvent[]> = {}

  transactions.forEach(tx => {
    const date = new Date(tx.date + 'T00:00:00')
    if (date.getMonth() === month && date.getFullYear() === year) {
      const day = date.getDate()
      if (!eventsByDay[day]) eventsByDay[day] = []
      eventsByDay[day].push({
        type: tx.type as any,
        description: tx.description,
        amount: tx.amount,
        icon: tx.category?.icon,
      })
    }
  })

  recurring.forEach(r => {
    if (r.due_day) {
      const day = r.due_day
      if (day <= daysInMonth) {
        if (!eventsByDay[day]) eventsByDay[day] = []
        eventsByDay[day].push({
          type: 'recurring',
          description: r.name,
          amount: r.amount,
          icon: r.category?.icon,
        })
      }
    }
  })

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const monthName = currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

  const selectedEvents = selectedDay ? eventsByDay[selectedDay] || [] : []

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="glass-card p-4 flex items-center justify-between">
        <button onClick={prevMonth} className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10 transition-all">
          <ChevronLeft size={20} />
        </button>
        <h2 className="text-base font-semibold text-white capitalize">{monthName}</h2>
        <button onClick={nextMonth} className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5a5a7a] hover:text-white hover:bg-white/10 transition-all">
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Calendar grid */}
      <div className="glass-card p-4">
        {/* Week days header */}
        <div className="grid grid-cols-7 mb-2">
          {weekDays.map(d => (
            <div key={d} className="text-center text-xs font-medium text-[#5a5a7a] py-2">{d}</div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells for first week offset */}
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}

          {/* Day cells */}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
            const events = eventsByDay[day] || []
            const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year
            const isSelected = selectedDay === day
            const hasIncome = events.some(e => e.type === 'income')
            const hasExpense = events.some(e => e.type === 'expense')
            const hasRecurring = events.some(e => e.type === 'recurring')

            return (
              <button
                key={day}
                onClick={() => setSelectedDay(isSelected ? null : day)}
                className={`relative flex flex-col items-center p-1.5 rounded-xl min-h-[52px] transition-all ${
                  isSelected ? 'bg-indigo-600/30 border border-indigo-500/40' :
                  isToday ? 'bg-indigo-500/10 border border-indigo-500/20' :
                  events.length > 0 ? 'hover:bg-white/5' : 'hover:bg-white/5'
                }`}
              >
                <span className={`text-xs font-medium mb-1 ${isToday ? 'text-indigo-400 font-bold' : 'text-[#b0b0c8]'}`}>{day}</span>

                {/* Event dots */}
                {events.length > 0 && (
                  <div className="flex gap-0.5 flex-wrap justify-center">
                    {hasIncome && <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                    {hasExpense && <div className="w-1.5 h-1.5 rounded-full bg-red-400" />}
                    {hasRecurring && <div className="w-1.5 h-1.5 rounded-full bg-orange-400" />}
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-[rgba(255,255,255,0.06)]">
          <div className="flex items-center gap-1.5 text-xs text-[#5a5a7a]"><div className="w-2 h-2 rounded-full bg-emerald-400" />Receita</div>
          <div className="flex items-center gap-1.5 text-xs text-[#5a5a7a]"><div className="w-2 h-2 rounded-full bg-red-400" />Despesa</div>
          <div className="flex items-center gap-1.5 text-xs text-[#5a5a7a]"><div className="w-2 h-2 rounded-full bg-orange-400" />Recorrente</div>
        </div>
      </div>

      {/* Selected day events */}
      {selectedDay && (
        <div className="glass-card p-4 animate-fade-in">
          <h3 className="text-sm font-semibold text-white mb-3">
            Dia {selectedDay}/{String(month + 1).padStart(2, '0')}/{year}
          </h3>
          {selectedEvents.length === 0 ? (
            <p className="text-sm text-[#5a5a7a]">Nenhum evento neste dia</p>
          ) : (
            <div className="space-y-2">
              {selectedEvents.map((ev, i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${ev.type === 'income' ? 'bg-emerald-400' : ev.type === 'recurring' ? 'bg-orange-400' : 'bg-red-400'}`} />
                    <span className="text-sm text-[#b0b0c8]">{ev.icon} {ev.description}</span>
                  </div>
                  <span className={`text-sm font-semibold flex-shrink-0 ${ev.type === 'income' ? 'text-emerald-400' : ev.type === 'recurring' ? 'text-orange-400' : 'text-red-400'}`}>
                    {ev.type === 'income' ? '+' : '-'}{formatCurrency(ev.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
