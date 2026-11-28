import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MenubarComponent } from '../menubar/menubar.component';
import { ProfileComponent } from '../profile/profile.component';
import { ProjectContextService } from '../services/project-context.service';
import { CustomersService, CustomerDto } from '../services/customers.service';
import { CitasService, CitaDto } from '../services/citas.service';
import { HorarioHabitual } from '../services/project.service';

type CalendarView = 'day' | 'week' | 'month' | 'year';

interface CalendarDay {
  date: Date;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  citas: CitaDto[];
}

interface MonthPreview {
  monthIndex: number;
  label: string;
  days: CalendarDay[];
  isCurrentMonth: boolean;
}

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [CommonModule, FormsModule, MenubarComponent, ProfileComponent],
  template: `
    <div class="calendar-page">
      <app-menubar (profileClick)="toggleProfile()"></app-menubar>
      <div class="main-content" #calendarScroll>
        <div class="calendar-header">
          <div class="calendar-header-inner">
            <div class="header-left">
              <h2>{{ viewTitle }}</h2>
              <p class="today-label">Hoy es {{ todayLabel }}</p>
            </div>

            <div class="header-right">
              <div class="view-switch">
                <button type="button" [class.active]="view === 'day'" (click)="setView('day')">Día</button>
                <button type="button" [class.active]="view === 'week'" (click)="setView('week')">Semana</button>
                <button type="button" [class.active]="view === 'month'" (click)="setView('month')">Mes</button>
                <button type="button" [class.active]="view === 'year'" (click)="setView('year')">Año</button>
              </div>

              <div class="header-actions">
                <button class="nav-btn" type="button" (click)="prev()" aria-label="Anterior">
                  <i class="fas fa-chevron-left"></i>
                </button>
                <button class="today-btn" type="button" (click)="goToToday()">Hoy</button>
                <button class="nav-btn" type="button" (click)="next()" aria-label="Siguiente">
                  <i class="fas fa-chevron-right"></i>
                </button>
                <button class="create-btn" type="button" (click)="openCreateModal()">
                  <i class="fas fa-plus"></i>
                  Nueva cita
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="calendar-shell">
          <!-- Vista mes -->
          <div class="calendar-board month-board" *ngIf="view === 'month'">
            <div class="weekday" *ngFor="let day of weekDays">{{ day }}</div>
            <button
              type="button"
              class="day-cell"
              *ngFor="let cell of monthDays"
              [class.outside]="!cell.inCurrentMonth"
              [class.today]="cell.isToday"
              [class.unavailable]="!isBookableDay(cell.date)"
              (click)="onMonthDayClick(cell)"
            >
              <span class="day-number">{{ cell.day }}</span>
              <span class="cita-count" *ngIf="cell.citas.length">{{ cell.citas.length }}</span>
            </button>
          </div>

          <!-- Vista semana -->
          <div class="week-board" *ngIf="view === 'week'">
            <div class="week-time-col">
              <div class="week-corner"></div>
              <div
                class="hour-label"
                *ngFor="let hour of hours"
                [class.available]="isBookableHour(hour)"
                [class.unavailable]="!isBookableHour(hour)"
              >{{ hour }}</div>
            </div>

            <div class="week-day-col" *ngFor="let day of weekDaysData">
              <button
                type="button"
                class="week-day-header"
                [class.today]="day.isToday"
                [class.unavailable]="!isBookableDay(day.date)"
                (click)="selectDay(day.date); setView('day')"
              >
                <span class="week-weekday">{{ day.weekday }}</span>
                <span class="week-day-number">{{ day.day }}</span>
              </button>
              <button
                type="button"
                class="hour-slot"
                *ngFor="let hour of hours"
                [class.available]="isBookableSlot(day.date, hour)"
                [class.unavailable]="!isBookableSlot(day.date, hour)"
                (click)="openCreateModal(day.date, hour)"
              >
                <span
                  class="cita-count"
                  *ngIf="getCitasForDateHour(day.date, hour).length as n"
                >{{ n }}</span>
              </button>
            </div>
          </div>

          <!-- Vista día -->
          <div class="day-board" *ngIf="view === 'day'">
            <div class="day-time-col">
              <div
                class="hour-label"
                *ngFor="let hour of hours"
                [class.available]="isBookableHour(hour) && isBookableDay(cursor)"
                [class.unavailable]="!(isBookableHour(hour) && isBookableDay(cursor))"
              >{{ hour }}</div>
            </div>
            <div class="day-slots">
              <button
                type="button"
                class="hour-slot"
                *ngFor="let hour of hours"
                [class.available]="isBookableSlot(cursor, hour)"
                [class.unavailable]="!isBookableSlot(cursor, hour)"
                (click)="openCreateModal(cursor, hour)"
              >
                <div
                  class="cita-block"
                  *ngFor="let cita of getCitasForDateHour(cursor, hour)"
                  (click)="$event.stopPropagation()"
                >
                  <strong>{{ cita.hora }}</strong> · {{ getClienteNombre(cita) }} · {{ cita.tipo }}
                </div>
              </button>
              <div class="now-line" *ngIf="isSelectedToday" [style.top.%]="nowPercent"></div>
            </div>
          </div>

          <!-- Vista año -->
          <div class="year-board" *ngIf="view === 'year'">
            <button
              type="button"
              class="mini-month"
              *ngFor="let month of yearMonths"
              [class.current]="month.isCurrentMonth"
              [attr.id]="month.isCurrentMonth ? 'year-current-month' : null"
              (click)="openMonth(month.monthIndex)"
            >
              <div class="mini-month-title">{{ month.label }}</div>
              <div class="mini-weekdays">
                <span *ngFor="let d of weekDaysShort">{{ d }}</span>
              </div>
              <div class="mini-grid">
                <span
                  *ngFor="let cell of month.days"
                  class="mini-day"
                  [class.outside]="!cell.inCurrentMonth"
                  [class.today]="cell.isToday"
                  [class.has-cita]="cell.citas.length > 0"
                  [class.unavailable]="cell.inCurrentMonth && !isBookableDay(cell.date)"
                >{{ cell.inCurrentMonth ? cell.day : '' }}</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <!-- Modal nueva cita -->
      <div class="modal-backdrop" *ngIf="showModal" (click)="closeModal()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <h3>Nueva cita</h3>
          <div class="modal-form">
            <div class="form-row">
              <div class="form-group">
                <label>Fecha *</label>
                <input type="date" [(ngModel)]="form.fecha" />
              </div>
              <div class="form-group">
                <label>Hora *</label>
                <input type="time" [(ngModel)]="form.hora" />
              </div>
            </div>
            <div class="form-group">
              <label>Cliente *</label>
              <div class="cliente-row">
                <select [(ngModel)]="form.cliente" [disabled]="showNewCliente">
                  <option value="">Selecciona un cliente</option>
                  <option *ngFor="let c of customers" [value]="c._id">{{ c.nombre }}</option>
                </select>
                <button
                  type="button"
                  class="add-cliente-btn"
                  (click)="toggleNewCliente()"
                  [attr.title]="showNewCliente ? 'Cancelar' : 'Crear cliente'"
                >
                  <i class="fas" [class.fa-plus]="!showNewCliente" [class.fa-times]="showNewCliente"></i>
                </button>
              </div>
              <p class="hint" *ngIf="!customers.length && !showNewCliente">No hay clientes. Pulsa + para crear uno ahora.</p>

              <div class="new-cliente-box" *ngIf="showNewCliente">
                <div class="form-group">
                  <label>Nombre *</label>
                  <input type="text" [(ngModel)]="newCliente.nombre" placeholder="Nombre del cliente" />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label>Email</label>
                    <input type="email" [(ngModel)]="newCliente.email" placeholder="email@ejemplo.com" />
                  </div>
                  <div class="form-group">
                    <label>Teléfono</label>
                    <input type="text" [(ngModel)]="newCliente.telefono" placeholder="+34 600 000 000" />
                  </div>
                </div>
                <button
                  type="button"
                  class="modal-btn primary-btn create-cliente-btn"
                  (click)="createClienteRapido()"
                  [disabled]="!newCliente.nombre.trim() || creatingCliente"
                >
                  {{ creatingCliente ? 'Creando...' : 'Crear cliente' }}
                </button>
              </div>
            </div>
            <div class="form-group">
              <label>Tipo *</label>
              <input type="text" [(ngModel)]="form.tipo" placeholder="Ej: consulta, revisión, reunión..." list="tipos-cita" />
              <datalist id="tipos-cita">
                <option value="Consulta"></option>
                <option value="Revisión"></option>
                <option value="Reunión"></option>
                <option value="Seguimiento"></option>
              </datalist>
            </div>
          </div>
          <div class="modal-actions">
            <button class="modal-btn cancel-btn" type="button" (click)="closeModal()">Cancelar</button>
            <button
              class="modal-btn primary-btn"
              type="button"
              (click)="saveCita()"
              [disabled]="!canSave || saving"
            >
              {{ saving ? 'Guardando...' : 'Crear cita' }}
            </button>
          </div>
          <span class="error" *ngIf="error">{{ error }}</span>
        </div>
      </div>

      <app-profile *ngIf="showProfile" (closeProfile)="closeProfile()"></app-profile>
    </div>
  `,
  styles: [`
    .calendar-page {
      width: 100%;
      height: 100vh;
      background: #fff;
      position: relative;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
    }

    .main-content {
      margin-left: 250px;
      height: 100vh;
      background: #fff;
      overflow: auto;
    }

    .calendar-header {
      position: sticky;
      top: 0;
      z-index: 20;
      background: #fff;
      border-bottom: 1px solid #f0f0f0;
      padding: 20px 32px 16px;
    }

    .calendar-header-inner {
      max-width: 1200px;
      margin: 0 auto;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }

    .calendar-shell {
      padding: 24px 32px 40px;
      max-width: 1200px;
      margin: 0 auto;
      min-height: calc(100vh - 120px);
      display: flex;
      flex-direction: column;
    }

    .header-left h2 {
      margin: 0;
      font-size: 34px;
      font-weight: 700;
      color: #111;
      letter-spacing: -0.04em;
      text-transform: capitalize;
    }

    .today-label {
      margin: 6px 0 0;
      color: #6b7280;
      font-size: 14px;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .view-switch {
      display: inline-flex;
      background: #f3f4f6;
      border-radius: 10px;
      padding: 4px;
      gap: 2px;
    }

    .view-switch button {
      border: none;
      background: transparent;
      color: #4b5563;
      border-radius: 8px;
      height: 34px;
      padding: 0 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }

    .view-switch button.active {
      background: #111;
      color: #fff;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .nav-btn,
    .today-btn,
    .create-btn {
      border: none;
      background: #f3f4f6;
      color: #111;
      border-radius: 10px;
      cursor: pointer;
      transition: background 0.15s ease, opacity 0.15s ease;
    }

    .nav-btn {
      width: 40px;
      height: 40px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .today-btn {
      height: 40px;
      padding: 0 16px;
      font-size: 14px;
      font-weight: 600;
    }

    .create-btn {
      height: 40px;
      padding: 0 16px;
      background: #111;
      color: #fff;
      font-size: 14px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .nav-btn:hover,
    .today-btn:hover { background: #e5e7eb; }
    .create-btn:hover { opacity: 0.92; }

    .month-board {
      flex: 1;
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      grid-template-rows: auto repeat(6, 1fr);
      gap: 8px;
      min-height: 640px;
    }

    .weekday {
      text-align: center;
      font-size: 13px;
      font-weight: 600;
      color: #6b7280;
      padding: 0 0 10px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .day-cell {
      border: none;
      background: #fafafa;
      border-radius: 16px;
      min-height: 96px;
      padding: 12px;
      text-align: left;
      cursor: pointer;
      transition: background 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
      display: flex;
      flex-direction: column;
      gap: 6px;
      overflow: hidden;
    }

    .day-cell:hover { background: #f3f4f6; transform: translateY(-1px); }
    .day-cell.outside { background: #fff; opacity: 0.45; }
    .day-cell.unavailable:not(.today):not(.outside) {
      opacity: 0.38;
      background: #f3f4f6;
    }
    .day-cell.today {
      background: #fafafa;
      box-shadow: inset 0 0 0 2px #111;
    }
    .day-number {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 32px;
      height: 32px;
      border-radius: 999px;
      font-size: 16px;
      font-weight: 600;
      color: #111;
    }

    .day-cell .cita-count {
      margin-top: auto;
      align-self: flex-start;
    }

    .week-board {
      display: grid;
      grid-template-columns: 64px repeat(7, minmax(0, 1fr));
      gap: 6px;
      min-height: 720px;
      flex: 1;
      width: 100%;
    }

    .week-time-col,
    .week-day-col {
      display: grid;
      grid-template-rows: 72px repeat(24, minmax(28px, 1fr));
      gap: 4px;
      min-height: 720px;
      min-width: 0;
      max-width: 100%;
    }

    .week-corner { background: transparent; }

    .week-day-header {
      border: none;
      background: #fafafa;
      border-radius: 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      cursor: pointer;
      transition: background 0.15s ease;
      width: 100%;
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
      overflow: hidden;
      padding: 4px 2px;
      box-shadow: inset 0 0 0 2px transparent;
    }

    .week-day-header:hover { background: #f3f4f6; }
    .week-day-header.unavailable {
      opacity: 0.38;
    }
    .week-day-header.today {
      background: #fafafa;
      color: #111;
      box-shadow: inset 0 0 0 2px #111;
    }
    .week-weekday {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      opacity: 0.75;
      line-height: 1;
      white-space: nowrap;
    }

    .week-day-number {
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
    }

    .hour-label {
      display: flex;
      align-items: flex-start;
      justify-content: flex-end;
      padding-right: 8px;
      font-size: 11px;
      color: #9ca3af;
      font-weight: 500;
    }

    .hour-label.available {
      color: #111;
      font-weight: 700;
      font-size: 12px;
    }

    .hour-label.unavailable {
      color: #d1d5db;
      font-weight: 400;
    }

    .hour-slot {
      background: #fafafa;
      border: none;
      border-radius: 8px;
      min-height: 28px;
      padding: 4px;
      cursor: pointer;
      text-align: left;
      display: flex;
      flex-direction: column;
      gap: 3px;
      width: 100%;
    }

    .hour-slot.available {
      background: #eef0f2;
    }

    .hour-slot:hover,
    .hour-slot.available:hover { background: #e5e7eb; }

    .hour-slot.unavailable {
      opacity: 0.32;
      background: #fafafa;
    }
    .hour-slot.unavailable:hover {
      background: #f3f4f6;
    }

    .cita-block {
      background: #111;
      color: #fff;
      border-radius: 6px;
      padding: 4px 6px;
      font-size: 11px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cita-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 16px;
      height: 16px;
      padding: 0 4px;
      border-radius: 999px;
      background: #111;
      color: #fff;
      font-size: 10px;
      font-weight: 700;
      line-height: 1;
      margin: auto;
    }

    .week-day-col .hour-slot {
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .day-board {
      display: grid;
      grid-template-columns: 72px 1fr;
      gap: 8px;
      min-height: 720px;
      flex: 1;
    }

    .day-time-col {
      display: grid;
      grid-template-rows: repeat(24, minmax(28px, 1fr));
      gap: 4px;
      min-height: 720px;
    }

    .day-slots {
      position: relative;
      display: grid;
      grid-template-rows: repeat(24, minmax(28px, 1fr));
      gap: 4px;
      min-height: 720px;
    }

    .now-line {
      position: absolute;
      left: 0;
      right: 0;
      height: 2px;
      background: #ef4444;
      z-index: 2;
      pointer-events: none;
    }

    .now-line::before {
      content: '';
      position: absolute;
      left: -5px;
      top: -4px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #ef4444;
    }

    .year-board {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
    }

    .mini-month {
      border: none;
      background: #fafafa;
      border-radius: 16px;
      padding: 14px 12px 16px;
      text-align: left;
      cursor: pointer;
      transition: background 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
    }

    .mini-month:hover {
      background: #f3f4f6;
      transform: translateY(-1px);
    }

    .mini-month.current {
      box-shadow: inset 0 0 0 2px #111;
      background: #fff;
    }

    .mini-month-title {
      font-size: 14px;
      font-weight: 700;
      color: #111;
      margin-bottom: 10px;
      text-transform: capitalize;
      padding: 0 4px;
    }

    .mini-weekdays {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      margin-bottom: 4px;
      padding: 0 2px;
    }

    .mini-weekdays span {
      text-align: center;
      font-size: 10px;
      color: #9ca3af;
      font-weight: 600;
    }

    .mini-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 2px;
    }

    .mini-day {
      aspect-ratio: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      color: #111;
      border-radius: 999px;
      font-weight: 500;
    }

    .mini-day.outside { color: transparent; }
    .mini-day.today {
      background: transparent;
      color: #111;
      font-weight: 700;
      box-shadow: inset 0 0 0 1.5px #111;
    }
    .mini-day.has-cita:not(.today):not(.outside) {
      background: #e5e7eb;
      font-weight: 700;
    }
    .mini-day.unavailable:not(.today):not(.outside) {
      opacity: 0.35;
      color: #9ca3af;
    }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.45);
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .modal-content {
      background: #fff;
      border-radius: 14px;
      padding: 24px;
      width: 100%;
      max-width: 480px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.18);
    }

    .modal-content h3 {
      margin: 0 0 18px;
      font-size: 20px;
      font-weight: 700;
    }

    .form-group { margin-bottom: 14px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .form-group label {
      display: block;
      margin-bottom: 6px;
      font-size: 13px;
      font-weight: 600;
      color: #333;
    }
    .form-group input,
    .form-group select {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #ddd;
      border-radius: 8px;
      font-size: 14px;
      outline: none;
      box-sizing: border-box;
      background: #fff;
    }
    .form-group input:focus,
    .form-group select:focus { border-color: #111; }
    .hint { margin: 6px 0 0; font-size: 12px; color: #9ca3af; }

    .cliente-row {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .cliente-row select { flex: 1; }
    .add-cliente-btn {
      width: 42px;
      height: 42px;
      border: none;
      border-radius: 8px;
      background: #111;
      color: #fff;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .add-cliente-btn:hover { opacity: 0.92; }
    .new-cliente-box {
      margin-top: 12px;
      padding: 12px;
      background: #f9fafb;
      border-radius: 10px;
    }
    .create-cliente-btn {
      width: 100%;
      margin-top: 4px;
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 8px;
    }

    .modal-btn {
      padding: 10px 18px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      border: none;
      font-weight: 600;
    }

    .cancel-btn { background: #f3f4f6; color: #333; }
    .primary-btn { background: #111; color: #fff; }
    .primary-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .error { color: #dc2626; font-size: 13px; display: block; margin-top: 10px; }

    @media (max-width: 1100px) {
      .year-board { grid-template-columns: repeat(3, 1fr); }
    }

    @media (max-width: 900px) {
      .calendar-header { padding: 16px 16px 12px; }
      .calendar-shell { padding: 20px 16px 28px; }
      .header-left h2 { font-size: 26px; }
      .month-board { min-height: 520px; gap: 6px; }
      .day-cell { min-height: 72px; padding: 10px; border-radius: 12px; }
      .year-board { grid-template-columns: repeat(2, 1fr); }
      .week-board { grid-template-columns: 36px repeat(7, minmax(0, 1fr)); gap: 3px; min-height: 560px; }
      .week-day-header { border-radius: 10px; }
      .week-day-number { font-size: 14px; }
      .form-row { grid-template-columns: 1fr; }
    }

    @media (max-width: 768px) {
      .main-content { margin-left: 0; }
      .calendar-header-inner { flex-direction: column; align-items: stretch; }
      .header-right { justify-content: space-between; }
      .year-board { grid-template-columns: 1fr 1fr; }
      .week-board {
        grid-template-columns: 26px repeat(7, minmax(0, 1fr));
        gap: 2px;
      }
      .week-weekday { font-size: 8px; letter-spacing: 0; }
      .week-day-number { font-size: 12px; }
      .week-day-header.today {
        box-shadow: inset 0 0 0 1.5px #111;
      }
      .hour-label { font-size: 9px; padding-right: 2px; }
      .hour-label.available { font-size: 9px; }
    }
  `]
})
export class EventsComponent implements OnInit {
  private static readonly CACHE_KEY = 'calendarViewState';

