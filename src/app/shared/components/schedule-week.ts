import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ScheduleSlotResponse, WeeklyScheduleResponse } from '../../core/models/academic.models';
import { EmptyState } from '../ui/empty-state';

const TONES = [
  'bg-lilac-100 text-lilac-700 border-lilac-200',
  'bg-lime-100 text-lime-700 border-lime-200',
  'bg-blush-100 text-blush-700 border-blush-200',
  'bg-steel-100 text-steel-700 border-steel-200',
  'bg-sun-100 text-sun-700 border-sun-200',
];

@Component({
  selector: 'app-schedule-week',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyState],
  template: `
    @if (hasSlots()) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        @for (day of schedule().days; track day.dayOfWeek) {
          <section class="card overflow-hidden">
            <header class="border-b border-navy-50 bg-navy-50/60 px-4 py-2.5">
              <h3 class="text-sm font-semibold text-navy-700">{{ day.label }}</h3>
            </header>
            <div class="space-y-2 p-3">
              @for (slot of day.slots; track slot.id) {
                <article class="rounded-xl border px-3 py-2.5" [class]="toneFor(slot)">
                  <p class="text-[11px] font-semibold opacity-70">
                    {{ slot.startTime }} - {{ slot.endTime }}
                  </p>
                  <p class="mt-0.5 text-sm font-semibold leading-snug">{{ slot.courseName }}</p>
                  <p class="mt-0.5 text-xs opacity-80">
                    {{ showTeacher() ? slot.teacherName : slot.sectionName }}
                  </p>
                  @if (slot.room || slot.floor) {
                    <p class="mt-1 text-[11px] opacity-70">
                      {{ slot.room }}{{ slot.room && slot.floor ? ' · ' : '' }}{{ slot.floor }}
                    </p>
                  }
                </article>
              } @empty {
                <p class="px-1 py-6 text-center text-xs text-navy-300">Sin clases</p>
              }
            </div>
          </section>
        }
      </div>
    } @else {
      <div class="card">
        <app-empty-state
          icon="calendar"
          title="Horario no configurado"
          description="Aun no se registran bloques horarios para este periodo."
        />
      </div>
    }
  `,
})
export class ScheduleWeek {
  readonly schedule = input.required<WeeklyScheduleResponse>();
  readonly showTeacher = input(true);

  protected readonly hasSlots = computed(() =>
    this.schedule().days.some((day) => day.slots.length > 0),
  );

  protected toneFor(slot: ScheduleSlotResponse): string {
    return TONES[slot.courseId % TONES.length];
  }
}
