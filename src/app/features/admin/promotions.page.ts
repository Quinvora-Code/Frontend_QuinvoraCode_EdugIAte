import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { PeopleService } from '../../core/api/people.service';
import { AcademicYearResponse, SectionResponse } from '../../core/models/academic.models';
import { PromotionPreviewResponse, PromotionResultResponse } from '../../core/models/people.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';

@Component({
  selector: 'app-promotions-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, EmptyState, FormsModule, DecimalPipe],
  template: `
    <app-page-header
      title="Promocion de salones"
      subtitle="Promueve a todo un salon al siguiente grado sin editar alumno por alumno"
    />

    <section class="card card-pad mb-5">
      <div class="grid gap-4 lg:grid-cols-3">
        <div>
          <label class="field-label" for="sourceSection">Salon de origen</label>
          <select
            id="sourceSection"
            class="field-control"
            [(ngModel)]="sourceSectionId"
            (ngModelChange)="preview.set(null)"
          >
            <option [ngValue]="null">Selecciona un salon</option>
            @for (section of sourceSections(); track section.id) {
              <option [ngValue]="section.id">
                {{ section.displayName }} · {{ section.year }} ({{ section.enrolledCount }} alumnos)
              </option>
            }
          </select>
        </div>
        <div>
          <label class="field-label" for="targetYear">Anio academico destino</label>
          <select
            id="targetYear"
            class="field-control"
            [(ngModel)]="targetYearId"
            (ngModelChange)="onTargetYearChange()"
          >
            <option [ngValue]="null">Selecciona un anio</option>
            @for (year of years(); track year.id) {
              <option [ngValue]="year.id">{{ year.year }}</option>
            }
          </select>
        </div>
        <div class="flex items-end">
          <button
            type="button"
            class="btn btn-primary btn-block py-2.5"
            [class.is-busy]="loadingPreview()"
            [disabled]="loadingPreview()"
            (click)="loadPreview()"
          >
            Ver candidatos
          </button>
        </div>
      </div>
    </section>

    @if (result(); as summary) {
      <section class="card card-pad mb-5 border-mint-600/30 bg-mint-100">
        <div class="flex items-start gap-3">
          <span class="rounded-xl bg-white/70 p-2 text-mint-600">
            <app-icon name="check-circle" [size]="22" />
          </span>
          <div>
            <h2 class="text-base font-semibold text-pine-900">Promocion ejecutada</h2>
            <p class="mt-1 text-sm text-pine-600">
              {{ summary.sourceSectionName }} → {{ summary.targetSectionName }} ·
              <strong>{{ summary.promotedCount }}</strong> promovidos y
              <strong>{{ summary.retainedCount }}</strong> repitentes.
            </p>
            @if (summary.warnings.length) {
              <ul class="mt-2 list-inside list-disc text-xs text-sun-700">
                @for (warning of summary.warnings; track warning) {
                  <li>{{ warning }}</li>
                }
              </ul>
            }
          </div>
        </div>
      </section>
    }

    @if (preview(); as data) {
      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section class="card overflow-hidden">
          <header class="flex items-center justify-between border-b border-pine-100 px-5 py-4">
            <div>
              <h2 class="text-base font-semibold text-pine-900">
                Alumnos de {{ data.sourceSection.displayName }}
              </h2>
              <p class="mt-0.5 text-xs text-pine-400">
                Marca solo a los alumnos que repiten el grado
              </p>
            </div>
            <span class="chip bg-pine-50 text-pine-500">
              {{ data.candidates.length }} alumnos
            </span>
          </header>

          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th class="w-24">Repite</th>
                  <th>Alumno</th>
                  <th>Asistencia</th>
                  <th>Promedio</th>
                </tr>
              </thead>
              <tbody>
                @for (candidate of data.candidates; track candidate.studentId) {
                  <tr>
                    <td>
                      <label class="flex items-center gap-2">
                        <input
                          type="checkbox"
                          class="h-4 w-4 accent-blush-600"
                          [checked]="retained().includes(candidate.studentId)"
                          (change)="toggleRetained(candidate.studentId)"
                        />
                        <span class="text-xs text-pine-400">
                          {{ retained().includes(candidate.studentId) ? 'Repite' : 'Promueve' }}
                        </span>
                      </label>
                    </td>
                    <td class="whitespace-nowrap">
                      <p class="font-medium text-pine-800">{{ candidate.fullName }}</p>
                      <p class="text-xs text-pine-400">{{ candidate.studentCode }}</p>
                    </td>
                    <td class="text-sm">
                      {{ candidate.attendanceRate !== undefined ? candidate.attendanceRate + '%' : '-' }}
                    </td>
                    <td class="text-sm">
                      {{ candidate.averageScore !== undefined ? (candidate.averageScore | number: '1.1-2') : '-' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <aside class="card card-pad h-fit space-y-4">
          <div>
            <label class="field-label" for="targetSection">Salon destino (promovidos)</label>
            <select id="targetSection" class="field-control" [(ngModel)]="targetSectionId">
              <option [ngValue]="null">Selecciona un salon</option>
              @for (section of targetSections(); track section.id) {
                <option [ngValue]="section.id">
                  {{ section.displayName }} ({{ section.enrolledCount }}/{{ section.capacity }})
                </option>
              }
            </select>
            @if (data.suggestedTargetSections.length) {
              <p class="mt-1.5 text-xs text-pine-400">
                Sugerido: {{ data.suggestedTargetSections[0].displayName }}
              </p>
            }
          </div>

          @if (retained().length) {
            <div>
              <label class="field-label" for="retainedSection">Salon para repitentes</label>
              <select id="retainedSection" class="field-control" [(ngModel)]="retainedSectionId">
                <option [ngValue]="null">Mismo grado del anio destino</option>
                @for (section of targetYearSections(); track section.id) {
                  <option [ngValue]="section.id">{{ section.displayName }}</option>
                }
              </select>
            </div>
          }

          <div>
            <label class="field-label" for="notes">Notas</label>
            <textarea id="notes" rows="2" class="field-control" [(ngModel)]="notes"></textarea>
          </div>

          <div class="rounded-xl bg-pine-50 px-4 py-3 text-sm">
            <p class="flex justify-between">
              <span class="text-pine-500">Promueven</span>
              <strong class="text-pine-900">
                {{ data.candidates.length - retained().length }}
              </strong>
            </p>
            <p class="mt-1 flex justify-between">
              <span class="text-pine-500">Repiten</span>
              <strong class="text-blush-700">{{ retained().length }}</strong>
            </p>
          </div>

          <button
            type="button"
            class="btn btn-primary btn-block py-2.5"
            [class.is-busy]="executing()"
            [disabled]="executing()"
            (click)="execute()"
          >
            Ejecutar promocion
          </button>
        </aside>
      </div>
    } @else if (!loadingPreview()) {
      <div class="card">
        <app-empty-state
          icon="arrow-up"
          title="Selecciona el salon y el anio destino"
          description="Veras la lista de alumnos con su asistencia y promedio para decidir quien promueve."
        />
      </div>
    }
  `,
})
export class PromotionsPage implements OnInit {
  private readonly people = inject(PeopleService);
  private readonly academic = inject(AcademicService);
  private readonly alerts = inject(AlertsService);

