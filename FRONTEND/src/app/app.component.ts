import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TimetableService, Slot, Teacher } from './services/timetable.service';
import { HistoryComponent } from './components/history/history.component';

interface SlotCell {
  subject_name: string;
  teacher_name: string | null;
  is_substitution: boolean;
  is_cancelled: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, HistoryComponent],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  activeTab = 'timetable';
  days = [
    { label: 'Sunday', value: 0 }, { label: 'Monday', value: 1 },
    { label: 'Tuesday', value: 2 }, { label: 'Wednesday', value: 3 },
    { label: 'Thursday', value: 4 }, { label: 'Friday', value: 5 }
  ];
  selectedDay = 0;
  selectedDate = new Date().toISOString().slice(0, 10);
  teachers: Teacher[] = [];
  absences: Teacher[] = [];
  selectedAbsentTeacherId: number | null = null;
  periods: number[] = [1,2,3,4,5,6,7,8];
  classes: string[] = [];
  timetableGrid: Map<string, SlotCell> = new Map();
  loading = false;
  generating = false;
  sending = false;
  message: { text: string; type: 'info'|'success'|'error' } | null = null;
  hasGenerated = false;
  summary: { substituted: number; cancelled: number; normal: number } | null = null;

  constructor(private svc: TimetableService) {}

  ngOnInit() { this.loadTeachers(); this.loadBaseTimetable(); this.loadAbsences(); }

  loadTeachers() { this.svc.getTeachers().subscribe((r: any) => { this.teachers = r.teachers; }); }

  loadBaseTimetable() {
    this.loading = true;
    this.timetableGrid.clear(); this.classes = [];
    this.svc.getBaseTimetable(this.selectedDay).subscribe({
      next: (r: any) => { this.buildGrid(r.slots); this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  onDayChange() { this.hasGenerated = false; this.summary = null; this.loadBaseTimetable(); this.loadAbsences(); }

  loadAbsences() {
    this.svc.getAbsences(this.selectedDate).subscribe((r: any) => {
      this.absences = r.absences.map((a: any) => ({ id: a.teacher_id, name: a.teacher_name, email: a.email }));
    });
  }

  addAbsence() {
    if (!this.selectedAbsentTeacherId) return;
    if (this.absences.find((a: any) => a.id === +this.selectedAbsentTeacherId!)) return;
    this.svc.addAbsences(this.selectedDate, [+this.selectedAbsentTeacherId]).subscribe(() => {
      this.loadAbsences(); this.selectedAbsentTeacherId = null;
    });
  }

  removeAbsence(teacher: Teacher) {
    this.svc.removeAbsence(this.selectedDate, teacher.id).subscribe(() => {
      this.absences = this.absences.filter((a: any) => a.id !== teacher.id);
    });
  }

  generate() {
    this.generating = true; this.message = null;
    this.svc.generateSchedule(this.selectedDate).subscribe({
      next: (r: any) => {
        this.generating = false; this.hasGenerated = true;
        this.summary = { normal: r.normal, substituted: r.substituted, cancelled: r.cancelled };
        this.buildGrid(r.slots);
        this.message = { text: `✅ Schedule generated: ${r.normal} normal, ${r.substituted} substituted, ${r.cancelled} cancelled.`, type: 'success' };
      },
      error: (e: any) => { this.generating = false; this.message = { text: '❌ Error: ' + (e.error?.error || 'Unknown'), type: 'error' }; }
    });
  }

  sendEmails() {
    this.sending = true; this.message = null;
    this.svc.sendEmails(this.selectedDate).subscribe({
      next: (r: any) => {
        this.sending = false;
        this.message = { text: `📧 Emails sent: ${r.sent} success, ${r.failed} failed.`, type: r.failed===0?'success':'info' };
      },
      error: (e: any) => { this.sending = false; this.message = { text: '❌ Email error: ' + (e.error?.error || 'Unknown'), type: 'error' }; }
    });
  }

  buildGrid(slots: Slot[]) {
    this.timetableGrid.clear();
    const classSet = new Set<string>();
    for (const s of slots) {
      classSet.add(s.class_name);
      this.timetableGrid.set(`${s.period}-${s.class_name}`, {
        subject_name: s.subject_name, teacher_name: s.teacher_name,
        is_substitution: s.is_substitution||false, is_cancelled: s.is_cancelled||false
      });
    }
    this.classes = [...classSet].sort();
  }

  getCell(period: number, className: string): SlotCell | null {
    return this.timetableGrid.get(`${period}-${className}`) || null;
  }

  getCellClass(cell: SlotCell | null): string {
    if (!cell) return 'slot-empty';
    if (cell.is_cancelled) return 'slot-cancelled';
    if (cell.is_substitution) return 'slot-sub';
    return 'slot-normal';
  }
}
