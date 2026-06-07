import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { GenerativeUiPayload } from '../core/ag-ui.types';

/** Maps a typed generative-UI payload to a rendered card. (features 5 & 7) */
@Component({
  selector: 'app-generative-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (payload().kind) {
      @case ('weather') {
        <div class="card weather">
          <h4>{{ w().city }}</h4>
          <div class="temp">{{ w().tempC }}°C</div>
          <div class="cond">{{ w().condition }}</div>
          <div class="meta">Humidity {{ w().humidity }}% · Wind {{ w().windKph }} kph</div>
        </div>
      }
      @case ('flight') {
        <div class="card flight">
          <h4>{{ f().from }} → {{ f().to }}</h4>
          <div class="row"><span>Flight</span><b>{{ f().flightNo }}</b></div>
          <div class="row"><span>Departs</span><b>{{ f().departs }}</b></div>
          <div class="row"><span>Arrives</span><b>{{ f().arrives }}</b></div>
          <div class="row"><span>Gate</span><b>{{ f().gate }}</b></div>
          <div class="status">{{ f().status }}</div>
        </div>
      }
      @case ('chart') {
        <div class="card chart">
          <h4>{{ c().title }}</h4>
          <div class="bars">
            @for (point of c().series; track point.label) {
              <div class="bar-row">
                <span class="label">{{ point.label }}</span>
                <span class="bar" [style.width.%]="scaled(point.value)"></span>
                <span class="val">{{ point.value }}</span>
              </div>
            }
          </div>
        </div>
      }
    }
  `,
  styles: [
    `
      .card { border: 1px solid var(--border); border-radius: 10px; padding: 0.85rem 1rem; background: var(--surface); max-width: 320px; }
      h4 { margin: 0 0 0.5rem; }
      .weather .temp { font-size: 2rem; font-weight: 700; }
      .weather .cond { opacity: 0.8; }
      .weather .meta { font-size: 0.8rem; opacity: 0.6; margin-top: 0.4rem; }
      .row { display: flex; justify-content: space-between; gap: 1rem; padding: 0.15rem 0; }
      .flight .status { margin-top: 0.5rem; color: var(--ok); font-weight: 600; }
      .bars { display: flex; flex-direction: column; gap: 0.35rem; }
      .bar-row { display: grid; grid-template-columns: 2.5rem 1fr 2rem; align-items: center; gap: 0.5rem; }
      .bar { height: 12px; background: var(--accent); border-radius: 6px; min-width: 2px; }
      .val { text-align: right; font-size: 0.8rem; opacity: 0.7; }
    `,
  ],
})
export class GenerativeView {
  readonly payload = input.required<GenerativeUiPayload>();

  private readonly max = computed(() => {
    const p = this.payload();
    return p.kind === 'chart' ? Math.max(...p.series.map((s) => s.value), 1) : 1;
  });

  // Typed narrowing helpers for the template.
  w = computed(() => this.payload() as Extract<GenerativeUiPayload, { kind: 'weather' }>);
  f = computed(() => this.payload() as Extract<GenerativeUiPayload, { kind: 'flight' }>);
  c = computed(() => this.payload() as Extract<GenerativeUiPayload, { kind: 'chart' }>);

  scaled(value: number): number {
    return Math.round((value / this.max()) * 100);
  }
}