  protected readonly loadingPreview = signal(false);
  protected readonly executing = signal(false);
  protected readonly years = signal<AcademicYearResponse[]>([]);
  protected readonly sourceSections = signal<SectionResponse[]>([]);
  protected readonly targetYearSections = signal<SectionResponse[]>([]);
  protected readonly preview = signal<PromotionPreviewResponse | null>(null);
  protected readonly result = signal<PromotionResultResponse | null>(null);
  protected readonly retained = signal<number[]>([]);

  protected sourceSectionId: number | null = null;
  protected targetYearId: number | null = null;
  protected targetSectionId: number | null = null;
  protected retainedSectionId: number | null = null;
  protected notes = '';

  protected readonly targetSections = computed(() => {
    const suggested = this.preview()?.suggestedTargetSections ?? [];
    return suggested.length ? suggested : this.targetYearSections();
  });

  ngOnInit(): void {
    this.academic.academicYears().subscribe({
      next: (years) => {
        this.years.set(years);
        const active = years.find((year) => year.status === 'ACTIVE');
        if (active) {
          this.academic.sections(active.id, true).subscribe({
            next: (sections) => this.sourceSections.set(sections),
          });
        }
      },
    });
  }

  protected onTargetYearChange(): void {
    this.preview.set(null);
    this.targetSectionId = null;
    this.retainedSectionId = null;
    if (!this.targetYearId) {
      this.targetYearSections.set([]);
      return;
    }
    this.academic.sections(this.targetYearId, true).subscribe({
      next: (sections) => this.targetYearSections.set(sections),
    });
  }

  protected loadPreview(): void {
    if (!this.sourceSectionId || !this.targetYearId) {
      return;
    }
    this.loadingPreview.set(true);
    this.result.set(null);
    this.people.promotionPreview(this.sourceSectionId, this.targetYearId).subscribe({
      next: (response) => {
        this.preview.set(response);
        this.retained.set([]);
        this.targetSectionId = response.suggestedTargetSections[0]?.id ?? null;
        this.loadingPreview.set(false);
      },
      error: () => this.loadingPreview.set(false),
    });
  }

  protected toggleRetained(studentId: number): void {
    this.retained.update((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId],
    );
  }

  protected async execute(): Promise<void> {
    if (!this.sourceSectionId || !this.targetSectionId || this.executing()) {
      await this.alerts.warning('Faltan datos', 'Selecciona el salon destino antes de ejecutar.');
      return;
    }
    const total = this.preview()?.candidates.length ?? 0;
    const retained = this.retained().length;
    const request = {
      sourceSectionId: this.sourceSectionId,
      targetSectionId: this.targetSectionId,
      retainedStudentIds: this.retained(),
      retainedSectionId: this.retainedSectionId,
      notes: this.notes || null,
    };
    const response = await this.alerts.run({
      title: 'Ejecutar promocion',
      text: `${total - retained} alumno(s) seran promovidos y ${retained} repetiran el grado. Esta accion no se puede deshacer.`,
      confirmText: 'Si, ejecutar',
      tone: 'warning',
      action: () => this.people.promote(request),
      successTitle: 'Promocion ejecutada',
      successText: (value) => `${value.promotedCount} promovidos · ${value.retainedCount} repitentes`,
      persistentSuccess: true,
      busy: this.executing,
    });
    if (response) {
      this.result.set(response);
      this.preview.set(null);
    }
  }


}
