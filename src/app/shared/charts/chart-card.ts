import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { Icon } from '../ui/icon';

export interface ChartTable {
  columns: string[];
  rows: (string | number)[][];
}

@Component({
  selector: 'app-chart-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'block' },
  template: `
    <section class="card card-interactive flex h-full flex-col">
      <header class="flex items-start justify-between gap-3 px-5 pt-4">
        <div class="min-w-0">
          <h2 class="text-sm font-semibold text-pine-900">{{ title() }}</h2>
          @if (subtitle()) {
            <p class="mt-0.5 text-xs text-pine-400">{{ subtitle() }}</p>
          }
        </div>
        <div class="flex shrink-0 items-center gap-1">
          <ng-content select="[cardActions]" />
          @if (table() && !empty()) {
            <button
              type="button"
              class="btn-icon"
              [attr.aria-pressed]="showTable()"
              [title]="showTable() ? 'Ver grafico' : 'Ver tabla'"
              (click)="showTable.set(!showTable())"
            >
              <app-icon [name]="showTable() ? 'bar-chart' : 'list'" [size]="16" />
            </button>
          }
        </div>
      </header>

      <div class="flex-1 px-3 pb-3 pt-1 sm:px-4">
        @if (empty()) {
          <div class="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center">
            <span class="float-soft rounded-xl bg-pine-50 p-2.5 text-pine-300">
              <app-icon name="bar-chart" [size]="20" />
            </span>
            <p class="text-xs text-pine-400">{{ emptyLabel() }}</p>
          </div>
        } @else {
          <div [class.hidden]="showTable()">
            <ng-content />
          </div>
          @if (showTable() && table(); as data) {
            <div class="enter-fade max-h-72 overflow-auto">
              <table class="data-table">
                <thead>
                  <tr>
                    @for (column of data.columns; track column) {
                      <th>{{ column }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of data.rows; track $index) {
                    <tr>
                      @for (cell of row; track $index) {
                        <td>{{ cell }}</td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      </div>
    </section>
  `,
})
export class ChartCard {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly table = input<ChartTable | null>(null);
  readonly empty = input(false);
  readonly emptyLabel = input('Aun no hay datos suficientes');

  protected readonly showTable = signal(false);
}