  showProfile = false;
  view: CalendarView = 'day';
  weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  weekDaysShort = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  hours: string[] = [];

  private today = new Date();
  cursor = new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate());

  viewTitle = '';
  todayLabel = '';
  monthDays: CalendarDay[] = [];
  weekDaysData: Array<CalendarDay & { weekday: string }> = [];
  yearMonths: MonthPreview[] = [];
  isSelectedToday = false;
  nowPercent = 0;

  citas: CitaDto[] = [];
  customers: CustomerDto[] = [];
  showModal = false;
  showNewCliente = false;
  saving = false;
  creatingCliente = false;
  error = '';
  form = { fecha: '', hora: '', cliente: '', tipo: '' };
  newCliente = { nombre: '', email: '', telefono: '' };

  constructor(
    private projectCtx: ProjectContextService,
    private citasService: CitasService,
    private customersService: CustomersService
  ) {}

  get canSave(): boolean {
    return !!(this.form.fecha && this.form.hora && this.form.cliente && this.form.tipo.trim());
  }

  private get horario(): HorarioHabitual {
    const h = (this.projectCtx.getCurrent() as any)?.horario as HorarioHabitual | undefined;
    return {
      dias: Array.isArray(h?.dias) && h!.dias.length ? h!.dias : [1, 2, 3, 4, 5],
      horaInicio: h?.horaInicio || '09:00',
      horaFin: h?.horaFin || '18:00',
      partido: !!h?.partido,
      horaInicio2: h?.horaInicio2 || '16:00',
      horaFin2: h?.horaFin2 || '20:00'
    };
  }

  isBookableDay(date: Date): boolean {
    const jsDay = date.getDay(); // 0=Dom ... 6=Sáb
    const dayKey = jsDay === 0 ? 7 : jsDay; // 1=Lun ... 7=Dom
    return this.horario.dias.includes(dayKey);
  }

  isBookableHour(hour: string): boolean {
    const toMinutes = (value: string) => {
      const [hh, mm] = (value || '00:00').split(':').map(Number);
      return (hh || 0) * 60 + (mm || 0);
    };
    const inRange = (slot: number, startStr: string, endStr: string) => {
      const start = toMinutes(startStr);
      const end = toMinutes(endStr);
      if (end <= start) return slot >= start || slot < end;
      return slot >= start && slot < end;
    };

    const slot = toMinutes(hour);
    const first = inRange(slot, this.horario.horaInicio, this.horario.horaFin);
    if (!this.horario.partido) return first;
    const second = inRange(slot, this.horario.horaInicio2 || '16:00', this.horario.horaFin2 || '20:00');
    return first || second;
  }

  isBookableSlot(date: Date, hour: string): boolean {
    return this.isBookableDay(date) && this.isBookableHour(hour);
  }

  ngOnInit() {
    this.hours = Array.from({ length: 24 }, (_, h) =>
      `${String(h).padStart(2, '0')}:00`
    );
    this.todayLabel = this.formatLongDate(this.today);
    this.restoreFromCache();
    this.loadCustomers();
    this.loadCitas();
    this.refresh();
    this.projectCtx.currentProject$.subscribe(() => this.refresh());
  }

  setView(view: CalendarView) {
    this.view = view;
    this.refresh();
    this.persistCache();
  }

  prev() {
    if (this.view === 'day') this.shiftDays(-1);
    else if (this.view === 'week') this.shiftDays(-7);
    else if (this.view === 'month') this.shiftMonths(-1);
    else this.shiftYears(-1);
    this.refresh();
    this.persistCache();
  }

  next() {
    if (this.view === 'day') this.shiftDays(1);
    else if (this.view === 'week') this.shiftDays(7);
    else if (this.view === 'month') this.shiftMonths(1);
    else this.shiftYears(1);
    this.refresh();
    this.persistCache();
  }

  goToToday() {
    this.cursor = new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate());
    this.refresh();
    this.persistCache();
    if (this.view === 'year') this.scrollToCurrentMonth();
  }

  selectDay(date: Date) {
    this.cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    this.refresh();
    this.persistCache();
  }

  onMonthDayClick(cell: CalendarDay) {
    this.selectDay(cell.date);
    this.setView('day');
  }

  openMonth(monthIndex: number) {
    this.cursor = new Date(this.cursor.getFullYear(), monthIndex, 1);
    this.view = 'month';
    this.refresh();
    this.persistCache();
  }

  private restoreFromCache() {
    try {
      const raw = localStorage.getItem(EventsComponent.CACHE_KEY);
      if (!raw) {
        this.view = 'day';
        this.cursor = new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate());
        return;
      }

      const saved = JSON.parse(raw) as { view?: CalendarView; cursor?: string };
      const allowed: CalendarView[] = ['day', 'week', 'month', 'year'];
      this.view = saved.view && allowed.includes(saved.view) ? saved.view : 'day';

      if (saved.cursor) {
        const d = new Date(saved.cursor);
        if (!isNaN(d.getTime())) {
          this.cursor = new Date(d.getFullYear(), d.getMonth(), d.getDate());
          return;
        }
      }
      this.cursor = new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate());
    } catch {
      this.view = 'day';
      this.cursor = new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate());
    }
  }

  private persistCache() {
    try {
      localStorage.setItem(EventsComponent.CACHE_KEY, JSON.stringify({
        view: this.view,
        cursor: this.toDateInput(this.cursor)
      }));
    } catch {}
  }

  openCreateModal(date?: Date, hour?: string) {
    const base = date || this.cursor;
    this.form = {
      fecha: this.toDateInput(base),
      hora: hour || this.defaultHour(),
      cliente: '',
      tipo: ''
    };
    this.error = '';
    this.showNewCliente = false;
    this.newCliente = { nombre: '', email: '', telefono: '' };
    this.showModal = true;
    if (!this.customers.length) {
      this.loadCustomers(() => {
        if (!this.customers.length) this.showNewCliente = true;
      });
    }
  }

  closeModal() {
    this.showModal = false;
    this.showNewCliente = false;
    this.error = '';
    this.saving = false;
    this.creatingCliente = false;
  }

  toggleNewCliente() {
    this.showNewCliente = !this.showNewCliente;
    this.error = '';
    if (!this.showNewCliente) {
      this.newCliente = { nombre: '', email: '', telefono: '' };
    }
  }

  createClienteRapido() {
    const projectId = this.getProjectId();
    if (!projectId) {
      this.error = 'No hay proyecto seleccionado';
      return;
    }
    if (!this.newCliente.nombre.trim()) {
      this.error = 'El nombre del cliente es obligatorio';
      return;
    }

    this.creatingCliente = true;
    this.error = '';

    this.customersService.createCustomer({
      projectId,
      nombre: this.newCliente.nombre.trim(),
      email: this.newCliente.email.trim(),
      telefono: this.newCliente.telefono.trim(),
      esCliente: true,
      activo: true,
      eliminado: false
    }).subscribe({
      next: (resp) => {
        const created = resp?.customer;
        this.creatingCliente = false;
        if (created?._id) {
          this.customers = [created, ...this.customers];
          this.form.cliente = created._id;
          this.showNewCliente = false;
          this.newCliente = { nombre: '', email: '', telefono: '' };
        } else {
          this.loadCustomers(() => {
            const found = this.customers.find(c => c.nombre === this.newCliente.nombre.trim());
            if (found?._id) this.form.cliente = found._id;
            this.showNewCliente = false;
            this.newCliente = { nombre: '', email: '', telefono: '' };
          });
        }
      },
      error: (err) => {
        this.creatingCliente = false;
        this.error = err?.error?.error || 'No se pudo crear el cliente';
      }
    });
  }

  saveCita() {
    const projectId = this.getProjectId();
    if (!projectId) {
      this.error = 'No hay proyecto seleccionado';
      return;
    }
    if (!this.canSave) {
      this.error = 'Completa fecha, hora, cliente y tipo';
      return;
    }

    this.saving = true;
    this.error = '';

    this.citasService.createCita({
      projectId,
      fecha: this.form.fecha,
      hora: this.form.hora,
      cliente: this.form.cliente,
      tipo: this.form.tipo.trim()
    }).subscribe({
      next: () => {
        this.saving = false;
        this.showModal = false;
        this.loadCitas();
      },
      error: (err) => {
        this.saving = false;
        this.error = err?.error?.error || 'No se pudo crear la cita';
      }
    });
  }

  getCitasForDateHour(date: Date, hour: string): CitaDto[] {
    const key = this.toDateInput(date);
    const hourPrefix = hour.slice(0, 2);
    return this.citas.filter(c => c.fecha === key && (c.hora || '').startsWith(hourPrefix));
  }

  getClienteNombre(cita: CitaDto): string {
    if (cita.cliente && typeof cita.cliente === 'object') {
      return cita.cliente.nombre || 'Cliente';
    }
    const found = this.customers.find(c => c._id === cita.cliente);
    return found?.nombre || 'Cliente';
  }

  toggleProfile() {
    this.showProfile = !this.showProfile;
  }

  closeProfile() {
    this.showProfile = false;
  }

  private loadCitas() {
    const projectId = this.getProjectId();
    if (!projectId) {
      this.citas = [];
      this.refresh();
      return;
    }

    this.citasService.getCitas(projectId).subscribe({
      next: (citas) => {
        this.citas = citas || [];
        this.refresh();
      },
      error: () => {
        this.citas = [];
        this.refresh();
      }
    });
  }

  private loadCustomers(done?: () => void) {
    const projectId = this.getProjectId();
    if (!projectId) {
      this.customers = [];
      done?.();
      return;
    }

    this.customersService.getCustomers(projectId, true).subscribe({
      next: (customers) => {
        this.customers = customers || [];
        done?.();
      },
      error: () => {
        this.customers = [];
        done?.();
      }
    });
  }

  private getProjectId(): string | null {
    const current = this.projectCtx.getCurrent();
    return (current as any)?._id || null;
  }

  private refresh() {
    this.isSelectedToday = this.isSameDay(this.cursor, this.today);
    this.nowPercent = ((this.today.getHours() * 60 + this.today.getMinutes()) / (24 * 60)) * 100;

    if (this.view === 'day') {
      this.viewTitle = this.formatLongDate(this.cursor);
    } else if (this.view === 'week') {
      this.buildWeek();
      const start = this.weekDaysData[0].date;
      const end = this.weekDaysData[6].date;
      this.viewTitle = `${start.getDate()} – ${end.getDate()} ${end.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}`;
    } else if (this.view === 'month') {
      this.buildMonth();
      this.viewTitle = this.cursor.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    } else {
      this.buildYear();
      this.viewTitle = String(this.cursor.getFullYear());
      this.scrollToCurrentMonth();
    }
  }

  private scrollToCurrentMonth() {
    if (this.cursor.getFullYear() !== this.today.getFullYear()) return;
    setTimeout(() => {
      const el = document.getElementById('year-current-month');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 50);
  }

  private buildMonth() {
    this.monthDays = this.buildMonthGrid(this.cursor.getFullYear(), this.cursor.getMonth());
  }

  private buildWeek() {
    const monday = this.getMonday(this.cursor);
    this.weekDaysData = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      return {
        date,
        day: date.getDate(),
        inCurrentMonth: true,
        isToday: this.isSameDay(date, this.today),
        isSelected: this.isSameDay(date, this.cursor),
        weekday: this.weekDays[i],
        citas: this.getCitasForDate(date)
      };
    });
  }

  private buildYear() {
    const year = this.cursor.getFullYear();
    this.yearMonths = Array.from({ length: 12 }, (_, monthIndex) => {
      const labelDate = new Date(year, monthIndex, 1);
      return {
        monthIndex,
        label: labelDate.toLocaleDateString('es-ES', { month: 'long' }),
        days: this.buildMonthGrid(year, monthIndex),
        isCurrentMonth: year === this.today.getFullYear() && monthIndex === this.today.getMonth()
      };
    });
  }

  private buildMonthGrid(year: number, month: number): CalendarDay[] {
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const days: CalendarDay[] = [];

    for (let i = 0; i < 42; i++) {
      const dayNumber = i - startOffset + 1;
      const date = new Date(year, month, dayNumber);
      days.push({
        date,
        day: date.getDate(),
        inCurrentMonth: dayNumber >= 1 && dayNumber <= daysInMonth,
        isToday: this.isSameDay(date, this.today),
        isSelected: this.isSameDay(date, this.cursor),
        citas: this.getCitasForDate(date)
      });
    }

    return days;
  }

  private getCitasForDate(date: Date): CitaDto[] {
    const key = this.toDateInput(date);
    return this.citas
      .filter(c => c.fecha === key)
      .sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
  }

  private getMonday(date: Date): Date {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    return d;
  }

  private shiftDays(amount: number) {
    this.cursor = new Date(this.cursor.getFullYear(), this.cursor.getMonth(), this.cursor.getDate() + amount);
  }

  private shiftMonths(amount: number) {
    this.cursor = new Date(this.cursor.getFullYear(), this.cursor.getMonth() + amount, 1);
  }

  private shiftYears(amount: number) {
    this.cursor = new Date(this.cursor.getFullYear() + amount, this.cursor.getMonth(), 1);
  }

  private isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
  }

  private formatLongDate(date: Date): string {
    return date.toLocaleDateString('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  private toDateInput(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private defaultHour(): string {
    const h = String(this.today.getHours()).padStart(2, '0');
    return `${h}:00`;
  }
}
