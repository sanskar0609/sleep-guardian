import React from 'react';
import PageHeader from '../components/layout/PageHeader';
import { useAuth } from '../hooks/useAuth';
import { User, Mail, Shield, ShieldCheck, UserCheck } from 'lucide-react';

const Profile = () => {
  const { user, role } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Profile Settings" 
        description="View your user credentials, operational roles, and permissions scope."
      />

      <div className="max-w-xl bg-white border border-gray-100 rounded-3xl p-8 shadow-sm flex flex-col items-center sm:items-start sm:flex-row gap-6">
        {/* Avatar */}
        <div className="w-20 h-20 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-inner flex-shrink-0">
          <User className="w-10 h-10" />
        </div>

        {/* User parameters */}
        <div className="flex-1 space-y-5 text-center sm:text-left">
          <div>
            <h3 className="text-xl font-bold text-gray-950 tracking-tight">{user?.name || 'SleepGuardian User'}</h3>
            <span className="text-xs text-gray-400 font-medium">Monitoring Operator</span>
          </div>

          <div className="w-full h-px bg-gray-100"></div>

          <div className="space-y-3.5 text-sm text-gray-700">
            {/* Email */}
            <div className="flex flex-col sm:flex-row sm:justify-between items-center sm:items-start gap-1">
              <span className="text-gray-400 font-semibold flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-gray-400" /> Email Address
              </span>
              <span className="font-bold text-gray-900">{user?.email || 'N/A'}</span>
            </div>

            {/* Role */}
            <div className="flex flex-col sm:flex-row sm:justify-between items-center sm:items-start gap-1">
              <span className="text-gray-400 font-semibold flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-gray-400" /> Account Privilege
              </span>
              <span className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${
                role === 'ADMIN' 
                  ? 'text-indigo-700 bg-indigo-50 border-indigo-100' 
                  : 'text-sky-700 bg-sky-50 border-sky-100'
              }`}>
                {role === 'ADMIN' ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Administrator</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Caretaker</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
