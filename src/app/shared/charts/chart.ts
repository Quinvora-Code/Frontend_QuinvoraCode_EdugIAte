import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { prefersReducedMotion } from '../../core/ui/motion';

type EChartsCore = typeof import('echarts/core');
type EChartsInstance = ReturnType<EChartsCore['init']>;

let echartsModule: Promise<EChartsCore> | null = null;

const loadEcharts = (): Promise<EChartsCore> => {
  echartsModule ??= Promise.all([
    import('echarts/core'),
    import('echarts/charts'),
    import('echarts/components'),
    import('echarts/renderers'),
  ]).then(([core, charts, components, renderers]) => {
    core.use([
      charts.LineChart,
      charts.BarChart,
      charts.PieChart,
      charts.ScatterChart,
      charts.EffectScatterChart,
      components.GridComponent,
      components.TooltipComponent,
      components.LegendComponent,
      components.MarkLineComponent,
      components.GraphicComponent,
      renderers.SVGRenderer,
    ]);
    return core;
  });
  return echartsModule;
};

const CYCLE_INTERVAL = 2600;

@Component({
  selector: 'app-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #host
      class="w-full transition-opacity duration-300"
      [style.height.px]="height()"
      role="img"
      [attr.aria-label]="label()"
    ></div>
  `,
})
export class Chart {
  readonly option = input.required<Record<string, unknown>>();
  readonly height = input(260);
  readonly label = input('');
  readonly cycle = input(false);

  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  private readonly destroyRef = inject(DestroyRef);

  private chart: EChartsInstance | null = null;
  private observer: ResizeObserver | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private highlighted = -1;
  private hovering = false;

  constructor() {
    afterNextRender(() => {
      void this.init();
    });

    effect(() => {
      const option = this.option();
      if (this.chart) {
        this.render(option);
      }
    });

    this.destroyRef.onDestroy(() => this.teardown());
  }

  private async init(): Promise<void> {
    const echarts = await loadEcharts();
    const element = this.host().nativeElement;
    this.chart = echarts.init(element, null, { renderer: 'svg' });

    this.chart.on('mouseover', () => {
      this.hovering = true;
      this.clearHighlight();
    });
    this.chart.on('globalout', () => {
      this.hovering = false;
    });

    this.observer = new ResizeObserver(() => this.chart?.resize());
    this.observer.observe(element);

    this.render(this.option());
  }

  private render(option: Record<string, unknown>): void {
    if (!this.chart) {
      return;
    }
    this.chart.setOption(option, { notMerge: true, lazyUpdate: true });
    this.restartCycle(option);
  }

  private restartCycle(option: Record<string, unknown>): void {
    this.stopCycle();
    if (!this.cycle() || prefersReducedMotion()) {
      return;
    }
    const length = this.dataLength(option);
    if (length < 2) {
      return;
    }
    this.timer = setInterval(() => {
      if (this.hovering || !this.chart || document.hidden) {
        return;
      }
      this.clearHighlight();
      this.highlighted = (this.highlighted + 1) % length;
      this.chart.dispatchAction({ type: 'highlight', dataIndex: this.highlighted });
    }, CYCLE_INTERVAL);
  }

  private clearHighlight(): void {
    if (this.chart && this.highlighted >= 0) {
      this.chart.dispatchAction({ type: 'downplay', dataIndex: this.highlighted });
    }
  }

  private dataLength(option: Record<string, unknown>): number {
    const series = option['series'];
    if (!Array.isArray(series) || !series.length) {
      return 0;
    }
    const data = (series[0] as { data?: unknown[] }).data;
    return Array.isArray(data) ? data.length : 0;
  }

  private stopCycle(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private teardown(): void {
    this.stopCycle();
    this.observer?.disconnect();
    this.chart?.dispose();
    this.chart = null;
  }
}
