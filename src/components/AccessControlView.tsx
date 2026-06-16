/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Role, UserProfile, ALL_PERMISSIONS } from '../data/rolesData';
import { 
  Shield, 
  User, 
  Plus, 
  Trash2, 
  CheckCircle, 
  Lock, 
  ShieldAlert,
  Info,
  Layers,
  KeyRound,
  Fingerprint
} from 'lucide-react';

interface AccessControlViewProps {
  roles: Role[];
  onAddRole: (role: Role) => void;
  onDeleteRole: (id: string) => void;
  users: UserProfile[];
  currentUser: UserProfile;
  onChangeCurrentUser: (userId: string) => void;
  onUpdateUserRole: (userId: string, roleId: string) => void;
}

export default function AccessControlView({
  roles,
  onAddRole,
  onDeleteRole,
  users,
  currentUser,
  onChangeCurrentUser,
  onUpdateUserRole
}: AccessControlViewProps) {
  const currentRole = roles.find(r => r.id === currentUser.roleId) || roles[0];
  const canManage = currentRole.permissions.includes('access_control:manage');

  // New Custom Role state
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Group permissions by category for rendering the matrix
  const categories = Array.from(new Set(ALL_PERMISSIONS.map(p => p.category)));

  const handleTogglePerm = (permKey: string) => {
    setSelectedPerms(prev => 
      prev.includes(permKey) 
        ? prev.filter(k => k !== permKey) 
        : [...prev, permKey]
    );
  };

  const handleSelectAllCategory = (category: string) => {
    const catPerms = ALL_PERMISSIONS.filter(p => p.category === category).map(p => p.key);
    const allSelected = catPerms.every(k => selectedPerms.includes(k));
    
    if (allSelected) {
      // Remove all cat perms
      setSelectedPerms(prev => prev.filter(k => !catPerms.includes(k)));
    } else {
      // Add missing cat perms
      setSelectedPerms(prev => [...new Set([...prev, ...catPerms])]);
    }
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) {
      setErrorMsg('Access Denied. Only Administrators can create roles.');
      return;
    }
    if (!roleName) return;

    // Check if role name matches predefined ones
    const isDuplicate = roles.some(r => r.name.toLowerCase() === roleName.toLowerCase());
    if (isDuplicate) {
      setErrorMsg('A role with this name already exists.');
      return;
    }

    const newRole: Role = {
      id: `custom-${Date.now()}`,
      name: roleName,
      description: roleDesc || 'Custom tailored corporate permission profile.',
      permissions: selectedPerms,
      isPredefined: false
    };

    onAddRole(newRole);
    setRoleName('');
    setRoleDesc('');
    setSelectedPerms([]);
    setErrorMsg('');
  };

  return (
    <div className="space-y-6">
      
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm bento-card-hover" id="rbac-header">
        <div>
          <h2 className="text-xl font-sans font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Fingerprint className="h-5 w-5 text-indigo-650" />
            Corporate Access Control & RBAC Matrix
          </h2>
          <p className="text-sm text-slate-500 mt-1">Regulate modular access, grant granular task operations, and model custom permission parameters.</p>
        </div>
        <div className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-150 px-3.5 py-1.5 rounded-full text-indigo-700 text-xs font-mono font-semibold">
          <Shield className="h-4 w-4" />
          Active: {currentRole.name}
        </div>
      </div>

      {/* Main Grid: Split between Left (Current Persona swap & custom create) and Right (Existing roles) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5" id="rbac-bento-grid">
        
        {/* Left Aspect: Persona quick switcher & custom creator: 5 cols */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* Persona Swapping Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs flex flex-col justify-between bento-card-hover" id="rbac-user-switcher">
            <div>
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3.5">
                <div className="h-10 w-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-extrabold text-sm font-mono">
                  {currentUser.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">{currentUser.name}</h4>
                  <p className="text-[10px] text-indigo-600 font-mono font-bold mt-0.5 uppercase tracking-wide inline-flex items-center gap-1">
                    <KeyRound className="h-3 w-3" /> {currentRole.name}
                  </p>
                </div>
              </div>

              <div className="pt-3">
                <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block mb-2.5">Simulate testing another colleague's security level:</span>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {users.map(u => {
                    const uRole = roles.find(r => r.id === u.roleId);
                    const isActive = u.id === currentUser.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => onChangeCurrentUser(u.id)}
                        className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between transition duration-150 group ${
                          isActive 
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-bold' 
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-150 text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`h-7 w-7 rounded-lg text-xs font-bold flex items-center justify-center ${isActive ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                            {u.name.split(' ').map(n=>n[0]).slice(0, 2).join('')}
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold">{u.name}</p>
                            <p className="text-[9px] text-slate-400 mt-0.5 leading-none">{u.title}</p>
                          </div>
                        </div>
                        <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border ${
                          isActive 
                            ? 'bg-indigo-600 text-white border-transparent' 
                            : 'bg-white text-slate-500 border-slate-200'
                        }`}>
                          {uRole?.name || 'CUSTOM'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-[10px] leading-relaxed text-slate-500 font-sans mt-4 flex items-start gap-2">
              <Info className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
              <span>Selecting standard test roles alters accessible sidebar panels and lock limits on operations in real-time.</span>
            </div>
          </div>

          {/* CUSTOM ROLE CREATOR CARD */}
          <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-xs bento-card-hover" id="rbac-role-creator">
            <div className="border-b border-slate-100 pb-3 mb-3.5 flex justify-between items-center">
              <h3 className="text-sm font-sans font-extrabold text-slate-800">Establish Custom Corporate Role</h3>
              {!canManage && (
                <span className="flex items-center gap-1 text-[9px] font-mono text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100 font-bold">
                  <Lock className="h-3 w-3" /> RESTRICTED
                </span>
              )}
            </div>

            {!canManage ? (
              <div className="p-4 bg-slate-50/80 border rounded-xl text-center text-xs text-slate-500 space-y-2">
                <ShieldAlert className="h-8 w-8 text-amber-500 mx-auto" />
                <p className="font-semibold text-slate-700">Sandbox Perspective Active</p>
                <p className="text-[11px]">To create new custom roles or configure permissions, choose the Administrator user (<strong className="font-semibold">Sarah Jenkins</strong>) in the profile stack above.</p>
              </div>
            ) : (
              <form onSubmit={handleCreateRole} className="space-y-4 text-xs font-sans">
                {errorMsg && (
                  <div className="p-2.5 bg-rose-50 border border-rose-100 text-rose-700 font-semibold rounded-lg">
                    {errorMsg}
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-slate-500 font-semibold">Custom Role Legal Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Sales Coordinator"
                    value={roleName}
                    onChange={e => setRoleName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none focus:border-indigo-500 text-xs text-slate-800 font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-semibold">Purpose & Description</label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. Focused on client invoice raises only."
                    value={roleDesc}
                    onChange={e => setRoleDesc(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border rounded-lg focus:outline-none focus:border-indigo-500 text-xs text-slate-800"
                  />
                </div>

                {/* Granular Permission Checklist Picker */}
                <div className="space-y-3.5 pt-2">
                  <span className="text-slate-500 font-semibold block border-b pb-1">Configure Permissions Map:</span>
                  <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                    {categories.map(cat => {
                      const catPerms = ALL_PERMISSIONS.filter(p => p.category === cat);
                      const allCatChecked = catPerms.every(p => selectedPerms.includes(p.key));

                      return (
                        <div key={cat} className="space-y-1.5 p-2 bg-slate-50 border rounded-xl">
                          <div className="flex justify-between items-center border-b border-slate-200/50 pb-1 px-1">
                            <span className="font-mono text-[9px] font-bold text-indigo-600 uppercase">{cat}</span>
                            <button
                              type="button"
                              onClick={() => handleSelectAllCategory(cat)}
                              className="text-[9px] text-slate-400 hover:text-indigo-650 font-bold hover:underline"
                            >
                              {allCatChecked ? 'Deselect All' : 'Select All'}
                            </button>
                          </div>
                          <div className="space-y-1">
                            {catPerms.map(p => {
                              const isChecked = selectedPerms.includes(p.key);
                              return (
                                <label 
                                  key={p.key}
                                  className="flex items-start gap-2.5 p-1.5 hover:bg-slate-100 rounded-md cursor-pointer select-none"
                                >
                                  <input 
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => handleTogglePerm(p.key)}
                                    className="rounded mt-0.5 text-indigo-600 focus:ring-0 cursor-pointer h-3.5 w-3.5"
                                  />
                                  <div className="leading-tight">
                                    <span className="font-sans font-bold text-slate-700 text-[11px] block">{p.label}</span>
                                    <span className="text-[9px] text-slate-400 font-sans block mt-0.5">{p.desc}</span>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t">
                  <button
                    type="submit"
                    disabled={selectedPerms.length === 0}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold rounded-xl text-xs uppercase tracking-wide transition transition-colors"
                  >
                    Commit Custom Role Profile
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right Aspect: Detailed listing of roles & their permissions: 7 cols */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xs p-6 bento-card-hover space-y-4" id="rbac-roles-audit">
            <div>
              <h3 className="text-sm font-sans font-extrabold text-slate-800">Operational Role Security Logs</h3>
              <p className="text-[11px] text-slate-400 mt-1">Audit security profiles, examine enabled module grids, and manage custom profiles.</p>
            </div>

            <div className="space-y-4.5">
              {roles.map(r => {
                const isCurrent = currentUser.roleId === r.id;
                
                return (
                  <div 
                    key={r.id} 
                    className={`border rounded-2xl p-4 transition-all duration-200 ${
                      isCurrent 
                        ? 'border-indigo-300 ring-2 ring-indigo-50/70 bg-gradient-to-br from-indigo-50/15 via-white to-white' 
                        : 'border-slate-150 hover:border-slate-350 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-sans font-extrabold text-slate-800 text-sm leading-tight">{r.name}</h4>
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                            r.isPredefined 
                              ? 'bg-slate-100 text-slate-500' 
                              : 'bg-indigo-100 text-indigo-700'
                          }`}>
                            {r.isPredefined ? 'SYSTEM' : 'CUSTOM'}
                          </span>
                          {isCurrent && (
                            <span className="bg-emerald-50 text-emerald-700 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border border-emerald-100 animate-pulse">
                              YOUR CURRENT PERSPECTIVE
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1 leading-normal">{r.description}</p>
                      </div>

                      {/* Delete buttons for custom profiles */}
                      {!r.isPredefined && canManage && (
                        <button
                          type="button"
                          onClick={() => onDeleteRole(r.id)}
                          className="p-1 px-2 border hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg text-xs flex items-center gap-1 transition"
                          title="Vaporize Role Profile"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Purge
                        </button>
                      )}
                    </div>

                    {/* Permissions tags rendering */}
                    <div className="mt-3.5 pt-3 border-t border-slate-100">
                      <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block mb-1.5">Enabled Tasks Grid ({r.permissions.length} total)</span>
                      
                      <div className="flex flex-wrap gap-1.5">
                        {r.permissions.length === 0 ? (
                          <span className="text-[10px] text-slate-400 italic font-medium">No permission tokens assigned. Read-only lockout.</span>
                        ) : (
                          r.permissions.map(permKey => {
                            const found = ALL_PERMISSIONS.find(ap => ap.key === permKey);
                            if (!found) return null;
                            return (
                              <span 
                                key={permKey} 
                                className="inline-flex items-center gap-1 text-[10px] font-sans font-medium bg-slate-50 border border-slate-150 px-2.5 py-0.5 rounded-full text-slate-700"
                                title={found.desc}
                              >
                                <CheckCircle className="h-3 w-3 text-indigo-600" />
                                {found.label}
                              </span>
                            );
                          })
                        )}
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
