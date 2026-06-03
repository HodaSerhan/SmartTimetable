import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="history-wrapper">
      <div class="history-header">
        <h2>📋 Schedule History</h2>
        <div class="month-selector">
          <label>Month:</label>
          <select [(ngModel)]="selectedMonth" (change)="loadHistory()">
            <option value="">All months</option>
            <option *ngFor="let m of months" [value]="m.month">{{ m.month }} ({{ m.days_count }} days)</option>
          </select>
        </div>
      </div>

      <div class="summary-cards" *ngIf="history.length > 0">
        <div class="card card-blue"><div class="card-num">{{ history.length }}</div><div class="card-label">Days Generated</div></div>
        <div class="card card-green"><div class="card-num">{{ totalNormal }}</div><div class="card-label">Regular Lessons</div></div>
        <div class="card card-orange"><div class="card-num">{{ totalSub }}</div><div class="card-label">Substitutions</div></div>
        <div class="card card-red"><div class="card-num">{{ totalCancelled }}</div><div class="card-label">Cancelled</div></div>
      </div>

      <div class="table-wrap" *ngIf="history.length > 0">
        <table class="hist-table">
          <thead>
            <tr>
              <th>Date</th><th>Day</th><th>Total</th><th>Regular</th>
              <th>Substituted</th><th>Cancelled</th><th>Absent Teachers</th><th>Details</th>
            </tr>
          </thead>
          <tbody>
            <ng-container *ngFor="let h of history">
              <tr [class.expanded-row]="selectedDate === h.date">
                <td><strong>{{ h.date }}</strong></td>
                <td>{{ getDayName(h.date) }}</td>
                <td>{{ h.total_slots }}</td>
                <td><span class="badge green">{{ h.normal_count }}</span></td>
                <td><span class="badge orange">{{ h.substituted_count }}</span></td>
                <td><span class="badge red">{{ h.cancelled_count }}</span></td>
                <td class="absent-cell">{{ h.absent_teachers || '—' }}</td>
                <td><button class="btn-detail" (click)="toggleDetails(h.date)">{{ selectedDate === h.date ? '▲ Hide' : '▼ View' }}</button></td>
              </tr>
              <tr *ngIf="selectedDate === h.date && detailSlots.length > 0">
                <td colspan="8" style="padding:0">
                  <div class="detail-table-wrap">
                    <table class="detail-table">
                      <thead><tr><th>Period</th><th>Class</th><th>Subject</th><th>Teacher</th><th>Status</th></tr></thead>
                      <tbody>
                        <tr *ngFor="let s of detailSlots" [ngClass]="s.is_cancelled?'row-cancelled':s.is_substitution?'row-sub':'row-normal'">
                          <td>{{ s.period }}</td>
                          <td>{{ s.class_name }}</td>
                          <td>{{ s.subject_name }}</td>
                          <td>{{ s.teacher_name || '—' }}<span *ngIf="s.is_substitution" style="color:#888;font-size:11px"> (was: {{ s.original_teacher_name }})</span></td>
                          <td>
                            <span *ngIf="!s.is_substitution && !s.is_cancelled" class="badge green">Regular</span>
                            <span *ngIf="s.is_substitution" class="badge orange">Sub</span>
                            <span *ngIf="s.is_cancelled" class="badge red">Cancelled</span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </td>
              </tr>
            </ng-container>
          </tbody>
        </table>
      </div>

      <div *ngIf="history.length === 0 && !loading" class="empty-msg">No history found. Generate schedules first.</div>
      <div *ngIf="loading" class="empty-msg">Loading...</div>
    </div>
  `,
  styles: [`
    .history-wrapper { padding: 20px 32px; }
    .history-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:20px; flex-wrap:wrap; gap:12px; }
    .history-header h2 { font-size:20px; color:#1565c0; }
    .month-selector { display:flex; align-items:center; gap:8px; }
    .month-selector select { border:1px solid #ccc; border-radius:6px; padding:7px 12px; font-size:14px; }
    .summary-cards { display:flex; gap:12px; margin-bottom:20px; flex-wrap:wrap; }
    .card { border-radius:10px; padding:14px 24px; text-align:center; min-width:120px; }
    .card-blue   { background:#e3f2fd; border:1px solid #90caf9; }
    .card-green  { background:#e8f5e9; border:1px solid #a5d6a7; }
    .card-orange { background:#fff8e1; border:1px solid #ffe082; }
    .card-red    { background:#ffebee; border:1px solid #ef9a9a; }
    .card-num  { font-size:28px; font-weight:700; color:#333; }
    .card-label{ font-size:12px; color:#666; margin-top:2px; }
    .table-wrap { overflow-x:auto; }
    .hist-table { width:100%; border-collapse:collapse; background:white; border-radius:10px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.08); }
    .hist-table th { background:#1565c0; color:white; padding:10px 12px; text-align:left; font-size:13px; }
    .hist-table td { padding:9px 12px; border-bottom:1px solid #f0f0f0; font-size:13px; }
    .hist-table tr:hover td { background:#f8f9ff; }
    .expanded-row td { background:#e8f4fd !important; }
    .badge { display:inline-block; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:600; }
    .badge.green  { background:#e8f5e9; color:#2e7d32; border:1px solid #a5d6a7; }
    .badge.orange { background:#fff8e1; color:#f57f17; border:1px solid #ffe082; }
    .badge.red    { background:#ffebee; color:#c62828; border:1px solid #ef9a9a; }
    .absent-cell { color:#e65100; font-size:12px; }
    .btn-detail { background:#1565c0; color:white; border:none; border-radius:5px; padding:4px 10px; cursor:pointer; font-size:12px; }
    .detail-table-wrap { padding:12px 20px; background:#f9f9f9; }
    .detail-table { width:100%; border-collapse:collapse; font-size:12px; }
    .detail-table th { background:#e8eaf6; padding:6px 10px; text-align:left; }
    .detail-table td { padding:5px 10px; border-bottom:1px solid #eee; }
    .row-normal td { background:#f1f8e9; }
    .row-sub    td { background:#fff8e1; }
    .row-cancelled td { background:#ffebee; color:#b71c1c; text-decoration:line-through; opacity:0.7; }
    .empty-msg { text-align:center; padding:40px; color:#999; }
  `]
})
export class HistoryComponent implements OnInit {
  private api = 'http://localhost:3000/api';

  history: any[] = [];
  months: any[] = [];
  selectedMonth = '';
  selectedDate = '';
  detailSlots: any[] = [];
  loading = false;

  get totalNormal()    { return this.history.reduce((s: number, h: any) => s + h.normal_count, 0); }
  get totalSub()       { return this.history.reduce((s: number, h: any) => s + h.substituted_count, 0); }
  get totalCancelled() { return this.history.reduce((s: number, h: any) => s + h.cancelled_count, 0); }

  constructor(private http: HttpClient) {}

  ngOnInit() { this.loadMonths(); this.loadHistory(); }

  loadMonths() {
    this.http.get<any>(`${this.api}/history/months`).subscribe((r: any) => {
      this.months = r.months;
      if (this.months.length > 0 && !this.selectedMonth) {
        this.selectedMonth = this.months[0].month;
        this.loadHistory();
      }
    });
  }

  loadHistory() {
    this.loading = true;
    const params = this.selectedMonth ? `?month=${this.selectedMonth}` : '';
    this.http.get<any>(`${this.api}/history${params}`).subscribe({
      next: (r: any) => { this.history = r.history; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  toggleDetails(date: string) {
    if (this.selectedDate === date) { this.selectedDate = ''; this.detailSlots = []; return; }
    this.selectedDate = date;
    this.http.get<any>(`${this.api}/history/${date}`).subscribe((r: any) => { this.detailSlots = r.slots; });
  }

  getDayName(dateStr: string): string {
    return ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(dateStr).getDay()];
  }
}