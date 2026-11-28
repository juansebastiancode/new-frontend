import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MenubarComponent } from '../menubar/menubar.component';
import { ProfileComponent } from '../profile/profile.component';

type CalendarView = 'day' | 'week' | 'month' | 'year';

interface CalendarDay {
  date: Date;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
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
  imports: [CommonModule, MenubarComponent, ProfileComponent],
  template: `
    <div class="calendar-page">
      <app-menubar (profileClick)="toggleProfile()"></app-menubar>
      <div class="main-content">
        <div class="calendar-shell">
          <header class="calendar-header">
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
              </div>
            </div>
          </header>

          <!-- Vista mes -->
          <div class="calendar-board month-board" *ngIf="view === 'month'">
            <div class="weekday" *ngFor="let day of weekDays">{{ day }}</div>
            <button
              type="button"
              class="day-cell"
              *ngFor="let cell of monthDays"
              [class.outside]="!cell.inCurrentMonth"
              [class.today]="cell.isToday"
              [class.selected]="cell.isSelected"
              (click)="selectDay(cell.date)"
            >
              <span class="day-number">{{ cell.day }}</span>
            </button>
          </div>

          <!-- Vista semana -->
          <div class="week-board" *ngIf="view === 'week'">
            <div class="week-time-col">
              <div class="week-corner"></div>
              <div class="hour-label" *ngFor="let hour of hours">{{ hour }}</div>
            </div>

            <div class="week-day-col" *ngFor="let day of weekDaysData">
              <button
                type="button"
                class="week-day-header"
                [class.today]="day.isToday"
                [class.selected]="day.isSelected"
                (click)="selectDay(day.date); setView('day')"
              >
                <span class="week-weekday">{{ day.weekday }}</span>
                <span class="week-day-number">{{ day.day }}</span>
              </button>
              <div class="hour-slot" *ngFor="let hour of hours"></div>
            </div>
          </div>

          <!-- Vista día -->
          <div class="day-board" *ngIf="view === 'day'">
            <div class="day-time-col">
              <div class="hour-label" *ngFor="let hour of hours">{{ hour }}</div>
            </div>
            <div class="day-slots">
              <div class="hour-slot" *ngFor="let hour of hours"></div>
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
                  [class.selected]="cell.isSelected"
                >{{ cell.inCurrentMonth ? cell.day : '' }}</span>
              </div>
            </button>
          </div>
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
    }

    .main-content {
      margin-left: 250px;
      height: 100vh;
      background: #fff;
      overflow: auto;
    }

    .calendar-shell {
      padding: 28px 32px 40px;
      max-width: 1200px;
      margin: 0 auto;
      min-height: calc(100vh - 40px);
      display: flex;
      flex-direction: column;
    }

    .calendar-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 24px;
      flex-wrap: wrap;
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
    .today-btn {
      border: none;
      background: #f3f4f6;
      color: #111;
      border-radius: 10px;
      cursor: pointer;
      transition: background 0.15s ease;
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

    .nav-btn:hover,
    .today-btn:hover {
      background: #e5e7eb;
    }

    /* Mes */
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
      padding: 14px;
      text-align: left;
      cursor: pointer;
      transition: background 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
    }

    .day-cell:hover { background: #f3f4f6; transform: translateY(-1px); }
    .day-cell.outside { background: #fff; opacity: 0.45; }
    .day-cell.today {
      background: #111;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18);
    }
    .day-cell.today .day-number { color: #fff; }
    .day-cell.selected:not(.today) {
      box-shadow: inset 0 0 0 2px #111;
      background: #fff;
    }

    .day-number {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 32px;
      height: 32px;
      border-radius: 999px;
      font-size: 16px;
      font-weight: 650;
      color: #111;
    }

    /* Semana */
    .week-board {
      display: grid;
      grid-template-columns: 64px repeat(7, 1fr);
      gap: 6px;
      min-height: 720px;
      flex: 1;
    }

    .week-time-col,
    .week-day-col {
      display: grid;
      grid-template-rows: 72px repeat(24, 1fr);
      gap: 4px;
      min-height: 720px;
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
    }

    .week-day-header:hover { background: #f3f4f6; }
    .week-day-header.today {
      background: #111;
      color: #fff;
      box-shadow: 0 8px 20px rgba(0,0,0,0.16);
    }
    .week-day-header.selected:not(.today) {
      box-shadow: inset 0 0 0 2px #111;
      background: #fff;
    }

    .week-weekday {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      opacity: 0.75;
    }

    .week-day-number {
      font-size: 20px;
      font-weight: 700;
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

    .hour-slot {
      background: #fafafa;
      border-radius: 8px;
      min-height: 28px;
    }

    /* Día */
    .day-board {
      display: grid;
      grid-template-columns: 72px 1fr;
      gap: 8px;
      min-height: 720px;
      flex: 1;
    }

    .day-time-col {
      display: grid;
      grid-template-rows: repeat(24, 1fr);
      gap: 4px;
      min-height: 720px;
    }

    .day-slots {
      position: relative;
      display: grid;
      grid-template-rows: repeat(24, 1fr);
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

    /* Año */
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
      background: #111;
      color: #fff;
      font-weight: 700;
    }
    .mini-day.selected:not(.today) {
      box-shadow: inset 0 0 0 1.5px #111;
    }

    @media (max-width: 1100px) {
      .year-board { grid-template-columns: repeat(3, 1fr); }
    }

    @media (max-width: 900px) {
      .calendar-shell { padding: 20px 16px 28px; }
      .header-left h2 { font-size: 26px; }
      .month-board { min-height: 520px; gap: 6px; }
      .day-cell { min-height: 72px; padding: 10px; border-radius: 12px; }
      .year-board { grid-template-columns: repeat(2, 1fr); }
      .week-board { grid-template-columns: 48px repeat(7, 1fr); min-height: 560px; }
    }

    @media (max-width: 768px) {
      .main-content { margin-left: 0; }
      .calendar-header { flex-direction: column; align-items: stretch; }
      .header-right { justify-content: space-between; }
      .year-board { grid-template-columns: 1fr 1fr; }
      .week-weekday { font-size: 10px; }
      .week-day-number { font-size: 16px; }
    }
  `]
})
export class EventsComponent implements OnInit {
  showProfile = false;
  view: CalendarView = 'month';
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

