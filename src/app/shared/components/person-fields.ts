import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DOCUMENT_TYPES, GENDERS } from '../labels';

@Component({
  selector: 'app-person-fields',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <div [formGroup]="group()" class="space-y-4">
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="field-label" for="documentType">Tipo de documento</label>
          <select id="documentType" class="field-control" formControlName="documentType">
            @for (option of documentTypes; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </div>
        <div>
          <label class="field-label" for="documentNumber">Numero de documento</label>
          <input
            id="documentNumber"
            type="text"
            class="field-control"
            formControlName="documentNumber"
          />
          @if (invalid('documentNumber')) {
            <span class="field-error">Ingresa un documento valido</span>
          }
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="field-label" for="firstName">Nombres</label>
          <input id="firstName" type="text" class="field-control" formControlName="firstName" />
          @if (invalid('firstName')) {
            <span class="field-error">Obligatorio</span>
          }
        </div>
        <div>
          <label class="field-label" for="paternalSurname">Apellido paterno</label>
          <input
            id="paternalSurname"
            type="text"
            class="field-control"
            formControlName="paternalSurname"
          />
          @if (invalid('paternalSurname')) {
            <span class="field-error">Obligatorio</span>
          }
        </div>
        <div>
          <label class="field-label" for="maternalSurname">Apellido materno</label>
          <input
            id="maternalSurname"
            type="text"
            class="field-control"
            formControlName="maternalSurname"
          />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="field-label" for="birthDate">Fecha de nacimiento</label>
          <input id="birthDate" type="date" class="field-control" formControlName="birthDate" />
        </div>
        <div>
          <label class="field-label" for="gender">Genero</label>
          <select id="gender" class="field-control" formControlName="gender">
            <option value="">Sin especificar</option>
            @for (option of genders; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </div>
        <div>
          <label class="field-label" for="phone">Telefono</label>
          <input id="phone" type="tel" class="field-control" formControlName="phone" />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="field-label" for="email">Correo</label>
          <input id="email" type="email" class="field-control" formControlName="email" />
        </div>
        <div>
          <label class="field-label" for="address">Direccion</label>
          <input id="address" type="text" class="field-control" formControlName="address" />
        </div>
      </div>
    </div>
  `,
})
export class PersonFields {
  readonly group = input.required<FormGroup>();

  protected readonly documentTypes = DOCUMENT_TYPES;
  protected readonly genders = GENDERS;

  protected invalid(control: string): boolean {
    const field = this.group().get(control);
    return !!field && field.invalid && (field.dirty || field.touched);
  }
}
