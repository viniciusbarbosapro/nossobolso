import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Household, ViewFilter } from '../types/finance';
import { formatYearMonthLabel, getMemberName, getPartnerUid, shiftYearMonth } from '../utils/finance';

interface MonthToolbarProps {
  yearMonth: string;
  onChangeMonth: (next: string) => void;
  viewFilter?: ViewFilter;
  onChangeFilter?: (next: ViewFilter) => void;
  household: Household;
  myUid: string;
}

export const MonthToolbar: React.FC<MonthToolbarProps> = ({
  yearMonth,
  onChangeMonth,
  viewFilter,
  onChangeFilter,
  household,
  myUid,
}) => {
  const partnerUid = getPartnerUid(household, myUid);
  const partnerLabel = partnerUid ? getMemberName(household, partnerUid, myUid) : 'Parceiro(a)';

  const filters: { id: ViewFilter; label: string }[] = [
    { id: 'ALL', label: 'Casal' },
    { id: 'SHARED', label: 'Juntos' },
    { id: 'MINE', label: 'Meus' },
    { id: 'PARTNER', label: partnerLabel },
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="inline-flex items-center justify-between sm:justify-start gap-1 rounded-lg border border-[#DFE3E8] bg-white p-1 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => onChangeMonth(shiftYearMonth(yearMonth, -1))}
          aria-label="Mês anterior"
          className="p-1.5 rounded-md text-[#4C5663] hover:bg-[#ECEFF3] hover:text-[#0F1722] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="min-w-[144px] text-center text-[0.875rem] font-semibold text-[#0F1722] whitespace-nowrap">
          {formatYearMonthLabel(yearMonth)}
        </span>
        <button
          type="button"
          onClick={() => onChangeMonth(shiftYearMonth(yearMonth, 1))}
          aria-label="Próximo mês"
          className="p-1.5 rounded-md text-[#4C5663] hover:bg-[#ECEFF3] hover:text-[#0F1722] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {viewFilter && onChangeFilter && (
        <div
          className="inline-flex items-center p-1 rounded-lg bg-[#ECEFF3] overflow-x-auto scrollbar-thin"
          role="group"
          aria-label="Filtrar visão"
        >
          {filters.map((f) => {
            const active = viewFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeFilter(f.id)}
                className={`px-3 py-1.5 text-[0.8125rem] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F1722] font-semibold shadow-[0_1px_2px_rgb(15_23_34_/_0.08)]'
                    : 'text-[#4C5663] font-medium hover:text-[#0F1722]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