  ngOnInit() {
    this.hours = Array.from({ length: 24 }, (_, h) =>
      `${String(h).padStart(2, '0')}:00`
    );
    this.todayLabel = this.formatLongDate(this.today);
    this.refresh();
  }

  setView(view: CalendarView) {
    this.view = view;
    this.refresh();
  }

  prev() {
    if (this.view === 'day') this.shiftDays(-1);
    else if (this.view === 'week') this.shiftDays(-7);
    else if (this.view === 'month') this.shiftMonths(-1);
    else this.shiftYears(-1);
    this.refresh();
  }

  next() {
    if (this.view === 'day') this.shiftDays(1);
    else if (this.view === 'week') this.shiftDays(7);
    else if (this.view === 'month') this.shiftMonths(1);
    else this.shiftYears(1);
    this.refresh();
  }

  goToToday() {
    this.cursor = new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate());
    this.refresh();
  }

  selectDay(date: Date) {
    this.cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    this.refresh();
  }

  openMonth(monthIndex: number) {
    this.cursor = new Date(this.cursor.getFullYear(), monthIndex, 1);
    this.view = 'month';
    this.refresh();
  }

  toggleProfile() {
    this.showProfile = !this.showProfile;
  }

  closeProfile() {
    this.showProfile = false;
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
    }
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
        weekday: this.weekDays[i]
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
        isSelected: this.isSameDay(date, this.cursor)
      });
    }

    return days;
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
}
