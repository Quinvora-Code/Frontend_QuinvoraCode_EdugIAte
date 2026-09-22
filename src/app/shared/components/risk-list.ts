import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RiskLevel, StudentPerformanceResponse } from '../../core/models/dashboard.models';
import { EmptyState } from '../ui/empty-state';
import { Icon } from '../ui/icon';

const RISK: Record<RiskLevel, { label: string; chip: string; icon: string }> = {
  HIGH: { label: 'En riesgo', chip: 'bg-blush-100 text-blush-700', icon: 'alert-circle' },
  MEDIUM: { label: 'En observacion', chip: 'bg-sun-100 text-sun-700', icon: 'alert-triangle' },
  LOW: { label: 'Sin riesgo', chip: 'bg-mint-100 text-mint-600', icon: 'check-circle' },
};

@Component({
  selector: 'app-risk-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, EmptyState, DecimalPipe],
  template: `
    @if (students().length) {
      <div class="overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>Alumno</th>
              @if (showSection()) {
                <th>Salon</th>
              }
              <th>Asistencia</th>
              <th>Promedio</th>
              <th>Entregas</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            @for (student of students(); track student.studentId) {
              <tr>
                <td class="min-w-56">
                  <p class="whitespace-nowrap font-medium text-navy-800">{{ student.name }}</p>
                  <p class="max-w-xs text-xs leading-snug text-navy-400">{{ student.reasons.join(' · ') }}</p>
                </td>
                @if (showSection()) {
                  <td class="whitespace-nowrap text-sm">{{ student.section }}</td>
                }
                <td class="text-sm">
                  {{ student.attendanceRate !== undefined && student.attendanceRate !== null ? (student.attendanceRate | number: '1.0-1') + '%' : '-' }}
                </td>
                <td class="text-sm font-semibold text-navy-900">
                  {{ student.averageScore !== undefined && student.averageScore !== null ? (student.averageScore | number: '1.1-1') : '-' }}
                </td>
                <td class="text-sm">
                  {{ student.assigned ? student.delivered + '/' + student.assigned : '-' }}
                </td>
                <td>
                  <span class="chip whitespace-nowrap" [class]="riskOf(student).chip">
                    <app-icon [name]="riskOf(student).icon" [size]="13" />
                    {{ riskOf(student).label }}
                  </span>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <app-empty-state
        icon="check-circle"
        title="Ningun alumno en riesgo"
        description="Asistencia, promedios y entregas estan dentro de lo esperado."
      />
    }
  `,
})
export class RiskList {
  readonly students = input.required<StudentPerformanceResponse[]>();
  readonly showSection = input(true);

  protected riskOf(student: StudentPerformanceResponse) {
    return RISK[student.riskLevel];
  }
}

export const RISK_LABELS = RISK;
