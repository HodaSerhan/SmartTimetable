import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Slot {
  id?: number;
  period: number;
  class_id: number;
  class_name: string;
  subject_id: number;
  subject_name: string;
  teacher_id: number | null;
  teacher_name: string | null;
  original_teacher_name?: string;
  is_substitution?: boolean;
  is_cancelled?: boolean;
}

export interface Teacher {
  id: number;
  name: string;
  email: string;
  subjects?: string;
}

@Injectable({ providedIn: 'root' })
export class TimetableService {
  private base = 'http://localhost:3000/api';
  constructor(private http: HttpClient) {}
  getBaseTimetable(day: number): Observable<any> { return this.http.get<any>(`${this.base}/timetable/${day}`); }
  getScheduleByDate(date: string): Observable<any> { return this.http.get<any>(`${this.base}/timetable/date/${date}`); }
  generateSchedule(date: string): Observable<any> { return this.http.post(`${this.base}/schedule/generate`, { date }); }
  getTeachers(): Observable<any> { return this.http.get<any>(`${this.base}/teachers`); }
  getAbsences(date: string): Observable<any> { return this.http.get(`${this.base}/absences/${date}`); }
  addAbsences(date: string, teacher_ids: number[]): Observable<any> { return this.http.post(`${this.base}/absences`, { date, teacher_ids }); }
  removeAbsence(date: string, teacher_id: number): Observable<any> { return this.http.delete(`${this.base}/absences`, { body: { date, teacher_id } }); }
  sendEmails(date: string): Observable<any> { return this.http.post(`${this.base}/email/send`, { date }); }
}
