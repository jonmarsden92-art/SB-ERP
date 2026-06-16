/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { StaffMember, Department } from '../types';
import { 
  Users, 
  Plus, 
  Search, 
  Briefcase, 
  Calendar, 
  Trash2, 
  ShieldAlert, 
  Tag, 
  TrendingUp,
  X 
} from 'lucide-react';

interface StaffViewProps {
  staff: StaffMember[];
  onAddStaff: (member: Omit<StaffMember, 'id'>) => void;
  onUpdateStaffStatus: (id: string, status: StaffMember['status']) => void;
  onDeleteStaff: (id: string) => void;
  settings: { currency: string };
  currentRole: { id: string; name: string; permissions: string[] };
}

export default function StaffView({
  staff,
  onAddStaff,
  onUpdateStaffStatus,
  onDeleteStaff,
  settings,
  currentRole
}: StaffViewProps) {
  const canCreate = currentRole.permissions.includes('staff:create');
  const canStatus = currentRole.permissions.includes('staff:status');
  const canDelete = currentRole.permissions.includes('staff:delete');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState<'All' | Department>('All');
  
  // Modal states
  const [isHireOpen, setIsHireOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('');
  const [newStaffDept, setNewStaffDept] = useState<Department>('Operations');
  const [newStaffSalary, setNewStaffSalary] = useState(35000);
  const [newStaffDate, setNewStaffDate] = useState(new Date().toISOString().split('T')[0]);

  // Aggregate staff metrics
  const activeStaffCount = 112 + staff.filter(s => s.status === 'Active').length - 8; // Adjusting against the seed starting set size (8) compared to the 112 system estimate.
  const activeRosterCount = staff.filter(s => s.status === 'Active').length;
  
  // Total Annual payroll calculations
  const extraRosterSalariesCombined = staff
    .filter(s => s.status === 'Active')
    .reduce((sum, s) => sum + s.salary, 0);
  const aggregateAnnualPayrollBase = 6660000; // Base £6.66M aggregate for the 104 off-screen personnel 
  const currentTotalAnnualPayroll = aggregateAnnualPayrollBase + extraRosterSalariesCombined;

  // Department counts
  const departmentsList: Department[] = ['Operations', 'Engineering', 'Sales', 'Finance', 'Administration'];

  const filteredStaff = staff.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          s.role.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDept === 'All' || s.department === selectedDept;
    return matchesSearch && matchesDept;
  });

  const handleHire = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName || !newStaffRole) return;
    onAddStaff({
      name: newStaffName,
      role: newStaffRole,
      department: newStaffDept,
      salary: Number(newStaffSalary),
      joinDate: newStaffDate,
      status: 'Active'
    });
    // Reset Form
    setNewStaffName('');
    setNewStaffRole('');
    setNewStaffSalary(35000);
    setIsHireOpen(false);
  };

  return (
    <div className="space-y-6">
      
      {/* Header operations */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="staff-header">
        <div>
          <h2 className="text-xl font-sans font-semibold text-slate-800 tracking-tight flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-650" />
            Human Resources & Workforce Matrix
          </h2>
          <p className="text-sm text-slate-500 mt-1">Regulate SME regulatory staffing limits, manage salary caps, and allocate personnel departments.</p>
        </div>
        <button 
          onClick={() => {
            if (!canCreate) {
              alert('Access Denied: Your active role does not possess the staff:create permission token.');
              return;
            }
            setIsHireOpen(true);
          }}
          className={`flex items-center justify-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-sans font-semibold transition duration-150 ${
            canCreate ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-slate-350 text-slate-500 cursor-not-allowed opacity-60'
          }`}
          id="btn-hire-staff"
          title={canCreate ? 'Add legal contractor record' : 'Locked - needs staff:create'}
        >
          <Plus className="h-4 w-4" />
          Onboard Personnel
        </button>
      </div>

      {/* Staff stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5" id="staff-stat-row">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block">Staff headcount load</span>
          <div className="flex justify-between items-baseline mt-2">
            <span className="text-2xl font-sans font-extrabold text-slate-800 tracking-tight">{activeStaffCount} FTE</span>
            <span className="text-xs font-mono text-slate-500">Bound: 150 Limit</span>
          </div>
          <div className="w-full bg-slate-100 h-2 mt-4 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full ${activeStaffCount > 135 ? 'bg-amber-500' : 'bg-indigo-600'}`} 
              style={{ width: `${Math.min(100, (activeStaffCount / 150) * 100)}%` }}
            ></div>
          </div>
          <p className="text-[10px] text-slate-450 mt-2 font-sans">112 active operating personnel on contract</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block">Department FTE aggregates</span>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div className="text-center p-1.5 bg-slate-50 rounded-lg">
              <span className="text-xs font-bold text-slate-700 font-sans block">Ops & Eng</span>
              <span className="text-md font-mono font-extrabold text-slate-800 block mt-0.5">92 personnel</span>
            </div>
            <div className="text-center p-1.5 bg-slate-50 rounded-lg">
              <span className="text-xs font-bold text-slate-700 font-sans block">Admin/Sales</span>
              <span className="text-md font-mono font-extrabold text-slate-800 block mt-0.5">20 personnel</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block">Annual Personnel Payroll Budgets</span>
          <div className="mt-2">
            <span className="text-lg font-mono font-extrabold text-slate-800 block">
              {settings.currency}{currentTotalAnnualPayroll.toLocaleString()}
            </span>
            <span className="text-[11px] text-emerald-600 font-mono font-semibold block mt-1">
              Active operating expenses synchronized
            </span>
          </div>
          <p className="text-[10px] text-slate-450 mt-1 font-sans">Synced instantly into statutory statutory P&L accounts</p>
        </div>
      </div>

      {/* Roster Controls and search panel */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4" id="staff-controls">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search active roster personnel by legal name or job details..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-500 rounded-xl text-sm font-sans text-slate-705 text-slate-700"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value as any)}
              className="bg-white px-3 py-1.5 border border-slate-200 text-slate-650 text-xs rounded-lg focus:outline-none focus:border-indigo-500 font-sans font-medium"
            >
              <option value="All">All Departments</option>
              {departmentsList.map(dep => (
                <option key={dep} value={dep}>{dep}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Roster Grid */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="staff-grid">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-mono text-[10px] uppercase tracking-wider">
                <th className="py-4.5 px-6">Personnel Legal Name</th>
                <th className="py-4.5 px-4">Allocated Department</th>
                <th className="py-4.5 px-4">Join Date</th>
                <th className="py-4.5 px-4 text-right">Annual Salary Contract</th>
                <th className="py-4.5 px-4 text-center">Status</th>
                <th className="py-4.5 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 text-sm font-sans animate-fade-in">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-sm font-sans">
                    No active roster records match search parameters.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/55 transition">
                    <td className="py-4 px-6 flex items-center gap-3">
                      <div className="h-9 w-9 bg-indigo-50 rounded-xl flex items-center justify-center font-bold text-indigo-700 border text-xs">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <h4 className="font-sans font-semibold text-slate-800">{member.name}</h4>
                        <p className="text-[11px] text-slate-450 mt-0.5 font-sans leading-none">{member.role}</p>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="bg-indigo-50/60 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-full text-xs font-medium font-sans">
                        {member.department}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs font-mono text-slate-500">
                      {member.joinDate}
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-semibold text-slate-800">
                      {settings.currency}{member.salary.toLocaleString(undefined, { minimumFractionDigits: 0 })}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border ${
                        member.status === 'Active' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                          : 'bg-slate-50 text-slate-500 border-slate-100'
                      }`}>
                        {member.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {member.status === 'Active' ? (
                          <button 
                            onClick={() => {
                              if (!canStatus) {
                                alert('Access Denied: Your active role does not possess the staff:status permission token.');
                                return;
                              }
                              onUpdateStaffStatus(member.id, 'On Leave');
                            }}
                            className={`px-2 py-1 rounded text-xs transition ${
                              canStatus ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-slate-50 text-slate-300 cursor-not-allowed opacity-50'
                            }`}
                            title={canStatus ? 'Grant operational leave' : 'Locked - needs staff:status'}
                          >
                            Grant Leave
                          </button>
                        ) : (
                          <button 
                            onClick={() => {
                              if (!canStatus) {
                                alert('Access Denied: Your active role does not possess the staff:status permission token.');
                                return;
                              }
                              onUpdateStaffStatus(member.id, 'Active');
                            }}
                            className={`px-2 py-1 rounded text-xs transition ${
                              canStatus ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-105 hover:bg-emerald-100' : 'bg-slate-50 text-slate-300 cursor-not-allowed opacity-50'
                            }`}
                            title={canStatus ? 'Reinstate contract' : 'Locked - needs staff:status'}
                          >
                            Reinstate
                          </button>
                        )}
                        <button 
                          onClick={() => {
                            if (!canDelete) {
                              alert('Access Denied: Your active role does not possess the staff:delete permission token.');
                              return;
                            }
                            onDeleteStaff(member.id);
                          }}
                          className={`p-1 px-1.5 rounded transition ${
                            canDelete ? 'bg-rose-50 text-rose-500 hover:bg-rose-105' : 'bg-slate-50 text-slate-300 cursor-not-allowed opacity-50'
                          }`}
                          title={canDelete ? 'Offboard Contract' : 'Action Locked'}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: ONBOARD STAFF */}
      {isHireOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-2xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setIsHireOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-sans font-bold text-slate-800 tracking-tight border-b pb-3 mb-4">Onboard Corporate Personnel</h3>
            <form onSubmit={handleHire} className="space-y-4 font-sans text-xs">
              <div className="space-y-1">
                <label className="text-slate-500 font-semibold">Full Legal Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Rachel Greenwood"
                  value={newStaffName}
                  onChange={e => setNewStaffName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-semibold">Corporate Role / Title</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Lead Assembly Line Technician"
                  value={newStaffRole}
                  onChange={e => setNewStaffRole(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-slate-500 font-semibold">Department Division</label>
                  <select
                    value={newStaffDept}
                    onChange={e => setNewStaffDept(e.target.value as Department)}
                    className="w-full p-2.5 bg-slate-50 border rounded-lg text-xs"
                  >
                    {departmentsList.map(dep => (
                      <option key={dep} value={dep}>{dep}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-semibold">Contract Salary ({settings.currency})</label>
                  <input 
                    type="number"
                    required
                    min={10000}
                    step="100"
                    value={newStaffSalary}
                    onChange={e => setNewStaffSalary(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border rounded-lg font-mono text-xs text-right"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-semibold">Official Onboarding Date</label>
                <input 
                  type="date"
                  required
                  value={newStaffDate}
                  onChange={e => setNewStaffDate(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border rounded-lg font-mono text-xs"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button 
                  type="button"
                  onClick={() => setIsHireOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-500 hover:bg-slate-50"
                >
                  Cancel Onboard
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold"
                >
                  Commit Hire & Sync Payroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
